import type { GoogleGenAI } from '@google/genai';
import type { RiskLevel } from './src/types/crisis.ts';

export type AIProvider = 'groq' | 'gemini' | 'heuristic';

export interface TriageInput {
  description: string;
  emergencyTypeHint?: string;
  peopleAffectedHint?: number;
  specialNeedsHint?: string;
  locationAddress?: string;
}

export interface TriageOutput {
  emergencyType: string;
  severity: RiskLevel;
  peopleAffected: number;
  assistanceRequired: string;
  specialNeeds: string;
  priorityScore: number;
  rationale: string;
  aiProvider: AIProvider;
}

const VALID_TYPES = ['Flood', 'Fire', 'Earthquake', 'Medical Emergency', 'Accident', 'Trapped', 'Other'];
const VALID_ASSISTANCE = ['Rescue', 'Medical', 'Evacuation', 'Transport', 'Other'];
const VALID_SEVERITIES: RiskLevel[] = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];

async function callGroqChat(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  jsonMode = false,
): Promise<string | null> {
  const groqKey = process.env['GROQ_API_KEY'];
  if (!groqKey || !groqKey.trim()) return null;

  try {
    const body: Record<string, unknown> = {
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.2,
    };
    if (jsonMode) {
      body['response_format'] = { type: 'json_object' };
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.warn('Groq API returned non-OK status:', res.status);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.warn('Groq API call failed, falling back to Gemini:', err);
    return null;
  }
}

export async function generateSmartText(
  ai: GoogleGenAI | null,
  params: {
    systemInstruction: string;
    contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
    temperature?: number;
  },
): Promise<{ text: string; provider: AIProvider } | null> {
  // 1. Optional Groq provider when GROQ_API_KEY is configured in server env
  const groqMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: params.systemInstruction },
    ...params.contents.map((c) => ({
      role: (c.role === 'model' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: c.parts.map((p) => p.text).join('\n'),
    })),
  ];
  const groqReply = await callGroqChat(groqMessages, false);
  if (groqReply) {
    return { text: groqReply, provider: 'groq' };
  }

  // 2. Default Gemini provider via @google/genai
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.2,
        },
      });
      if (response.text) {
        return { text: response.text.trim(), provider: 'gemini' };
      }
    } catch (err: any) {
      console.warn('Gemini 3.8 Flash failed, trying gemini-3.1-flash-lite:', err?.message || err);
      const response2 = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.2,
        },
      });
      if (response2.text) {
        return { text: response2.text.trim(), provider: 'gemini' };
      }
    }
  }

  return null;
}

