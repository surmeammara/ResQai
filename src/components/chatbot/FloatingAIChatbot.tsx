import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useCrisisStore, calculateDistanceKm } from '../../data/crisisStore';
import { 
  Sparkles, 
  X, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Globe, 
  Bot, 
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  LifeBuoy,
  MapPin,
  PhoneCall,
  Share2,
  Loader2,
  WifiOff
} from 'lucide-react';
import { 
  SUPPORTED_LANGUAGES, 
  MULTILINGUAL_KNOWLEDGE_BASE,
  classifyEmergency,
  detectLanguage 
} from '../../../serverChatbot';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  detectedLanguage?: string;
  targetLanguage?: string;
  isEmergency?: boolean;
  emergencyType?: string;
  urgency?: string;
  primaryHotline?: string;
  source?: 'gemini' | 'offline-kb' | 'system';
}

const CHAT_LANG_KEY = 'resqai_chat_lang_v1';
const CHAT_MESSAGES_KEY = 'resqai_chat_messages_v1';
const MAX_STORED_MESSAGES = 40;

const LANGUAGE_GREETINGS: Record<string, string> = {
  Auto: "🌐 Auto-Detect Enabled: Hello! I am RESQAI, your disaster-response assistant. Type or speak in any of our 7 supported languages (English, हिन्दी, मराठी, ગુજરાતી, বাংলা, தமிழ், తెలుగు) or Romanized text. How can I help you?",
  English: MULTILINGUAL_KNOWLEDGE_BASE.English.greeting,
  Hindi: MULTILINGUAL_KNOWLEDGE_BASE.Hindi.greeting,
  Marathi: MULTILINGUAL_KNOWLEDGE_BASE.Marathi.greeting,
  Gujarati: MULTILINGUAL_KNOWLEDGE_BASE.Gujarati.greeting,
  Bengali: MULTILINGUAL_KNOWLEDGE_BASE.Bengali.greeting,
  Tamil: MULTILINGUAL_KNOWLEDGE_BASE.Tamil.greeting,
  Telugu: MULTILINGUAL_KNOWLEDGE_BASE.Telugu.greeting,
};

const LANGUAGE_PROMPTS: Record<string, string[]> = {
  English: [
    '🌊 Flood survival: immediate steps in rising water',
    '🏕️ Where is the nearest safe relief shelter camp?',
    '🩹 Bleeding & burns emergency first-aid',
    '📞 Official rescue helplines (112, 108, 101)',
    '🎒 72-Hour emergency Go-Bag checklist'
  ],
  Hindi: [
    '🌊 बाढ़ आने पर क्या करें? (तुरंत कदम)',
    '🏕️ नज़दीकी सुरक्षित राहत शिविर कहाँ है?',
    '🩹 गंभीर चोट व रक्तस्राव पर प्राथमिक उपचार',
    '📞 आपातकालीन हेल्पलाइन नंबर (112, 108, 1077)',
    '🎒 72 घंटे का इमरजेंसी बैग चेकलिस्ट'
  ],
  Marathi: [
    '🌊 पूर आला तर काय करावे? (तातडीचे नियम)',
    '🏕️ जवळचे सुरक्षित निवारा केंद्र कुठे आहे?',
    '🩹 गंभीर रक्तस्त्राव व जखमेवर प्रथमोपचार',
    '📞 आपत्कालीन संपर्क क्रमांक (112, 1916, 108)',
    '🎒 ७२ तासांचे इमर्जन्सी किट कसे तयार करावे?'
  ],
  Gujarati: [
    '🌊 પૂરના પાણીમાં બચવાના તાત્કાલિક ઉપાયો',
    '🏕️ નજીકની સલામત રાહત છાવણી ક્યાં છે?',
    '🩹 રક્તસ્રાવ અને દાઝવા પર પ્રાથમિક સારવાર',
    '📞 ઇમરજન્સી હેલ્પલાઇન નંબરો (112, 108, 1077)',
    '🎒 72 કલાકની ઇમરજન્સી કીટ કેવી રીતે બનાવવી?'
  ],
  Bengali: [
    '🌊 বন্যায় বাঁচার তাৎক্ষণিক জীবন রক্ষাকারী উপায়',
    '🏕️ নিকটবর্তী নিরাপদ আশ্রয়কেন্দ্র কোথায়?',
    '🩹 রক্তপাত ও আঘাতের জরুরি প্রাথমিক চিকিৎসা',
    '📞 জরুরি হেল্পলাইন নম্বর (112, 108, 1077)',
    '🎒 ৭২ ঘণ্টার জরুরি ব্যাগ তালিকা'
  ],
  Tamil: [
    '🌊 வெள்ளத்தில் உயிர் பிழைப்பதற்கான உடனடி வழிகள்',
    '🏕️ அருகிலுள்ள பாதுகாப்பான நிவாரண முகாம் எங்கே?',
    '🩹 ரத்தப்போக்கு மற்றும் தீக்காய முதலுதவி',
    '📞 அவசர உதவி எண்கள் (112, 108, 1077)',
    '🎒 72 மணி நேர அவசர கிட்'
  ],
  Telugu: [
    '🌊 వరద నీరు పెరిగినప్పుడు తక్షణ రక్షణ చర్యలు',
    '🏕️ సమీపంలోని పునరావాస కేంద్రం ఎక్కడ ఉంది?',
    '🩹 రక్తస్రావం మరియు కాలిన గాయాలకు ప్రథమ చికిత్స',
    '📞 అత్యవసర హెల్ప్‌లైన్ నంబర్లు (112, 108, 1077)',
    '🎒 72 గంటల అత్యవసర కిట్'
  ]
};

