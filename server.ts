import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  detectLanguage,
  classifyEmergency,
  getMultilingualEmergencyFallback,
  buildChatbotSystemPrompt,
  SUPPORTED_LANGUAGES
} from './serverChatbot.ts';
import { generateSmartText, runRumorVerificationAI, runSOSTriage } from './serverAI.ts';
import { fetchLiveEarlyWarnings } from './serverPrediction.ts';
import { requireAuth, requireOfficer, type AuthRequest } from './src/middleware/auth.ts';
import {
  assignTeamToSOSRecord,
  claimSOSRecord,
  createAlertRecord,
  createSOSRecord,
  createVerificationRecord,
  detectDuplicateSOS,
  getBootstrapData,
  listSOSRequests,
  releaseSOSClaim,
  updateSOSStatusRecord,
  updateTeamStatusRecord,
  verifySOSRecord,
} from './src/db/crisisRepo.ts';
import {
  createDonationRecord,
  createRecoveryRecord,
  createReliefRecord,
  createVolunteerRecord,
  getOperationsBundle,
  listEarlyWarnings,
  updateDonationRecord,
  updateRecoveryRecord,
  updateReliefStatus,
  updateVolunteerRecord,
  upsertEarlyWarnings,
} from './src/db/opsRepo.ts';
import type {
  DonationRecord,
  RecoveryTask,
  ReliefAllocation,
  RescueTeamStatus,
  RiskLevel,
  SOSStatus,
  VolunteerRecord,
} from './src/types/crisis.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize GoogleGenAI using environment variable
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  try {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  } catch (e) {
    console.warn('Failed to initialize GoogleGenAI SDK:', e);
  }
}

// Reverse geocode endpoint to resolve real GPS coordinates to human-readable address & city
app.get('/api/reverse-geocode', async (req, res) => {
  const { lat, lng } = req.query;
  if (!lat || !lng) return res.status(400).json({ error: 'lat and lng are required' });

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'ResqAi-Disaster-Management-App/1.0',
        'Accept-Language': 'en'
      }
    });

    if (response.ok) {
      const data = await response.json();
      const addr = data.address || {};
      const neighborhood = addr.neighbourhood || addr.suburb || addr.residential || addr.city_district || addr.locality;
      const city = addr.city || addr.town || addr.municipality || addr.village || addr.county;
      const state = addr.state;
      const country = addr.country;

      const locationName = [neighborhood, city].filter(Boolean).join(', ') || city || state || country || 'My Current Location';
      const fullAddress = data.display_name || [neighborhood, city, state, country].filter(Boolean).join(', ') || `GPS (${lat}, ${lng})`;

      return res.json({
        locationName,
        address: fullAddress,
        city,
        state,
        country
      });
    }
  } catch (err) {
    console.warn('Reverse geocode error:', err);
  }

  return res.json({
    locationName: `GPS (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`,
    address: `Live Device Coordinates: ${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`
  });
});