function heuristicTriage(input: TriageInput): TriageOutput {
  const text = `${input.description} ${input.specialNeedsHint || ''} ${input.emergencyTypeHint || ''}`.toLowerCase();

  let emergencyType = VALID_TYPES.includes(input.emergencyTypeHint || '') ? input.emergencyTypeHint! : 'Other';
  if (/flood|water|submerg|river|rain|drain|पूर|बाढ़/.test(text)) emergencyType = 'Flood';
  else if (/fire|smoke|burn|flame|gas leak|आग/.test(text)) emergencyType = 'Fire';
  else if (/earthquake|quake|collapse|rubble|shaking|भूकंप/.test(text)) emergencyType = 'Earthquake';
  else if (/heart|bleed|blood|injury|unconscious|stroke|medical|ambulance|pregnant|breath/.test(text))
    emergencyType = 'Medical Emergency';
  else if (/accident|crash|collision|hit/.test(text)) emergencyType = 'Accident';
  else if (/trap|stuck|roof|terrace|stranded|locked/.test(text)) emergencyType = 'Trapped';

  let assistanceRequired = 'Rescue';
  if (/medical|doctor|ambulance|bleed|injury|pregnant|heart|medicine|oxygen/.test(text)) assistanceRequired = 'Medical';
  else if (/evacuat|shift|shelter|relocat/.test(text)) assistanceRequired = 'Evacuation';
  else if (/transport|vehicle|bus|boat lift/.test(text)) assistanceRequired = 'Transport';

  const countMatch = input.description.match(/\b(\d{1,3})\s*(people|persons|members|adults|kids|children|family|of us|log|jan)\b/i);
  const parsedCount = countMatch ? Number(countMatch[1]) : undefined;
  const peopleAffected = Math.max(1, Math.min(500, parsedCount || input.peopleAffectedHint || 1));

  const vulnerableHints: string[] = [];
  if (/elder|senior|old|grand|aged|बुजुर्ग/.test(text)) vulnerableHints.push('Elderly');
  if (/child|kid|baby|infant|toddler|newborn|बच्च/.test(text)) vulnerableHints.push('Children/Infant');
  if (/pregnan/.test(text)) vulnerableHints.push('Pregnant person');
  if (/wheelchair|disabl|bedridden|blind/.test(text)) vulnerableHints.push('Mobility/Special assistance');
  if (/injur|bleed|unconscious|chest pain|oxygen|insulin/.test(text)) vulnerableHints.push('Medical urgency');
  const specialNeeds = input.specialNeedsHint?.trim() || vulnerableHints.join(', ');

  let score = 45;
  const notes: string[] = [];
  if (emergencyType === 'Flood' || emergencyType === 'Fire' || emergencyType === 'Earthquake' || emergencyType === 'Trapped') {
    score += 20;
    notes.push(`${emergencyType} acute hazard (+20)`);
  } else if (emergencyType === 'Medical Emergency') {
    score += 22;
    notes.push('Medical emergency (+22)');
  }
  if (peopleAffected >= 5) {
    score += 20;
    notes.push(`${peopleAffected} people at risk (+20)`);
  } else if (peopleAffected >= 2) {
    score += 12;
    notes.push(`${peopleAffected} people at risk (+12)`);
  }
  if (vulnerableHints.length > 0 || (input.specialNeedsHint && input.specialNeedsHint.trim())) {
    score += 12;
    notes.push(`Vulnerable/medical needs: ${specialNeeds || 'flagged'} (+12)`);
  }
  if (/rising|waist|chest|urgent|help|immediate|drown|critical|unconscious|cannot breathe/.test(text)) {
    score += 10;
    notes.push('Urgent escalation cues detected (+10)');
  }

  score = Math.max(15, Math.min(99, score));
  let severity: RiskLevel = 'LOW';
  if (score >= 82) severity = 'CRITICAL';
  else if (score >= 66) severity = 'HIGH';
  else if (score >= 45) severity = 'MODERATE';

  return {
    emergencyType,
    severity,
    peopleAffected,
    assistanceRequired,
    specialNeeds,
    priorityScore: score,
    rationale: notes.join(' • ') || 'Standard triage classification applied.',
    aiProvider: 'heuristic',
  };
}