const LANGUAGE_PLACEHOLDERS: Record<string, string> = {
  Auto: 'Ask in any language (English, हिंदी, मराठी, ગુજરાતી, বাংলা, தமிழ், తెలుగు)...',
  English: 'Ask safety steps, flood survival, or first aid in English...',
  Hindi: 'हिंदी में पूछें (उदा. बाढ़ से बचाव, राहत शिविर, प्राथमिक चिकित्सा)...',
  Marathi: 'मराठीत विचारा (उदा. पुरात काय करावे, निवारा केंद्र, प्रथमोपचार)...',
  Gujarati: 'ગુજરાતીમાં પૂછો (દા.ત. પૂરના ઉપાયો, રાહત છાવણી, સારવાર)...',
  Bengali: 'বাংলায় প্রশ্ন করুন (যেমন: বন্যা থেকে রক্ষা, আশ্রয়কেন্দ্র, প্রাথমিক চিকিৎসা)...',
  Tamil: 'தமிழில் கேளுங்கள் (எ.கா: வெள்ள பாதுகாப்பு, நிவாரண முகாம், முதலுதவி)...',
  Telugu: 'తెలుగులో అడగండి (ఉదా: వరద రక్షణ, పునరావాస కేంద్రం, ప్రథమ చికిత్స)...'
};

function loadInitialLanguage(): string {
  if (typeof window === 'undefined') return 'Auto';
  try {
    const saved = localStorage.getItem(CHAT_LANG_KEY);
    if (saved && (saved === 'Auto' || SUPPORTED_LANGUAGES.some(l => l.name === saved))) {
      return saved;
    }
  } catch (e) {
    console.warn('Failed to load chat language preference:', e);
  }
  return 'Auto';
}

function loadInitialMessages(lang: string): ChatMessage[] {
  const defaultWelcome: ChatMessage[] = [
    {
      id: 'welcome',
      sender: 'assistant',
      text: LANGUAGE_GREETINGS[lang] || LANGUAGE_GREETINGS['Auto'],
      timestamp: 'Live',
      targetLanguage: lang,
      source: 'system'
    }
  ];
  if (typeof window === 'undefined') return defaultWelcome;
  try {
    const saved = localStorage.getItem(CHAT_MESSAGES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(-MAX_STORED_MESSAGES);
      }
    }
  } catch (e) {
    console.warn('Failed to load saved chat history:', e);
  }
  return defaultWelcome;
}