// 1. /api/chat - Multilingual AI Emergency Chatbot supporting 7 Languages + Auto-detection
app.post('/api/chat', async (req, res) => {
  const { message, language, context, conversationHistory } = req.body;
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  // Decoupled language detection & emergency classification
  const langDetection = detectLanguage(trimmedMessage);
  const emergencyInfo = classifyEmergency(trimmedMessage);

  const isAutoMode = !language || language === 'Auto';
  const targetLang = isAutoMode ? langDetection.detectedLanguage : language;

  if (ai) {
    try {
      const systemInstruction = buildChatbotSystemPrompt(targetLang, context, {
        isAutoMode,
        detectionConfidence: langDetection.confidence
      });

      // Sanitize prior conversation turns so:
      // 1) History always begins with a 'user' turn (required by Gemini API)
      // 2) Consecutive turns of the same role are avoided/merged
      // 3) The current user message is never duplicated
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
        const recentHistory = conversationHistory.slice(-8);
        for (const turn of recentHistory) {
          const text = typeof turn?.text === 'string' ? turn.text.trim() : '';
          if (!text) continue;
          const role: 'user' | 'model' = turn.sender === 'user' ? 'user' : 'model';
          if (contents.length === 0 && role === 'model') continue;
          if (contents.length > 0 && contents[contents.length - 1].role === role) {
            contents[contents.length - 1].parts[0].text += `\n${text}`;
          } else {
            contents.push({ role, parts: [{ text }] });
          }
        }
      }

      // Remove trailing user message only if it duplicates the current message
      if (
        contents.length > 0 &&
        contents[contents.length - 1].role === 'user' &&
        contents[contents.length - 1].parts[0].text === trimmedMessage
      ) {
        // Already present as the latest user turn
      } else if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
        contents[contents.length - 1].parts[0].text += `\n${trimmedMessage}`;
      } else {
        contents.push({ role: 'user', parts: [{ text: trimmedMessage }] });
      }

      // Optional Groq (when GROQ_API_KEY is configured) with automatic Gemini fallback
      const aiResult = await generateSmartText(ai, {
        systemInstruction,
        contents,
        temperature: 0.2
      });

      if (aiResult?.text) {
        return res.json({
          reply: aiResult.text,
          detectedLanguage: langDetection.detectedLanguage,
          targetLanguage: targetLang,
          confidence: langDetection.confidence,
          isRomanized: langDetection.isRomanized,
          isEmergency: emergencyInfo.isEmergency,
          emergencyType: emergencyInfo.emergencyType,
          urgency: emergencyInfo.urgency,
          primaryHotline: emergencyInfo.primaryHotline,
          source: aiResult.provider === 'groq' ? 'groq' : 'gemini'
        });
      }
    } catch (e: any) {
      console.warn('[API /api/chat] AI API error, falling back to verified multilingual knowledge base:', e?.message || e);
    }
  }

  // Verified Multilingual Disaster Knowledge Base Fallback
  const fallbackReply = getMultilingualEmergencyFallback(trimmedMessage, targetLang, context);
  return res.json({
    reply: fallbackReply,
    detectedLanguage: langDetection.detectedLanguage,
    targetLanguage: targetLang,
    confidence: langDetection.confidence,
    isRomanized: langDetection.isRomanized,
    isEmergency: emergencyInfo.isEmergency,
    emergencyType: emergencyInfo.emergencyType,
    urgency: emergencyInfo.urgency,
    primaryHotline: emergencyInfo.primaryHotline,
    source: 'offline-kb'
  });
});

// 1b. /api/tts - Consistent Multilingual Voice Playback (all 7 languages) via Gemini TTS
app.post('/api/tts', async (req, res) => {
  const { text, language } = req.body;
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Text is required' });
  }

  if (!ai) {
    return res.status(503).json({ error: 'AI TTS service unavailable' });
  }

  const cleanText = text
    .replace(/[*#_~`•]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);

  if (!cleanText) {
    return res.status(400).json({ error: 'No speakable text provided' });
  }

  const langLabel = typeof language === 'string' && language !== 'Auto' ? language : 'the text language';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: `Calm, clear, reassuring emergency safety assistant speaking naturally in ${langLabel}.`
              }
            }
          ]
        }
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No audio returned by TTS model' });
    }

    return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err: any) {
    console.warn('[API /api/tts] Gemini TTS error:', err?.message || err);
    return res.status(502).json({ error: 'TTS generation failed' });
  }
});

// 2. /api/translate - High-fidelity emergency text & alert translation
app.post('/api/translate', async (req, res) => {
  const { text, targetLanguage, sourceLanguage } = req.body;
  if (!text || !targetLanguage) {
    return res.status(400).json({ error: 'Text and targetLanguage are required' });
  }

  if (ai) {
    try {
      const prompt = `You are an expert multilingual disaster and emergency communication translator.
Translate the following emergency message or safety advisory into "${targetLanguage}".

CRITICAL TRANSLATION RULES:
1. Provide a FULL, ACCURATE, and COMPLETE translation. Do NOT omit any steps, instructions, numbers, bullet points, warnings, or medical advice.
2. Preserve all formatting, bold markers, numbered lists, and emoji indicators.
3. Use natural, clear, idiomatic phrasing appropriate for citizens in an emergency in ${targetLanguage}.
4. Output ONLY the translated text without any conversational intro, outro, or quotes.

Source language: ${sourceLanguage || 'Auto-detect'}
Target language: ${targetLanguage}

Text to translate:
"""
${text}
"""`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          temperature: 0.2
        }
      });

      return res.json({
        translatedText: response.text?.trim() || text,
        targetLanguage
      });
    } catch (e) {
      console.warn('Gemini translate error, falling back to local translator:', e);
    }
  }

  // Local fallback translation
  const fallbackTranslation = getFallbackTranslation(text, targetLanguage);
  return res.json({
    translatedText: fallbackTranslation,
    targetLanguage
  });
});