export async function runSOSTriage(ai: GoogleGenAI | null, input: TriageInput): Promise<TriageOutput> {
  const prompt = `Analyze this citizen emergency SOS report and extract structured triage fields.
Report text: "${input.description}"
User-selected type hint: ${input.emergencyTypeHint || 'None'}
People count hint: ${input.peopleAffectedHint ?? 'Not specified'}
Special needs hint: ${input.specialNeedsHint || 'None'}
Location: ${input.locationAddress || 'Unknown'}

Return ONLY a valid JSON object matching this exact structure:
{
  "emergencyType": "Flood" | "Fire" | "Earthquake" | "Medical Emergency" | "Accident" | "Trapped" | "Other",
  "severity": "LOW" | "MODERATE" | "HIGH" | "CRITICAL",
  "peopleAffected": integer (>= 1),
  "assistanceRequired": "Rescue" | "Medical" | "Evacuation" | "Transport" | "Other",
  "specialNeeds": "short string listing elderly/infants/medical needs or empty string",
  "priorityScore": integer from 15 to 99,
  "rationale": "1 concise sentence explaining the priority score factors"
}
Scoring guidance: life-threatening trapping/rising water/active fire/unconscious/bleeding = 82-99 CRITICAL; urgent evacuation/multiple people = 66-81 HIGH; non-immediate hazard = 45-65 MODERATE.`;

  const sanitize = (raw: string, provider: AIProvider): TriageOutput | null => {
    try {
      const parsed = JSON.parse(raw);
      const emergencyType = VALID_TYPES.includes(parsed.emergencyType) ? parsed.emergencyType : 'Other';
      const severity: RiskLevel = VALID_SEVERITIES.includes(parsed.severity) ? parsed.severity : 'HIGH';
      const assistanceRequired = VALID_ASSISTANCE.includes(parsed.assistanceRequired)
        ? parsed.assistanceRequired
        : 'Rescue';
      const peopleAffected = Math.max(1, Math.min(1000, Math.round(Number(parsed.peopleAffected) || input.peopleAffectedHint || 1)));
      const priorityScore = Math.max(15, Math.min(99, Math.round(Number(parsed.priorityScore) || 70)));
      const specialNeeds = typeof parsed.specialNeeds === 'string' ? parsed.specialNeeds.trim().slice(0, 200) : '';
      const rationale =
        typeof parsed.rationale === 'string' && parsed.rationale.trim()
          ? parsed.rationale.trim().slice(0, 320)
          : 'AI triage evaluation completed.';

      return {
        emergencyType,
        severity,
        peopleAffected,
        assistanceRequired,
        specialNeeds,
        priorityScore,
        rationale,
        aiProvider: provider,
      };
    } catch {
      return null;
    }
  };

  // 1. Optional Groq path
  const groqRaw = await callGroqChat(
    [
      {
        role: 'system',
        content: 'You are an emergency dispatch triage classifier. Return strict JSON only.',
      },
      { role: 'user', content: prompt },
    ],
    true,
  );
  if (groqRaw) {
    const out = sanitize(groqRaw, 'groq');
    if (out) return out;
  }

  // 2. Default Gemini path
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });
      if (response.text) {
        const out = sanitize(response.text.trim(), 'gemini');
        if (out) return out;
      }
    } catch (err: any) {
      console.warn('Gemini triage failed, using heuristic fallback:', err?.message || err);
    }
  }

  return heuristicTriage(input);
}

export async function runRumorVerificationAI(
  ai: GoogleGenAI | null,
  params: { claim: string; category: string; attachedFile?: string },
) {
  const prompt = `Analyze this disaster claim or rumor from social media:
"${params.claim}"
Disaster type: ${params.category}
Attached evidence filename: ${params.attachedFile || 'None'}

Please check this claim and explain in SIMPLE, EASY-TO-UNDERSTAND English.
Return a STRICT JSON object in this exact schema:
{
  "status": "SUPPORTED" | "UNVERIFIED" | "CONTRADICTED" | "HIGH CONCERN",
  "confidenceScore": number (50 to 99),
  "summary": "1-2 very simple sentences explaining if this is true, fake, or uncertain",
  "detailedExplanation": "Simple, clear explanation of what is really happening and why",
  "adviceToCitizens": "Clear, practical safety steps telling people what they should do right now",
  "factorAnalysis": {
    "sourceCredibility": "Is the person or group sharing this trustworthy?",
    "locationConsistency": "Does this match the real places and areas involved?",
    "timestampConsistency": "Does the timing match recent events?",
    "supportingEvidence": "Are there real official reports confirming this?",
    "conflictingReports": "Are official sources saying something different?"
  }
}`;

  const groqRaw = await callGroqChat(
    [
      { role: 'system', content: 'You are a disaster misinformation fact-checker. Return strict JSON only.' },
      { role: 'user', content: prompt },
    ],
    true,
  );
  if (groqRaw) {
    try {
      return JSON.parse(groqRaw);
    } catch {
      // fall through
    }
  }

  if (ai) {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });
    if (response.text) {
      return JSON.parse(response.text);
    }
  }

  return null;
}