interface FloatingAIChatbotProps {
  onOpenSOS: () => void;
  onOpenGIS: () => void;
}

export const FloatingAIChatbot: React.FC<FloatingAIChatbotProps> = ({
  onOpenSOS,
  onOpenGIS
}) => {
  const { userLocation, proximityRisk, alerts, facilities } = useCrisisStore();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => loadInitialLanguage());
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadInitialMessages(loadInitialLanguage()));
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedLocId, setSharedLocId] = useState<string | null>(null);
  const [activeDetectedLang, setActiveDetectedLang] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string, durationMs = 4000) => {
    setNotice(msg);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, durationMs);
  };

  // Compute nearest operational shelters and hospitals to ground AI answers in real app data
  const nearestFacilities = useMemo(() => {
    if (!Array.isArray(facilities) || facilities.length === 0) return [];
    return facilities
      .map(f => ({
        name: f.name,
        type: f.type,
        distanceKm: calculateDistanceKm(
          userLocation.lat,
          userLocation.lng,
          f.location.lat,
          f.location.lng
        ),
        availableBeds: f.availableBeds,
        status: f.status,
        contactPhone: f.contactPhone
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);
  }, [facilities, userLocation.lat, userLocation.lng]);

  // Persist language choice
  useEffect(() => {
    try {
      localStorage.setItem(CHAT_LANG_KEY, selectedLanguage);
    } catch (e) {
      console.warn('Failed to persist chat language:', e);
    }
  }, [selectedLanguage]);

  // Persist recent chat history
  useEffect(() => {
    try {
      localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)));
    } catch (e) {
      console.warn('Failed to persist chat history:', e);
    }
  }, [messages]);

  // Cleanup recognition, audio playback, and timers on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Stop any playing audio (either Gemini WAV or browser speechSynthesis)
  const stopAllSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCurrentlySpeakingId(null);
    setLoadingSpeechId(null);
  };

  // When user explicitly selects or changes language
  const handleLanguageChange = (newLang: string) => {
    setSelectedLanguage(newLang);
    setActiveDetectedLang(null);
    stopAllSpeech();
    const greeting = LANGUAGE_GREETINGS[newLang] || LANGUAGE_GREETINGS['English'];

    if (messages.length <= 1) {
      setMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          text: greeting,
          timestamp: 'Live',
          targetLanguage: newLang,
          source: 'system'
        }
      ]);
    } else {
      setMessages(prev => [
        ...prev,
        {
          id: `lang-switch-${Date.now()}`,
          sender: 'assistant',
          text: `🌐 Language switched to ${newLang}.\n${greeting}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          targetLanguage: newLang,
          source: 'system'
        }
      ]);
    }
  };

  // Reset conversation to start fresh
  const handleResetChat = () => {
    const greeting = LANGUAGE_GREETINGS[selectedLanguage] || LANGUAGE_GREETINGS['Auto'];
    stopAllSpeech();
    const fresh: ChatMessage[] = [
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        text: greeting,
        timestamp: 'Live',
        targetLanguage: selectedLanguage,
        source: 'system'
      }
    ];
    setMessages(fresh);
    setActiveDetectedLang(null);
    setNotice(null);
    try {
      localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  // Auto scroll
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isTyping]);

  // Speech Recognition (Web Speech API) with proper ref stop handling
  const toggleSpeechRecognition = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showNotice('Voice input is not supported in this browser. Please type your message.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      let locale = 'en-IN';
      if (selectedLanguage !== 'Auto') {
        const langObj = SUPPORTED_LANGUAGES.find(l => l.name === selectedLanguage);
        if (langObj) locale = langObj.speechLocale;
      } else if (activeDetectedLang) {
        const langObj = SUPPORTED_LANGUAGES.find(l => l.name === activeDetectedLang);
        if (langObj) locale = langObj.speechLocale;
      }

      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognition.onerror = (e: any) => {
        console.warn('Speech recognition error:', e);
        setIsListening(false);
        recognitionRef.current = null;
        if (e?.error === 'not-allowed') {
          showNotice('Microphone permission denied. Enable mic access or type your message.');
        } else if (e?.error === 'no-speech') {
          showNotice('No speech detected. Tap the mic and try speaking again.');
        }
      };
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInputText(prev => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.start();
    } catch (e) {
      console.warn('Speech recognition start failed:', e);
      setIsListening(false);
      recognitionRef.current = null;
      showNotice('Could not start voice input. Please type your message.');
    }
  };

  // Fallback browser TTS when server Gemini TTS is unavailable or offline
  const speakWithBrowserTTS = (text: string, msgId: string, effectiveLang: string) => {
    if (!('speechSynthesis' in window)) {
      showNotice('Audio playback is not available in this browser.');
      return;
    }

    const clean = text
      .replace(/[*#_~`•]/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(clean);
    const langObj = SUPPORTED_LANGUAGES.find(l => l.name.toLowerCase() === effectiveLang.toLowerCase());
    utterance.lang = langObj ? langObj.speechLocale : 'en-IN';

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0 && langObj) {
      const match = voices.find(v =>
        v.lang === langObj.speechLocale ||
        v.lang.startsWith(langObj.code) ||
        v.name.toLowerCase().includes(langObj.name.toLowerCase())
      );
      if (match) {
        utterance.voice = match;
      }
    }

    utterance.rate = 0.95;
    utterance.onend = () => setCurrentlySpeakingId(null);
    utterance.onerror = () => setCurrentlySpeakingId(null);
    setCurrentlySpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  // Multilingual Text-to-Speech: uses server Gemini TTS for consistent all-7-language voices,
  // with automatic graceful fallback to browser speechSynthesis when offline or unavailable.
  const speakText = async (text: string, msgId: string, msgLanguage?: string) => {
    if (currentlySpeakingId === msgId || loadingSpeechId === msgId) {
      stopAllSpeech();
      return;
    }

    stopAllSpeech();
    const effectiveLang = msgLanguage || (selectedLanguage !== 'Auto' ? selectedLanguage : (activeDetectedLang || 'English'));

    setLoadingSpeechId(msgId);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: effectiveLang })
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audioRef.current = audio;
          audio.onended = () => {
            setCurrentlySpeakingId(null);
            audioRef.current = null;
          };
          audio.onerror = () => {
            setCurrentlySpeakingId(null);
            audioRef.current = null;
          };
          setLoadingSpeechId(null);
          setCurrentlySpeakingId(msgId);
          await audio.play();
          return;
        }
      }
    } catch (err) {
      console.warn('Server TTS unavailable, falling back to browser speech:', err);
    }

    setLoadingSpeechId(null);
    speakWithBrowserTTS(text, msgId, effectiveLang);
  };

  // Copy text helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => {
      showNotice('Could not copy text to clipboard.');
    });
  };

  // Copy shareable emergency location snippet for family / SMS
  const handleShareLocation = (id: string) => {
    const locName = userLocation.address || userLocation.locationName;
    const coords = `${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`;
    const shareText = `EMERGENCY - Need assistance.\nLocation: ${locName}\nGPS: ${coords}\nRisk Level: ${proximityRisk.currentRiskLevel}\nMap: https://maps.google.com/?q=${coords}`;
    navigator.clipboard.writeText(shareText).then(() => {
      setSharedLocId(id);
      showNotice('Emergency location copied. Paste it into SMS or WhatsApp to share.');
      setTimeout(() => setSharedLocId(null), 2500);
    }).catch(() => {
      showNotice('Could not copy location details.');
    });
  };

  // Send message - with clean multi-turn history, real shelter context & 7-language support
  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query || isTyping) return;

    const priorConversation = messages
      .filter(m => !m.id.startsWith('welcome') && !m.id.startsWith('lang-switch') && m.source !== 'system')
      .slice(-8)
      .map(m => ({
        sender: m.sender,
        text: m.text
      }));

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          language: selectedLanguage,
          conversationHistory: priorConversation,
          context: {
            userLocation: userLocation.address || userLocation.locationName,
            currentRisk: proximityRisk.currentRiskLevel,
            warning: proximityRisk.warningMessage,
            activeAlertCount: alerts.length,
            activeAlerts: alerts.slice(0, 3).map(a => `${a.severity}: ${a.title} (${a.region})`),
            nearestFacilities
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const replyText = data.reply || 'Please follow official disaster management advisories.';
        
        if (data.detectedLanguage) {
          setActiveDetectedLang(data.detectedLanguage);
        }

        setMessages(prev => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            sender: 'assistant',
            text: replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            detectedLanguage: data.detectedLanguage,
            targetLanguage: data.targetLanguage || selectedLanguage,
            isEmergency: data.isEmergency,
            emergencyType: data.emergencyType,
            urgency: data.urgency,
            primaryHotline: data.primaryHotline,
            source: data.source === 'offline-kb' ? 'offline-kb' : 'gemini'
          }
        ]);
        setIsTyping(false);
        return;
      }
    } catch (err) {
      console.warn('Backend /api/chat error, utilizing direct offline knowledge base:', err);
    }

    // Direct offline client fallback if server / network is unavailable
    const clientDetection = detectLanguage(query);
    const targetLang = (selectedLanguage === 'Auto') 
      ? clientDetection.detectedLanguage 
      : selectedLanguage;
    const clientEmergency = classifyEmergency(query);
    const kb = MULTILINGUAL_KNOWLEDGE_BASE[targetLang] || MULTILINGUAL_KNOWLEDGE_BASE['English'];

    let offlineReply = kb.general;
    if (clientEmergency.emergencyType === 'flood') offlineReply = kb.flood;
    else if (clientEmergency.emergencyType === 'fire') offlineReply = kb.fire;
    else if (clientEmergency.emergencyType === 'earthquake') offlineReply = kb.earthquake;
    else if (clientEmergency.emergencyType === 'cyclone') offlineReply = kb.cyclone;
    else if (clientEmergency.emergencyType === 'medical') offlineReply = kb.medical;
    else if (clientEmergency.emergencyType === 'shelter') offlineReply = kb.shelter;

    setActiveDetectedLang(clientDetection.detectedLanguage);

    setMessages(prev => [
      ...prev,
      {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: offlineReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        detectedLanguage: clientDetection.detectedLanguage,
        targetLanguage: targetLang,
        isEmergency: clientEmergency.isEmergency,
        emergencyType: clientEmergency.emergencyType,
        urgency: clientEmergency.urgency,
        primaryHotline: clientEmergency.primaryHotline,
        source: 'offline-kb'
      }
    ]);
    setIsTyping(false);
  };

  // Chips & placeholder determined by current explicit or detected language
  const effectiveLangKey = (selectedLanguage !== 'Auto') 
    ? selectedLanguage 
    : (activeDetectedLang || 'English');
  const currentChips = LANGUAGE_PROMPTS[effectiveLangKey] || LANGUAGE_PROMPTS['English'];
  const currentPlaceholder = LANGUAGE_PLACEHOLDERS[selectedLanguage] || LANGUAGE_PLACEHOLDERS['Auto'];

  return (
    <>
      {/* 1. Persistent Floating Button (Bottom-Right) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 bg-[#0B1F3A] hover:bg-[#102A4C] text-[#00E5E5] font-black text-xs sm:text-sm uppercase tracking-wider rounded-full shadow-2xl border-2 border-[#00A6A6] flex items-center gap-2.5 transition-all hover:scale-105 group cursor-pointer"
          style={{
            boxShadow: '0 0 24px rgba(0, 166, 166, 0.5)'
          }}
          aria-label="Open ResqAi Multilingual Emergency Assistant"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#00A6A6] animate-ping" />
          <Sparkles className="w-4 h-4 text-[#00E5E5] group-hover:rotate-12 transition-transform" />
          <span>✦ RESQAI (7 LANGUAGES)</span>
        </button>
      )}

      {/* 2. Floating AI Chatbot Window */}
      {isOpen && (
        <div 
          className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 w-[95vw] sm:w-[460px] h-[640px] max-h-[92vh] bg-[#071322] border-2 border-[#00A6A6] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 text-white font-sans"
          style={{
            fontFamily: '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Gujarati", "Noto Sans Bengali", "Noto Sans Tamil", "Noto Sans Telugu", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
          }}
        >
          
          {/* Header with 7-Language Selector */}
          <div className="bg-[#0B1F3A] border-b border-[#1E3A5F] px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#00A6A6]/20 border border-[#00A6A6] flex items-center justify-center text-[#00A6A6] shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-xs sm:text-sm leading-tight flex items-center gap-1.5 text-white truncate">
                  <span>RESQAI SAFETY ASSISTANT</span>
                </h3>
                <div className="flex items-center gap-1.5 text-[10px] text-[#00E5E5] font-medium truncate">
                  <span>
                    {selectedLanguage === 'Auto' 
                      ? `Auto${activeDetectedLang ? ` (${activeDetectedLang})` : ''}` 
                      : selectedLanguage}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-emerald-400">7 Languages</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Language Selector Dropdown */}
              <div className="flex items-center gap-1 bg-[#071322] border border-[#00A6A6] rounded-lg px-2 py-1 shadow-sm">
                <Globe className="w-3.5 h-3.5 text-[#00E5E5] shrink-0" />
                <select
                  value={selectedLanguage}
                  onChange={e => handleLanguageChange(e.target.value)}
                  className="bg-transparent text-white text-[11px] font-bold focus:outline-none cursor-pointer max-w-[110px] truncate"
                  title="Choose language or Auto-detect"
                >
                  <option value="Auto" className="bg-[#071322] text-white">🌐 Auto Detect</option>
                  {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang.code} value={lang.name} className="bg-[#071322] text-white">
                      {lang.native} ({lang.name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Session */}
              <button
                onClick={handleResetChat}
                className="p-1.5 text-[#94A3B8] hover:text-white hover:bg-[#1E3A5F] rounded-lg transition-colors cursor-pointer"
                title="Reset / Start New Chat Session"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Close */}
              <button
                onClick={() => {
                  stopAllSpeech();
                  setIsOpen(false);
                }}
                className="p-1.5 text-[#94A3B8] hover:text-white hover:bg-[#1E3A5F] rounded-lg transition-colors cursor-pointer"
                title="Close Assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick 1-Tap Language Bar (All 7 Languages + Auto) */}
          <div className="bg-[#071322] px-3 py-1.5 border-b border-[#1E3A5F] flex items-center gap-1 overflow-x-auto no-scrollbar text-xs">
            <span className="text-[10px] text-[#94A3B8] font-bold shrink-0 mr-1">Lang:</span>
            
            <button
              onClick={() => handleLanguageChange('Auto')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all shrink-0 cursor-pointer ${
                selectedLanguage === 'Auto'
                  ? 'bg-[#00A6A6] text-[#071322] shadow font-black scale-105'
                  : 'bg-[#0B1F3A] text-[#CBD5E1] hover:text-white border border-[#1E3A5F]'
              }`}
            >
              🌐 Auto
            </button>

            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.name)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all shrink-0 cursor-pointer ${
                  selectedLanguage === lang.name
                    ? 'bg-[#00A6A6] text-[#071322] shadow font-black scale-105'
                    : 'bg-[#0B1F3A] text-[#CBD5E1] hover:text-white border border-[#1E3A5F]'
                }`}
                title={lang.name}
              >
                {lang.native}
              </button>
            ))}
          </div>

          {/* Emergency Safety Dispatch Ribbon */}
          <div className="bg-[#D32F2F]/20 border-b border-[#D32F2F]/40 px-3 py-1.5 text-[11px] text-red-200 flex items-center justify-between gap-2">
            <span className="truncate flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="truncate">
                Urgent? Call{' '}
                <a href="tel:112" className="underline font-bold hover:text-white">112</a>
                {' / '}
                <a href="tel:108" className="underline font-bold hover:text-white">108</a>
                {' / '}
                <a href="tel:101" className="underline font-bold hover:text-white">101</a>
              </span>
            </span>
            <button
              onClick={() => {
                stopAllSpeech();
                setIsOpen(false);
                onOpenSOS();
              }}
              className="bg-[#D32F2F] hover:bg-red-700 text-white font-black px-2.5 py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0 transition-colors shadow cursor-pointer flex items-center gap-1"
            >
              <LifeBuoy className="w-3 h-3" />
              <span>HIT SOS</span>
            </button>
          </div>

          {/* Inline Notice Banner (replaces browser alert dialogs) */}
          {notice && (
            <div className="bg-[#102A4C] border-b border-[#00A6A6]/40 px-3 py-1.5 text-[11px] text-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="leading-snug">{notice}</span>
              <button
                onClick={() => setNotice(null)}
                className="text-[#94A3B8] hover:text-white shrink-0 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Messages Scroll Viewport */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3.5 text-xs">
            {messages.map(msg => {
              const showEmergencyActions = msg.sender === 'assistant' && msg.isEmergency;
              const showMapAction =
                msg.sender === 'assistant' &&
                (msg.emergencyType === 'shelter' || msg.emergencyType === 'flood' || msg.emergencyType === 'cyclone' || msg.emergencyType === 'earthquake');

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'assistant' && (
                    <div className="w-6 h-6 rounded-full bg-[#00A6A6]/20 border border-[#00A6A6] flex items-center justify-center text-[#00A6A6] shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div className={`max-w-[88%] rounded-2xl p-3.5 leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-[#1565C0] text-white rounded-br-none shadow-md'
                      : 'bg-[#0B1F3A] text-[#E2E8F0] border border-[#1E3A5F] rounded-bl-none'
                  }`}>
                    {/* Emergency Classification Highlight Banner */}
                    {msg.isEmergency && msg.urgency === 'CRITICAL' && (
                      <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-red-950/80 border border-red-500/60 text-red-200 flex items-center justify-between gap-2 text-[10px]">
                        <span className="flex items-center gap-1 font-bold">
                          <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          <span>CRITICAL ({msg.emergencyType?.toUpperCase()})</span>
                        </span>
                        <button
                          onClick={() => {
                            stopAllSpeech();
                            setIsOpen(false);
                            onOpenSOS();
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider cursor-pointer"
                        >
                          DISPATCH SOS
                        </button>
                      </div>
                    )}

                    {/* Body text with generous line-height for Indian script conjuncts & matras */}
                    <div className="whitespace-pre-line text-[11px] sm:text-xs leading-relaxed space-y-1 selection:bg-[#00A6A6] selection:text-white break-words">
                      {msg.text}
                    </div>

                    {/* Actionable Emergency Quick Controls */}
                    {(showEmergencyActions || showMapAction) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {showEmergencyActions && (
                          <>
                            <a
                              href="tel:112"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-600/20 hover:bg-red-600/35 border border-red-500/50 text-red-200 text-[10px] font-bold transition-colors"
                            >
                              <PhoneCall className="w-3 h-3" />
                              <span>Call 112</span>
                            </a>
                            <a
                              href={`tel:${msg.emergencyType === 'fire' ? '101' : '108'}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/50 text-amber-200 text-[10px] font-bold transition-colors"
                            >
                              <PhoneCall className="w-3 h-3" />
                              <span>Call {msg.emergencyType === 'fire' ? '101' : '108'}</span>
                            </a>
                            <button
                              onClick={() => handleShareLocation(msg.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#102A4C] hover:bg-[#1E3A5F] border border-[#00A6A6]/40 text-[#00E5E5] text-[10px] font-bold transition-colors cursor-pointer"
                            >
                              {sharedLocId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                              <span>{sharedLocId === msg.id ? 'Location Copied' : 'Share Location'}</span>
                            </button>
                          </>
                        )}
                        {showMapAction && (
                          <button
                            onClick={() => {
                              stopAllSpeech();
                              setIsOpen(false);
                              onOpenGIS();
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#00A6A6]/15 hover:bg-[#00A6A6]/30 border border-[#00A6A6]/50 text-[#00E5E5] text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Open Live Map</span>
                          </button>
                        )}
                      </div>
                    )}

                    {msg.sender === 'assistant' && (
                      <div className="mt-3 pt-2 border-t border-[#1E3A5F]/60 flex items-center justify-between gap-1.5 text-[10px] text-[#94A3B8]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] text-[#64748B]">{msg.timestamp}</span>
                          {msg.detectedLanguage && (
                            <span className="text-[9px] px-1.5 py-0.5 bg-[#102A4C] text-[#00E5E5] rounded border border-[#1E3A5F]">
                              {msg.detectedLanguage}
                            </span>
                          )}
                          {msg.source === 'offline-kb' && (
                            <span className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 bg-amber-950/60 text-amber-300 rounded border border-amber-500/40" title="Verified offline safety guide">
                              <WifiOff className="w-2.5 h-2.5" />
                              <span>Offline Guide</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Multilingual Text-to-Speech */}
                          <button
                            onClick={() => speakText(msg.text, msg.id, msg.targetLanguage || msg.detectedLanguage)}
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                              currentlySpeakingId === msg.id || loadingSpeechId === msg.id
                                ? 'bg-[#00A6A6] text-[#071322] font-bold'
                                : 'hover:text-[#00E5E5] hover:bg-[#102A4C]'
                            }`}
                            title={currentlySpeakingId === msg.id ? 'Stop audio' : 'Listen aloud'}
                          >
                            {loadingSpeechId === msg.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : currentlySpeakingId === msg.id ? (
                              <VolumeX className="w-3 h-3" />
                            ) : (
                              <Volume2 className="w-3 h-3" />
                            )}
                            <span>
                              {loadingSpeechId === msg.id ? 'Loading' : currentlySpeakingId === msg.id ? 'Stop' : 'Listen'}
                            </span>
                          </button>

                          {/* Copy Button */}
                          <button
                            onClick={() => handleCopy(msg.text, msg.id)}
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:text-[#00E5E5] hover:bg-[#102A4C] transition-colors cursor-pointer"
                            title="Copy text"
                          >
                            {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-6 h-6 rounded-full bg-[#1565C0] flex items-center justify-center text-white shrink-0 mt-0.5 text-[10px] font-bold">
                      U
                    </div>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-[#00E5E5] p-2.5 bg-[#0B1F3A]/80 border border-[#1E3A5F] rounded-xl max-w-fit">
                <span className="w-2 h-2 rounded-full bg-[#00A6A6] animate-ping" />
                <span>RESQAI is formulating response in {selectedLanguage === 'Auto' ? (activeDetectedLang || 'your language') : selectedLanguage}...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Emergency Prompt Chips in Active/Selected Language */}
          <div className="p-2 bg-[#0B1F3A]/90 border-t border-[#1E3A5F] flex gap-1.5 overflow-x-auto no-scrollbar">
            {currentChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(chip)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#071322] hover:bg-[#1E3A5F] border border-[#1E3A5F] text-[10px] text-[#CBD5E1] hover:text-[#00E5E5] transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
              >
                <span>{chip}</span>
              </button>
            ))}
          </div>

          {/* Chat Input Bar with Multilingual Speech-to-Text */}
          <div className="p-3 bg-[#0B1F3A] border-t border-[#1E3A5F]">
            <form
              onSubmit={e => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              {/* Mic Speech Button configured to selected language */}
              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-red-600 text-white border-red-500 animate-pulse'
                    : 'bg-[#071322] text-[#94A3B8] hover:text-white border-[#1E3A5F]'
                }`}
                title={isListening ? 'Stop listening' : `Speak in ${selectedLanguage === 'Auto' ? 'your language' : selectedLanguage}`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder={currentPlaceholder}
                className="flex-1 bg-[#071322] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#00A6A6]"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="p-2.5 bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] rounded-xl font-bold transition-colors disabled:opacity-40 cursor-pointer shadow"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