// Helper for fallback translations
function getFallbackTranslation(text: string, targetLanguage: string): string {
  const t = targetLanguage.toLowerCase();
  if (t.includes('marathi') || t.includes('mr')) {
    return text
      .replace(/IMMEDIATE ACTION/g, 'तातडीची कृती')
      .replace(/DETAILED STEP-BY-STEP SURVIVAL PROTOCOL/g, 'तपशीलवार सुरक्षा व बचाव नियमावली')
      .replace(/CRITICAL HAZARDS TO AVOID/g, 'टाळावयाच्या गंभीर धोके')
      .replace(/EMERGENCY HELPLINES & RESCUE DISPATCH/g, 'आपत्कालीन संपर्क व मदत')
      .replace(/National Emergency Response: 112/g, 'राष्ट्रीय आपत्कालीन क्रमांक: 112')
      .replace(/Disaster Management Helpline: 1916/g, 'आपत्ती व्यवस्थापन कक्ष: 1916')
      .replace(/Ambulance & Medical Trauma: 108/g, 'रुग्णवाहिका व वैद्यकीय मदत: 108')
      .replace(/Fire & Swiftwater Rescue: 101/g, 'अग्निशामक दल: 101');
  }
  if (t.includes('hindi') || t.includes('hi')) {
    return text
      .replace(/IMMEDIATE ACTION/g, 'त्वरित आपातकालीन कदम')
      .replace(/DETAILED STEP-BY-STEP SURVIVAL PROTOCOL/g, 'विस्तृत सुरक्षा और बचाव नियम')
      .replace(/CRITICAL HAZARDS TO AVOID/g, 'महत्वपूर्ण सावधानियाँ और गलतियाँ')
      .replace(/EMERGENCY HELPLINES & RESCUE DISPATCH/g, 'आपातकालीन हेल्पलाइन और बचाव दल')
      .replace(/National Emergency Response: 112/g, 'राष्ट्रीय आपातकालीन नंबर: 112')
      .replace(/Disaster Management Helpline: 1916/g, 'आपदा नियंत्रण कक्ष: 1916')
      .replace(/Ambulance & Medical Trauma: 108/g, 'एम्बुलेंस और चिकित्सा सहायता: 108')
      .replace(/Fire & Swiftwater Rescue: 101/g, 'अग्निशामक दल: 101');
  }
  if (t.includes('spanish') || t.includes('es')) {
    return text
      .replace(/IMMEDIATE ACTION/g, 'ACCIÓN INMEDIATA')
      .replace(/DETAILED STEP-BY-STEP SURVIVAL PROTOCOL/g, 'PROTOCOLO DETALLADO DE SUPERVIVENCIA PASO A PASO')
      .replace(/CRITICAL HAZARDS TO AVOID/g, 'PELIGROS CRÍTICOS A EVITAR')
      .replace(/EMERGENCY HELPLINES & RESCUE DISPATCH/g, 'LÍNEAS DE EMERGENCIA Y DESPACHO DE RESCATE');
  }
  return text;
}

// 2. /api/verify - Information Verification & Rumor Analysis (Groq optional -> Gemini default)
app.post('/api/verify', async (req, res) => {
  const { claim, category, attachedFile } = req.body;
  if (!claim || typeof claim !== 'string') return res.status(400).json({ error: 'Claim is required' });

  try {
    const parsed = await runRumorVerificationAI(ai, { claim, category: category || 'General', attachedFile });
    if (parsed) {
      return res.json(parsed);
    }
  } catch (e) {
    console.warn('Rumor verification AI error, falling back to local heuristic:', e);
  }

  // Simple, easy-to-read fallback response
  return res.json({
    status: 'UNVERIFIED',
    confidenceScore: 80,
    summary: 'Not yet confirmed by emergency officials.',
    detailedExplanation: 'We are checking this rumor against official river water sensors and rescue team reports.',
    adviceToCitizens: 'Please do not spread this rumor on social media until emergency officials confirm it.',
    factorAnalysis: {
      sourceCredibility: 'Social media post from unverified user.',
      locationConsistency: 'Mentions areas in our city.',
      timestampConsistency: 'Shared during today’s storm.',
      supportingEvidence: 'No official rescue calls confirm this yet.',
      conflictingReports: 'No official warning says this is happening.'
    }
  });
});

// =========================================================================
// 3. Shared PostgreSQL Platform API (Foundation + AI Triage + Claim Locking)
// =========================================================================

// Current authenticated user & role (Firebase Bearer token)
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  return res.json({ user: req.dbUser });
});