export async function generateRiskExplanationAI(
  ai: GoogleGenAI | null,
  params: {
    region: string;
    hazard: string;
    riskLevel: RiskLevel;
    rainfallMm: number;
    rainfall24hMm: number;
    riverDischargeM3s: number;
    windSpeedKmh: number;
    soilSaturationPct: number;
    thresholdTriggered: string;
  },
): Promise<{ explanation: string; actions: string[]; provider: AIProvider }> {
  const fallbackExplanation =
    `${params.region}: ${params.riskLevel} ${params.hazard.toLowerCase()} risk based on live weather & river telemetry ` +
    `(rain ${params.rainfallMm} mm/hr, 24h ${params.rainfall24hMm} mm, river discharge ${params.riverDischargeM3s} m³/s, wind ${params.windSpeedKmh} km/h). ` +
    `Rule triggered: ${params.thresholdTriggered}.`;

  const fallbackActions =
    params.riskLevel === 'CRITICAL'
      ? [
          'Move immediately to higher ground or designated shelter.',
          'Avoid flooded bridges, underpasses, and electrical lines.',
          'Keep phone charged and dial 112 for urgent evacuation.',
        ]
      : params.riskLevel === 'HIGH'
        ? [
            'Prepare an emergency go-bag with documents, water, and medicines.',
            'Monitor local river levels and municipal advisories closely.',
            'Avoid non-essential travel in low-lying corridors.',
          ]
        : params.riskLevel === 'MODERATE'
          ? [
              'Stay informed through official weather and district bulletins.',
              'Clear household drains and secure loose outdoor items.',
              'Check on elderly or vulnerable neighbors.',
            ]
          : [
              'Conditions are currently within normal safety thresholds.',
              'Keep emergency numbers (112 / 108 / 1916) saved on your phone.',
            ];

  const prompt = `Write a concise, clear citizen-facing disaster risk explanation for ${params.region}, Maharashtra.
Live metrics:
- Hazard assessed: ${params.hazard}
- Computed threshold risk level: ${params.riskLevel}
- Rule triggered: ${params.thresholdTriggered}
- Current rainfall: ${params.rainfallMm} mm/hr
- 24h rainfall total: ${params.rainfall24hMm} mm
- River discharge: ${params.riverDischargeM3s} m³/s
- Wind speed: ${params.windSpeedKmh} km/h
- Estimated soil saturation: ${params.soilSaturationPct}%

Return ONLY valid JSON:
{
  "explanation": "1-2 plain-English sentences explaining what these numbers mean for residents right now (no hype, no jargon).",
  "actions": ["action 1", "action 2", "action 3"]
}`;

  const parseJson = (raw: string): { explanation: string; actions: string[] } | null => {
    try {
      const parsed = JSON.parse(raw);
      const explanation =
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim().slice(0, 360)
          : '';
      const actions = Array.isArray(parsed.actions)
        ? parsed.actions
            .filter((x: unknown) => typeof x === 'string' && x.trim())
            .slice(0, 4)
            .map((s: string) => s.trim().slice(0, 140))
        : [];
      if (!explanation) return null;
      return { explanation, actions: actions.length ? actions : fallbackActions };
    } catch {
      return null;
    }
  };

  // 1. Optional Groq path
  const groqRaw = await callGroqChat(
    [
      { role: 'system', content: 'You are a meteorological risk communicator. Return strict JSON only.' },
      { role: 'user', content: prompt },
    ],
    true,
  );
  if (groqRaw) {
    const out = parseJson(groqRaw);
    if (out) return { ...out, provider: 'groq' };
  }

  // 2. Default Gemini path
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });
      if (response.text) {
        const out = parseJson(response.text.trim());
        if (out) return { ...out, provider: 'gemini' };
      }
    } catch (err: any) {
      console.warn('Gemini risk explanation failed, using fallback:', err?.message || err);
    }
  }

  return { explanation: fallbackExplanation, actions: fallbackActions, provider: 'heuristic' };
}