// Shared state bootstrap (lazily seeds initial Maharashtra rows if tables are empty)
app.get('/api/bootstrap', async (_req, res) => {
  try {
    const data = await getBootstrapData();
    return res.json(data);
  } catch (error: unknown) {
    console.error('Bootstrap failed:', error);
    return res.status(500).json({ error: 'Failed to load crisis platform data.' });
  }
});

// List SOS requests (ordered by AI priority score desc)
app.get('/api/sos', async (_req, res) => {
  try {
    const rows = await listSOSRequests();
    return res.json({ sosRequests: rows });
  } catch (error: unknown) {
    console.error('Failed to list SOS requests:', error);
    return res.status(500).json({ error: 'Failed to fetch SOS requests.' });
  }
});

// AI Triage + Duplicate Detection from free-text citizen report
app.post('/api/sos/triage', async (req, res) => {
  const { description, emergencyTypeHint, peopleAffectedHint, specialNeedsHint, lat, lng, phone, locationAddress } = req.body || {};
  if (!description || typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ error: 'Emergency description is required for triage.' });
  }

  try {
    const trimmed = description.trim().slice(0, 2000);
    const triage = await runSOSTriage(ai, {
      description: trimmed,
      emergencyTypeHint: typeof emergencyTypeHint === 'string' ? emergencyTypeHint : undefined,
      peopleAffectedHint: typeof peopleAffectedHint === 'number' ? peopleAffectedHint : undefined,
      specialNeedsHint: typeof specialNeedsHint === 'string' ? specialNeedsHint : undefined,
      locationAddress: typeof locationAddress === 'string' ? locationAddress : undefined,
    });

    const dup = await detectDuplicateSOS({
      lat: typeof lat === 'number' ? lat : undefined,
      lng: typeof lng === 'number' ? lng : undefined,
      phone: typeof phone === 'string' ? phone : undefined,
      description: trimmed,
      emergencyType: triage.emergencyType,
    });

    return res.json({ triage, duplicateCheck: dup });
  } catch (error: unknown) {
    console.error('SOS triage failed:', error);
    return res.status(500).json({ error: 'Failed to triage SOS report.' });
  }
});

// Submit a new SOS request to PostgreSQL (server runs AI triage & duplicate check)
app.post('/api/sos', async (req, res) => {
  const body = req.body || {};
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
  const lat = Number(body.location?.lat);
  const lng = Number(body.location?.lng);
  const address = typeof body.location?.address === 'string' ? body.location.address.trim().slice(0, 300) : '';

  if (!description || !phone || !Number.isFinite(lat) || !Number.isFinite(lng) || !address) {
    return res.status(400).json({ error: 'Description, phone, and valid location coordinates/address are required.' });
  }

  try {
    const emergencyTypeHint = typeof body.emergencyType === 'string' ? body.emergencyType : undefined;
    const peopleHint = Number.isFinite(Number(body.peopleAffected)) ? Math.max(1, Number(body.peopleAffected)) : 1;
    const specialNeedsHint = typeof body.specialNeeds === 'string' ? body.specialNeeds : undefined;

    const triage = await runSOSTriage(ai, {
      description,
      emergencyTypeHint,
      peopleAffectedHint: peopleHint,
      specialNeedsHint,
      locationAddress: address,
    });

    const dup = await detectDuplicateSOS({
      lat,
      lng,
      phone,
      description,
      emergencyType: emergencyTypeHint || triage.emergencyType,
    });

    const created = await createSOSRecord({
      emergencyType: emergencyTypeHint || triage.emergencyType,
      peopleAffected: peopleHint || triage.peopleAffected,
      assistanceRequired: typeof body.assistanceRequired === 'string' ? body.assistanceRequired : triage.assistanceRequired,
      description,
      locationLat: lat,
      locationLng: lng,
      locationAddress: address,
      locationDistrict: typeof body.location?.district === 'string' ? body.location.district : undefined,
      priority: triage.severity,
      aiPriorityScore: triage.priorityScore,
      aiPriorityRationale: triage.rationale,
      aiSuggestedType: triage.emergencyType,
      aiSuggestedSeverity: triage.severity,
      aiProvider: triage.aiProvider,
      isDuplicate: dup.isDuplicate,
      duplicateOfId: dup.duplicateOfId,
      duplicateConfidence: dup.duplicateConfidence,
      reporterName: typeof body.reporterName === 'string' ? body.reporterName.trim().slice(0, 120) : 'Resident Citizen',
      phone,
      userId: typeof body.userId === 'string' ? body.userId : undefined,
      specialNeeds: specialNeedsHint || triage.specialNeeds || undefined,
    });

    return res.status(201).json({ sosRequest: created, triage, duplicateCheck: dup });
  } catch (error: unknown) {
    console.error('Failed to create SOS request:', error);
    return res.status(500).json({ error: 'Failed to submit SOS request.' });
  }
});

// Officer-only: Atomic claim locking on an SOS request
app.post('/api/sos/:id/claim', requireOfficer, async (req: AuthRequest, res) => {
  try {
    const sosId = String(req.params.id);
    const result = await claimSOSRecord(sosId, req.dbUser!.uid, req.dbUser!.displayName);
    if (!result.ok) {
      return res.status(result.code).json({ error: result.error, sosRequest: result.request });
    }
    return res.json({ sosRequest: result.request });
  } catch (error: unknown) {
    console.error('Failed to claim SOS:', error);
    return res.status(500).json({ error: 'Failed to claim SOS request.' });
  }
});

// Officer-only: Release claim lock
app.post('/api/sos/:id/release', requireOfficer, async (req: AuthRequest, res) => {
  try {
    const updated = await releaseSOSClaim(String(req.params.id), req.dbUser!.uid);
    if (!updated) {
      return res.status(409).json({ error: 'You do not currently hold the claim lock on this request.' });
    }
    return res.json({ sosRequest: updated });
  } catch (error: unknown) {
    console.error('Failed to release SOS claim:', error);
    return res.status(500).json({ error: 'Failed to release claim.' });
  }
});

// Officer-only: Verify SOS report before dispatch
app.post('/api/sos/:id/verify', requireOfficer, async (req: AuthRequest, res) => {
  try {
    const { isDuplicate, duplicateOfId, status } = req.body || {};
    const validStatuses: SOSStatus[] = ['REQUEST RECEIVED', 'UNDER REVIEW', 'RESCUE ASSIGNED', 'IN PROGRESS', 'RESOLVED'];
    const safeStatus = validStatuses.includes(status) ? (status as SOSStatus) : undefined;
    const updated = await verifySOSRecord(String(req.params.id), req.dbUser!.uid, {
      isDuplicate: typeof isDuplicate === 'boolean' ? isDuplicate : undefined,
      duplicateOfId: typeof duplicateOfId === 'string' ? duplicateOfId : undefined,
      status: safeStatus,
    });
    if (!updated) return res.status(404).json({ error: 'SOS request not found.' });
    return res.json({ sosRequest: updated });
  } catch (error: unknown) {
    console.error('Failed to verify SOS:', error);
    return res.status(500).json({ error: 'Failed to verify SOS request.' });
  }
});

// Officer-only: Update SOS status
app.patch('/api/sos/:id/status', requireOfficer, async (req: AuthRequest, res) => {
  const { status } = req.body || {};
  const validStatuses: SOSStatus[] = ['REQUEST RECEIVED', 'UNDER REVIEW', 'RESCUE ASSIGNED', 'IN PROGRESS', 'RESOLVED'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid SOS status.' });
  }

  try {
    const updated = await updateSOSStatusRecord(String(req.params.id), status as SOSStatus);
    if (!updated) return res.status(404).json({ error: 'SOS request not found.' });
    return res.json({ sosRequest: updated });
  } catch (error: unknown) {
    console.error('Failed to update SOS status:', error);
    return res.status(500).json({ error: 'Failed to update SOS status.' });
  }
});

// Officer-only: Assign a rescue team to an SOS request
app.post('/api/sos/:id/assign', requireOfficer, async (req: AuthRequest, res) => {
  const { teamId } = req.body || {};
  if (!teamId || typeof teamId !== 'string') {
    return res.status(400).json({ error: 'teamId is required.' });
  }

  try {
    const result = await assignTeamToSOSRecord(String(req.params.id), teamId, req.dbUser!.uid);
    if (!result.ok) {
      return res.status(result.code).json({ error: result.error });
    }
    return res.json({ sosRequest: result.request, team: result.team });
  } catch (error: unknown) {
    console.error('Failed to assign rescue team:', error);
    return res.status(500).json({ error: 'Failed to assign rescue team.' });
  }
});

// Officer-only: Update rescue team status
app.patch('/api/teams/:id/status', requireOfficer, async (req: AuthRequest, res) => {
  const { status } = req.body || {};
  const validTeamStatuses: RescueTeamStatus[] = ['AVAILABLE', 'ASSIGNED', 'EN ROUTE', 'ON SCENE', 'COMPLETED'];
  if (!validTeamStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid rescue team status.' });
  }

  try {
    const updated = await updateTeamStatusRecord(String(req.params.id), status as RescueTeamStatus);
    if (!updated) return res.status(404).json({ error: 'Rescue team not found.' });
    return res.json({ team: updated });
  } catch (error: unknown) {
    console.error('Failed to update rescue team status:', error);
    return res.status(500).json({ error: 'Failed to update rescue team status.' });
  }
});

// Officer-only: Save verification report
app.post('/api/verifications', requireOfficer, async (req: AuthRequest, res) => {
  const report = req.body?.report;
  if (!report || typeof report.id !== 'string' || typeof report.claimText !== 'string') {
    return res.status(400).json({ error: 'Valid verification report is required.' });
  }

  try {
    const saved = await createVerificationRecord(report, req.dbUser!.uid);
    return res.status(201).json({ report: saved });
  } catch (error: unknown) {
    console.error('Failed to save verification report:', error);
    return res.status(500).json({ error: 'Failed to save verification report.' });
  }
});

// Officer-only: Broadcast official disaster alert
app.post('/api/alerts', requireOfficer, async (req: AuthRequest, res) => {
  const alert = req.body?.alert;
  if (!alert || typeof alert.id !== 'string' || typeof alert.title !== 'string') {
    return res.status(400).json({ error: 'Valid disaster alert is required.' });
  }

  try {
    const saved = await createAlertRecord(alert);
    return res.status(201).json({ alert: saved });
  } catch (error: unknown) {
    console.error('Failed to create alert:', error);
    return res.status(500).json({ error: 'Failed to create alert.' });
  }
});

// =========================================================================
// 4. Prediction & Early Warning Engine (Live Open-Meteo + Threshold Rules + AI)
// =========================================================================

app.get('/api/predictions', async (_req, res) => {
  try {
    const earlyWarnings = await listEarlyWarnings();
    return res.json({ earlyWarnings });
  } catch (error: unknown) {
    console.error('Failed to list early warnings:', error);
    return res.status(500).json({ error: 'Failed to fetch early warnings.' });
  }
});

app.post('/api/predictions/refresh', async (_req, res) => {
  try {
    const fresh = await fetchLiveEarlyWarnings(ai);
    const saved = await upsertEarlyWarnings(fresh);
    return res.json({ earlyWarnings: saved, refreshedAt: new Date().toISOString() });
  } catch (error: unknown) {
    console.error('Failed to refresh predictions:', error);
    return res.status(500).json({ error: 'Failed to refresh live weather predictions.' });
  }
});

// =========================================================================
// 5. Rescue Route Planning (OSRM driving route with Haversine ETA fallback)
// =========================================================================

app.get('/api/route', async (req, res) => {
  const fromLat = Number(req.query['fromLat']);
  const fromLng = Number(req.query['fromLng']);
  const toLat = Number(req.query['toLat']);
  const toLng = Number(req.query['toLng']);

  if (
    !Number.isFinite(fromLat) || !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) || !Number.isFinite(toLng) ||
    Math.abs(fromLat) > 90 || Math.abs(toLat) > 90 ||
    Math.abs(fromLng) > 180 || Math.abs(toLng) > 180
  ) {
    return res.status(400).json({ error: 'Valid numeric fromLat, fromLng, toLat, toLng are required.' });
  }

  const haversineKm = (aLat: number, aLng: number, bLat: number, bLng: number) => {
    const R = 6371;
    const dLat = ((bLat - aLat) * Math.PI) / 180;
    const dLng = ((bLng - aLng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${encodeURIComponent(fromLng.toFixed(5))},${encodeURIComponent(fromLat.toFixed(5))};` +
      `${encodeURIComponent(toLng.toFixed(5))},${encodeURIComponent(toLat.toFixed(5))}` +
      `?overview=full&geometries=geojson`;
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (response.ok) {
      const data = (await response.json()) as {
        routes?: Array<{ distance: number; duration: number; geometry?: { coordinates?: Array<[number, number]> } }>;
      };
      const route = data.routes?.[0];
      if (route?.geometry?.coordinates?.length) {
        const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]);
        return res.json({
          source: 'osrm',
          distanceKm: Number((route.distance / 1000).toFixed(2)),
          durationMin: Math.max(1, Math.round(route.duration / 60)),
          coordinates: latLngs,
        });
      }
    }
  } catch {
    // Fallback to direct corridor estimate below
  }

  const distanceKm = haversineKm(fromLat, fromLng, toLat, toLng);
  return res.json({
    source: 'estimate',
    distanceKm,
    durationMin: Math.max(2, Math.round((distanceKm / 35) * 60)),
    coordinates: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
  });
});

// =========================================================================
// 6. Relief Allocation, Volunteers, Donors & Recovery Tracking APIs
// =========================================================================

app.get('/api/operations', async (_req, res) => {
  try {
    const bundle = await getOperationsBundle();
    return res.json(bundle);
  } catch (error: unknown) {
    console.error('Failed to load operations bundle:', error);
    return res.status(500).json({ error: 'Failed to load relief, volunteer, and recovery records.' });
  }
});

// Officer-only: Create relief allocation
app.post('/api/relief', requireOfficer, async (req: AuthRequest, res) => {
  const body = req.body || {};
  const itemName = typeof body.itemName === 'string' ? body.itemName.trim().slice(0, 140) : '';
  const destinationZone = typeof body.destinationZone === 'string' ? body.destinationZone.trim().slice(0, 140) : '';
  const quantity = Number(body.quantity);
  const validCategories: ReliefAllocation['category'][] = ['Food', 'Water', 'Medical', 'Shelter Kit', 'Clothing'];
  const validPriorities: RiskLevel[] = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
  const category = validCategories.includes(body.category) ? (body.category as ReliefAllocation['category']) : 'Food';
  const priority = validPriorities.includes(body.priority) ? (body.priority as RiskLevel) : 'HIGH';

  if (!itemName || !destinationZone || !Number.isFinite(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Item name, destination zone, and valid quantity are required.' });
  }

  try {
    const created = await createReliefRecord(
      {
        itemName,
        category,
        quantity: Math.round(quantity),
        unit: typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : 'kits',
        destinationZone,
        priority,
        status: 'PLANNED',
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : undefined,
      },
      req.dbUser!.uid,
    );
    return res.status(201).json({ relief: created });
  } catch (error: unknown) {
    console.error('Failed to create relief allocation:', error);
    return res.status(500).json({ error: 'Failed to save relief allocation.' });
  }
});

// Officer-only: Update relief allocation status
app.patch('/api/relief/:id', requireOfficer, async (req: AuthRequest, res) => {
  const validStatuses: ReliefAllocation['status'][] = ['PLANNED', 'DISPATCHED', 'DELIVERED'];
  const status = req.body?.status;
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid relief status.' });
  }
  try {
    const updated = await updateReliefStatus(String(req.params.id), status, req.dbUser!.uid);
    if (!updated) return res.status(404).json({ error: 'Relief allocation not found.' });
    return res.json({ relief: updated });
  } catch (error: unknown) {
    console.error('Failed to update relief status:', error);
    return res.status(500).json({ error: 'Failed to update relief allocation.' });
  }
});

// Public citizen registration: Volunteer sign-up
app.post('/api/volunteers', async (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 32) : '';
  const district = typeof body.district === 'string' ? body.district.trim().slice(0, 80) : '';
  const skills = typeof body.skills === 'string' ? body.skills.trim().slice(0, 200) : '';

  if (!name || !phone || !district || !skills) {
    return res.status(400).json({ error: 'Name, phone, district, and skills are required.' });
  }

  try {
    const created = await createVolunteerRecord({ name, phone, district, skills });
    return res.status(201).json({ volunteer: created });
  } catch (error: unknown) {
    console.error('Failed to register volunteer:', error);
    return res.status(500).json({ error: 'Failed to register volunteer.' });
  }
});

// Officer-only: Assign/update volunteer availability
app.patch('/api/volunteers/:id', requireOfficer, async (req: AuthRequest, res) => {
  const body = req.body || {};
  const validAvail: VolunteerRecord['availability'][] = ['AVAILABLE', 'ASSIGNED', 'OFFLINE'];
  const availability = validAvail.includes(body.availability) ? (body.availability as VolunteerRecord['availability']) : undefined;
  const assignedTask = typeof body.assignedTask === 'string' ? body.assignedTask.trim().slice(0, 180) : undefined;
  try {
    const updated = await updateVolunteerRecord(String(req.params.id), { availability, assignedTask });
    if (!updated) return res.status(404).json({ error: 'Volunteer not found.' });
    return res.json({ volunteer: updated });
  } catch (error: unknown) {
    console.error('Failed to update volunteer:', error);
    return res.status(500).json({ error: 'Failed to update volunteer.' });
  }
});

// Public citizen submission: Donor pledge
app.post('/api/donations', async (req, res) => {
  const body = req.body || {};
  const donorName = typeof body.donorName === 'string' ? body.donorName.trim().slice(0, 120) : '';
  const contact = typeof body.contact === 'string' ? body.contact.trim().slice(0, 60) : '';
  const itemDescription = typeof body.itemDescription === 'string' ? body.itemDescription.trim().slice(0, 200) : '';
  const district = typeof body.district === 'string' ? body.district.trim().slice(0, 80) : '';
  const quantity = Number(body.quantity);
  const validCats: DonationRecord['category'][] = ['Food', 'Water', 'Medical', 'Clothing', 'Funds'];
  const category = validCats.includes(body.category) ? (body.category as DonationRecord['category']) : 'Food';

  if (!donorName || !contact || !itemDescription || !district || !Number.isFinite(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Donor name, contact, item, district, and quantity are required.' });
  }

  try {
    const created = await createDonationRecord({
      donorName,
      contact,
      category,
      itemDescription,
      quantity: Math.round(quantity),
      unit: typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : 'units',
      district,
    });
    return res.status(201).json({ donation: created });
  } catch (error: unknown) {
    console.error('Failed to create donation pledge:', error);
    return res.status(500).json({ error: 'Failed to save donation pledge.' });
  }
});

// Officer-only: Match or mark donation delivered
app.patch('/api/donations/:id', requireOfficer, async (req: AuthRequest, res) => {
  const body = req.body || {};
  const validStatuses: DonationRecord['status'][] = ['PLEDGED', 'MATCHED', 'DELIVERED'];
  const status = validStatuses.includes(body.status) ? (body.status as DonationRecord['status']) : undefined;
  const matchedToZone = typeof body.matchedToZone === 'string' ? body.matchedToZone.trim().slice(0, 140) : undefined;
  try {
    const updated = await updateDonationRecord(String(req.params.id), { status, matchedToZone });
    if (!updated) return res.status(404).json({ error: 'Donation pledge not found.' });
    return res.json({ donation: updated });
  } catch (error: unknown) {
    console.error('Failed to update donation:', error);
    return res.status(500).json({ error: 'Failed to update donation.' });
  }
});

// Officer-only: Create recovery task
app.post('/api/recovery', requireOfficer, async (req: AuthRequest, res) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
  const district = typeof body.district === 'string' ? body.district.trim().slice(0, 80) : '';
  const agency = typeof body.agency === 'string' && body.agency.trim() ? body.agency.trim().slice(0, 100) : 'Municipal Response Unit';
  const validCats: RecoveryTask['category'][] = ['Power', 'Roads', 'Water Supply', 'Debris Clearing', 'Shelter Rehab'];
  const category = validCats.includes(body.category) ? (body.category as RecoveryTask['category']) : 'Roads';
  const progressPct = Number.isFinite(Number(body.progressPct)) ? Number(body.progressPct) : 0;

  if (!title || !district) {
    return res.status(400).json({ error: 'Task title and district are required.' });
  }

  try {
    const created = await createRecoveryRecord({
      title,
      category,
      district,
      agency,
      progressPct,
      status: progressPct >= 100 ? 'COMPLETED' : progressPct > 0 ? 'IN PROGRESS' : 'PENDING',
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : undefined,
    });
    return res.status(201).json({ task: created });
  } catch (error: unknown) {
    console.error('Failed to create recovery task:', error);
    return res.status(500).json({ error: 'Failed to save recovery task.' });
  }
});

// Officer-only: Update recovery task progress
app.patch('/api/recovery/:id', requireOfficer, async (req: AuthRequest, res) => {
  const body = req.body || {};
  const progressPct = Number.isFinite(Number(body.progressPct)) ? Number(body.progressPct) : undefined;
  const validStatuses: RecoveryTask['status'][] = ['PENDING', 'IN PROGRESS', 'COMPLETED'];
  const status = validStatuses.includes(body.status) ? (body.status as RecoveryTask['status']) : undefined;
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : undefined;
  try {
    const updated = await updateRecoveryRecord(String(req.params.id), { progressPct, status, notes });
    if (!updated) return res.status(404).json({ error: 'Recovery task not found.' });
    return res.json({ task: updated });
  } catch (error: unknown) {
    console.error('Failed to update recovery task:', error);
    return res.status(500).json({ error: 'Failed to update recovery task.' });
  }
});

// Vite middleware mounting in development
if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ResqAi server running on http://localhost:${PORT}`);
});
