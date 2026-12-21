// serverChatbot.ts - ResqAi Multilingual Disaster-Response Chatbot Service
// Supports 7 Core Languages: English, Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu

export interface LanguageDef {
  code: string;
  name: string;
  native: string;
  speechLocale: string;
  script: string;
}

export const SUPPORTED_LANGUAGES: LanguageDef[] = [
  { code: 'en', name: 'English', native: 'English', speechLocale: 'en-IN', script: 'Latin' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', speechLocale: 'hi-IN', script: 'Devanagari' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', speechLocale: 'mr-IN', script: 'Devanagari' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', speechLocale: 'gu-IN', script: 'Gujarati' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', speechLocale: 'bn-IN', script: 'Bengali' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', speechLocale: 'ta-IN', script: 'Tamil' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', speechLocale: 'te-IN', script: 'Telugu' },
];

export interface LanguageDetectionResult {
  detectedLanguage: string;
  confidence: number;
  isRomanized: boolean;
  script: string;
}

export interface EmergencyClassificationResult {
  isEmergency: boolean;
  emergencyType: 'flood' | 'fire' | 'earthquake' | 'cyclone' | 'medical' | 'shelter' | 'general';
  urgency: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'INFO';
  primaryHotline: string;
}

// 1. Language Detection Engine
// Distinguishes native scripts, Romanized text, and mixed-language inputs
export function detectLanguage(text: string): LanguageDetectionResult {
  if (!text || !text.trim()) {
    return { detectedLanguage: 'English', confidence: 0.5, isRomanized: false, script: 'Latin' };
  }

  const str = text.trim();

  // Gujarati Script range: U+0A80 to U+0AFF
  if (/[\u0A80-\u0AFF]/.test(str)) {
    return { detectedLanguage: 'Gujarati', confidence: 0.99, isRomanized: false, script: 'Gujarati' };
  }

  // Bengali Script range: U+0980 to U+09FF
  if (/[\u0980-\u09FF]/.test(str)) {
    return { detectedLanguage: 'Bengali', confidence: 0.99, isRomanized: false, script: 'Bengali' };
  }

  // Tamil Script range: U+0B80 to U+0BFF
  if (/[\u0B80-\u0BFF]/.test(str)) {
    return { detectedLanguage: 'Tamil', confidence: 0.99, isRomanized: false, script: 'Tamil' };
  }

  // Telugu Script range: U+0C00 to U+0C7F
  if (/[\u0C00-\u0C7F]/.test(str)) {
    return { detectedLanguage: 'Telugu', confidence: 0.99, isRomanized: false, script: 'Telugu' };
  }

  // Devanagari Script range: U+0900 to U+097F (Used for Hindi & Marathi)
  if (/[\u0900-\u097F]/.test(str)) {
    // Discriminate Marathi vs Hindi by grammatical particles and vocabulary
    const marathiMarkers = [
      'आहे', 'नाही', 'काय', 'कुठे', 'कसे', 'करा', 'होते', 'पाणी', 'मदत', 'आपत्कालीन',
      'घरात', 'आला', 'गेला', 'द्या', 'सांगा', 'नका', 'पाहिजे', 'झाले', 'वाचवा', 'पूर',
      'भागात', 'काढा', 'ठेवा', 'चालू', 'जाऊ'
    ];
    const hindiMarkers = [
      'है', 'नहीं', 'क्या', 'कहाँ', 'कैसे', 'करें', 'होगा', 'पानी', 'मदद', 'बचाव',
      'आपातकालीन', 'घर', 'आया', 'गया', 'दीजिए', 'बताइए', 'चाहिए', 'हुआ', 'बचाओ', 'बाढ़',
      'इलाके', 'रखें', 'चलाएं', 'जाएं'
    ];

    let mrScore = 0;
    let hiScore = 0;
    for (const marker of marathiMarkers) {
      if (str.includes(marker)) mrScore += 2;
    }
    for (const marker of hindiMarkers) {
      if (str.includes(marker)) hiScore += 2;
    }

    if (mrScore > hiScore) {
      return { detectedLanguage: 'Marathi', confidence: 0.95, isRomanized: false, script: 'Devanagari' };
    }
    return { detectedLanguage: 'Hindi', confidence: 0.92, isRomanized: false, script: 'Devanagari' };
  }

  // Romanized / Transliterated and Code-Mixed Detection
  const lower = str.toLowerCase();

  // Romanized Marathi patterns
  const mrPatterns = [
    /\b(kay\s+karu|kay\s+karaycha|pur\s+ala|pani\s+bharlay|kuthe\s+jau|madat\s+havi|madat\s+kara|gharat\s+pani|vachva|sanga|kashi\s+madat|kiti\s+pani|thambva)\b/i,
    /\b(ahe|nahit|ahet|gela|ali|kela|karava|pahije|nivara)\b/i
  ];
  if (mrPatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Marathi', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Romanized Gujarati patterns
  const guPatterns = [
    /\b(su\s+karvu|kem\s+karvu|pur\s+aavyu|madad\s+joiye|kya\s+javu|kem\s+bachu|aag\s+lagi\s+che|pani\s+aavi\s+gayu|bachavo|mane\s+madad|rahat\s+chhavani)\b/i,
    /\b(che|nathi|karvo|aavya|thayu|jovu)\b/i
  ];
  if (guPatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Gujarati', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Romanized Bengali patterns
  const bnPatterns = [
    /\b(ki\s+korbo|bonya\s+hoyeche|jol\s+dhuke\s+geche|sahajjo\s+chai|kothay\s+jabo|agun\s+legeche|banchao|ki\s+bhabe|ashroy\s+kothay|pani\s+barche)\b/i,
    /\b(hobe|ache|nei|jachhi|korun|bhalo)\b/i
  ];
  if (bnPatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Bengali', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Romanized Tamil patterns
  const taPatterns = [
    /\b(enna\s+panrathu|enna\s+seivathu|vellam\s+vanthuruchu|thee\s+pidichuruchu|udhavi\s+vendum|enga\s+porathu|kaapathunga|thanni\s+vanthuruchu|enna\s+pannanum)\b/i,
    /\b(vanthirukku|irukku|illai|seiya|mudiyum|mukham)\b/i
  ];
  if (taPatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Tamil', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Romanized Telugu patterns
  const tePatterns = [
    /\b(emi\s+cheyali|ela\s+cheyali|varadalu\s+vachayi|agni\s+pramadam|sahayam\s+kavali|ekkada\s+vellali|kapadandi|neellu\s+vachayi|ela\s+kapadukovali)\b/i,
    /\b(undi|ledu|chesaru|cheyandi|punaravasa)\b/i
  ];
  if (tePatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Telugu', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Romanized Hindi patterns
  const hiPatterns = [
    /\b(kya\s+karu|kya\s+kare|baad\s+aa\s+gayi|pani\s+bhar\s+gaya|bachao|aag\s+lagi|madad\s+chahiye|bhookamp|kahan\s+jau|kaise\s+bache|madad\s+karo|rahat\s+shivir)\b/i,
    /\b(hai|hain|nahi|raha|rahe|karo|batao|chahiye|hoga|hua|wala)\b/i
  ];
  if (hiPatterns.some(p => p.test(lower))) {
    return { detectedLanguage: 'Hindi', confidence: 0.88, isRomanized: true, script: 'Latin' };
  }

  // Default to English
  return { detectedLanguage: 'English', confidence: 0.85, isRomanized: false, script: 'Latin' };
}

// 2. Emergency Intent & Safety Classification (Decoupled from Language)
export function classifyEmergency(query: string): EmergencyClassificationResult {
  const q = query.toLowerCase();

  // Trapped in floodwaters, severe rising water, drowning risk
  if (
    q.includes('trapped') || q.includes('drown') || q.includes('rising water') || 
    q.includes('roof') || q.includes('water inside') || q.includes('अडकलो') || 
    q.includes('फँस') || q.includes('ফাঁস') || q.includes('చిక్కుకు') || 
    q.includes('மாட்டிகிட்ட') || q.includes('ફસાયા') || q.includes('bachao') || 
    q.includes('vachva') || q.includes('kapadandi') || q.includes('kaapathunga')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'flood',
      urgency: 'CRITICAL',
      primaryHotline: '112 / 1916 / 108'
    };
  }

  // Fire / Burns / Smoke Inhalation
  if (
    q.includes('fire') || q.includes('smoke') || q.includes('flame') || 
    q.includes('burn') || q.includes('आग') || q.includes('धूर') || 
    q.includes('धुआं') || q.includes('भाज') || q.includes('દાઝ') || 
    q.includes('আগুন') || q.includes('தீ') || q.includes('మంట') || 
    q.includes('అగ్ని') || q.includes('thee') || q.includes('aag')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'fire',
      urgency: 'CRITICAL',
      primaryHotline: '101 / 112'
    };
  }

  // Medical Emergencies: Bleeding, CPR, Heart Attack, Fracture, Unconscious
  if (
    q.includes('bleed') || q.includes('blood') || q.includes('cpr') || 
    q.includes('heart') || q.includes('unconscious') || q.includes('stroke') || 
    q.includes('fracture') || q.includes('wound') || q.includes('snake') || 
    q.includes('रक्त') || q.includes('जखम') || q.includes('चोट') || 
    q.includes('বেহুঁশ') || q.includes('రక్తం') || q.includes('மயக்கம்') || 
    q.includes('ரத்தம்') || q.includes('પ્રાથમિક સારવાર') || q.includes('snakebite')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'medical',
      urgency: 'CRITICAL',
      primaryHotline: '108 / 112'
    };
  }

  // Earthquake / Building Shaking / Structural Tremors
  if (
    q.includes('earthquake') || q.includes('quake') || q.includes('tremor') || 
    q.includes('shake') || q.includes('shaking') || q.includes('collapse') || q.includes('भूकंप') || 
    q.includes('ভূমিকম্প') || q.includes('భూకంపం') || q.includes('நிலநடுக்கம்') || 
    q.includes('ધ્રુજારી') || q.includes('bhookamp')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'earthquake',
      urgency: 'HIGH',
      primaryHotline: '112'
    };
  }

  // Cyclone / Storm / Gale / Rain
  if (
    q.includes('cyclone') || q.includes('storm') || q.includes('wind') || 
    q.includes('hurricane') || q.includes('चक्रीवादळ') || q.includes('तूफान') || 
    q.includes('વાવાઝોડું') || q.includes('ঘূর্ণিঝড়') || q.includes('புயல்') || 
    q.includes('తుఫాను') || q.includes('gale')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'cyclone',
      urgency: 'HIGH',
      primaryHotline: '112 / 1077'
    };
  }

  // Shelter / Evacuation camp inquiry
  if (
    q.includes('shelter') || q.includes('camp') || q.includes('evacuat') || 
    q.includes('निवारा') || q.includes('शिविर') || q.includes('ছাবণী') || 
    q.includes('আশ্রয়') || q.includes('முகாம்') || q.includes('పునరావాస') || 
    q.includes('safe place')
  ) {
    return {
      isEmergency: false,
      emergencyType: 'shelter',
      urgency: 'MODERATE',
      primaryHotline: '1916 / 1077'
    };
  }

  // General Flood inquiries
  if (
    q.includes('flood') || q.includes('water') || q.includes('submerged') || 
    q.includes('पूर') || q.includes('बाढ़') || q.includes('પૂર') || 
    q.includes('বন্যা') || q.includes('வெள்ளம்') || q.includes('వరద')
  ) {
    return {
      isEmergency: true,
      emergencyType: 'flood',
      urgency: 'HIGH',
      primaryHotline: '112 / 1916 / 108'
    };
  }

  return {
    isEmergency: false,
    emergencyType: 'general',
    urgency: 'INFO',
    primaryHotline: '112'
  };
}

// 3. Multilingual Disaster Knowledge Base for All 7 Languages
// Provides verified life-saving instructions even when offline or API is down
export const MULTILINGUAL_KNOWLEDGE_BASE: Record<string, {
  flood: string;
  fire: string;
  earthquake: string;
  cyclone: string;
  medical: string;
  shelter: string;
  general: string;
  greeting: string;
}> = {
  English: {
    greeting: "Hello! I am RESQAI, your emergency disaster-safety assistant. I provide verified survival protocols, medical first aid, shelter location, and live rescue guidance. How can I assist you right now?",
    flood: `🚨 IMMEDIATE ACTION (First 60 Seconds):
• Disconnect electrical mains and domestic gas immediately if in dry safety.
• Move family and pets to the top floor or highest elevated ground immediately.

📋 STEP-BY-STEP FLOOD SURVIVAL PROTOCOL:
1. Turn Around, Don't Drown: NEVER walk, swim, or drive through moving water. Just 15 cm (6 inches) of moving water can knock down an adult; 30-60 cm floats cars and SUVs.
2. 72-Hour Evacuation Go-Bag: Keep drinking water (3 liters/person/day), dry food, torch, power bank, prescription medicines, and important identity documents in sealed waterproof ziplock bags.
3. If Trapped Indoors: Move to an upper floor or roof. Wave a bright colored cloth or flash your mobile torch in SOS sequence (3 short, 3 long, 3 short) to signal rescue boats.
4. Water & Sanitation: Floodwater is severely contaminated with raw sewage and pathogens. Boil all drinking water vigorously for at least 3 minutes.
5. Hazards to Avoid: Stay clear of sagging power cables, submerged transformer boxes, and open drains.

📞 EMERGENCY CONTACTS:
• National Emergency Helpline: 112
• Disaster Operations Control: 1916 / 1077
• Medical & Ambulance: 108 | Fire: 101
• Click the red 'HIT SOS' button to transmit your live GPS location directly to rescue boats.`,
    fire: `🚨 IMMEDIATE FIRE ESCAPE & SURVIVAL PROTOCOL:
• Evacuate Immediately: Never use elevators during a fire; always take the emergency exit stairs.
• Crawl Low Under Smoke: Toxic smoke and superheated gases rise to the ceiling. The cleanest breathable air is 30 to 60 cm (1-2 feet) above the floor.
• Cover Nose and Mouth: Place a wet cloth or garment over your face to filter carbon soot and deadly particulates.
• Check Doors: Touch door handles with the BACK of your hand before opening. If hot, DO NOT OPEN—find another exit.
• If Clothes Catch Fire: STOP moving, DROP to the floor, and ROLL back and forth to smother flames.

📞 EMERGENCY FIRE DISPATCH:
• Fire Department: 101
• National Emergency: 112 | Ambulance: 108`,
    earthquake: `🚨 EARTHQUAKE DROP-COVER-HOLD ON PROTOCOL:
• DROP: Drop onto your hands and knees immediately to prevent being knocked down.
• COVER: Take shelter under a sturdy table or desk. Cover your head and neck with your arms.
• HOLD ON: Hold onto the table leg until shaking completely stops.
• Stay Clear: Move away from glass windows, unanchored bookcases, mirrors, and ceiling fixtures.
• If Outdoors: Move to an open field away from high-rise buildings, overhead utility wires, and trees.
• Post-Shaking Evacuation: Use stairways only. Do not light matches or turn on light switches until gas leaks are ruled out.

📞 EMERGENCY HELPLINES:
• National Disaster Helpline: 112 | Medical: 108`,
    cyclone: `🚨 CYCLONE & SEVERE STORM PROTOCOL:
• Seek Shelter: Remain indoors in the strongest, central room of the building away from glass windows.
• Unplug Appliances: Disconnect sensitive electronics to protect against lightning surges.
• Battery & Power: Fully charge mobile devices, emergency lamps, and keep extra batteries handy.
• Water Supply: Store 3-5 days of potable drinking water in sanitized closed containers.
• Outdoor Hazards: Never stand beneath tall trees, tin roofs, hoardings, or electric posts.

📞 EMERGENCY HELPLINES:
• Cyclone / Disaster Control: 1077 / 1916 | Emergency: 112`,
    medical: `🚨 EMERGENCY FIRST AID & LIFE SUPPORT:
• Severe Bleeding: Apply firm, uninterrupted direct pressure on the wound with a clean sterile cloth. Elevate the injured limb above heart level.
• Burns: Place the burned area under cool running tap water for 15-20 minutes. DO NOT use ice, butter, oil, or toothpaste. Cover loosely with a clean, dry cloth.
• CPR (If Unresponsive & Not Breathing): Place hands at center of chest. Push hard and fast at a rate of 100-120 compressions per minute until paramedics arrive.
• Fractures: Immobilize the injured limb using a makeshift splint; do not attempt to straighten broken bones.

📞 MEDICAL EMERGENCY DISPATCH:
• Ambulance & Trauma Support: 108
• National Emergency Response: 112`,
    shelter: `🏕️ EMERGENCY RELIEF SHELTERS & DISASTER AID:
• Authorized shelters are set up at municipal high schools, sports complexes, and disaster community centers on elevated dry ground.
• Free food rations, potable drinking water, first-aid doctors, and dry blankets are provided.
• Carry your 72-Hour Go-Bag, photo IDs, and essential medicines.
• Open the 'Live Map' tab in the app or click 'HIT SOS' to be guided to the nearest open shelter camp.`,
    general: `🚨 RESQAI EMERGENCY SAFETY GUIDANCE:
1. Prioritize personal and family safety by moving away from immediate physical danger.
2. Follow verified civil defense warnings and do not spread unconfirmed social media rumors.
3. For immediate on-ground rescue, dial 112 (National Emergency) or 108 (Ambulance).
4. Tap 'HIT SOS' on your screen to transmit your GPS coordinates to our Emergency Operations Center.`
  },

  Hindi: {
    greeting: "नमस्ते! मैं RESQAI, आपका आपातकालीन आपदा सुरक्षा सहायक हूँ। मैं बाढ़, तूफ़ान, आग, भूकंप, प्राथमिक चिकित्सा (फर्स्ट एड) और राहत शिविरों के लिए प्रमाणित जीवन-रक्षक निर्देश प्रदान करता हूँ। मैं आपकी क्या मदद करूँ?",
    flood: `🚨 त्वरित आपातकालीन कदम (पहले 60 सेकंड):
• घर की मुख्य बिजली सप्लाई (मेन स्विच) और गैस तुरंत बंद करें।
• परिवार और मवेशियों को लेकर तुरंत ऊपरी मंज़िल या ऊँचे सुरक्षित स्थान पर जाएँ।

📋 बाढ़ सुरक्षा विस्तृत गाइड (Step-by-Step):
१. बहते पानी में कभी भी न चलें, न तैरें और न गाड़ी चलाएँ: सिर्फ 15 सेमी (6 इंच) बहता पानी किसी भी वयस्क को गिरा सकता है और 30-60 सेमी पानी में गाड़ियाँ बह जाती हैं।
२. 72 घंटे का इमरजेंसी बैग (Go-Bag): पीने का शुद्ध पानी (3 लीटर प्रति व्यक्ति/दिन), सूखा भोजन, टॉर्च, पावर बैंक, दवाइयाँ और ज़रूरी दस्तावेज़ वॉटरप्रूफ बैग में रखें।
३. यदि घर में फँस गए हों: छत या बालकनी पर जाएँ। चमकीले कपड़े या टॉर्च की रोशनी से 'SOS' संकेत (3 बार छोटा, 3 बार लंबा, 3 बार छोटा प्रकाश) देकर बचाव दल का ध्यान खींचें।
४. पानी उबालकर पिएँ: बाढ़ का पानी सीवेज और रसायनों से अत्यधिक दूषित होता है। पानी कम से कम 3 मिनट तक उबालकर ही पिएँ।
५. इनसे दूर रहें: डूबे हुए बिजली के खंभों, झूलते तारों और खुले गटरों से बिल्कुल दूर रहें।

📞 आपातकालीन हेल्पलाइन नंबर:
• राष्ट्रीय आपातकालीन नंबर: 112
• राज्य आपदा नियंत्रण कक्ष: 1077 / 1916
• एम्बुलेंस: 108 | दमकल: 101
• तुरंत बचाव नाव बुलाने के लिए स्क्रीन पर मौजूद लाल 'HIT SOS' बटन दबाएँ।`,
    fire: `🚨 आग से बचाव के लिए तत्काल जीवन-रक्षक कदम:
• तुरंत बाहर निकलें: लिफ्ट का प्रयोग कभी न करें; केवल आपातकालीन सीढ़ियों से उतरें।
• धुएँ में नीचे झुककर चलें: ज़हरीला धुआँ और गर्म गैसें ऊपर छत की ओर उठती हैं। ज़मीन से 1-2 फीट ऊपर साफ़ हवा होती है, इसलिए रेंगकर बाहर निकलें।
• मुँह-नाक ढकें: गीला कपड़ा या रुमाल चेहरे पर रखें ताकि कार्बन और ज़हरीला धुआँ फेफड़ों में न जाए।
• दरवाज़ा छूकर जाँचें: खोलने से पहले हैंडल को हाथ के पिछले हिस्से से छुएँ। यदि गर्म हो, तो दरवाज़ा न खोलें।
• कपड़ों में आग लगे तो: 'रुकें, ज़मीन पर लेटें और लुढ़कें' (Stop, Drop, and Roll)।

📞 दमकल व आपातकालीन सेवा:
• अग्निशमन विभाग (Fire): 101
• राष्ट्रीय आपातकालीन नंबर: 112 | एम्बुलेंस: 108`,
    earthquake: `🚨 भूकंप के समय जीवन रक्षक नियम (Drop-Cover-Hold On):
• झुकें (Drop): तुरंत अपने हाथों और घुटनों के बल ज़मीन पर बैठें ताकि गिर न पड़ें।
• ओट लें (Cover): किसी मज़बूत मेज़ या तख्त के नीचे छिपें। सिर और गर्दन को हाथों से ढकें।
• पकड़ें (Hold On): जब तक कंपन पूरी तरह बंद न हो, मेज़ के पाए को मज़बूती से पकड़े रहें।
• खिड़कियों, शीशों, पंखों और भारी अलमारियों से दूर रहें।
• यदि बाहर हैं: इमारतों, बिजली के खंभों और पेड़ों से दूर खुले मैदान में जाएँ।
• झटके रुकने के बाद: केवल सीढ़ियों से शांत होकर बाहर निकलें। माचिस या बिजली स्विच न चालू करें।

📞 हेल्पलाइन:
• राष्ट्रीय आपातकालीन सेवा: 112 | एम्बुलेंस: 108`,
    cyclone: `🚨 चक्रवात व भीषण तूफ़ान से बचाव:
• घर के अंदर रहें: खिड़कियों से दूर घर के सबसे मज़बूत अंदरूनी कमरे में शरण लें।
• बिजली के उपकरण: बिजली गिरने के खतरे से बचने के लिए संवेदनशील इलेक्ट्रॉनिक्स के प्लग निकाल दें।
• मोबाइल और टॉर्च: मोबाइल, पावर बैंक और इमरजेंसी लाइट को पूरा चार्ज रखें।
• पानी का भंडारण: 3 से 5 दिनों के लिए पीने का साफ़ पानी बंद बर्तनों में भर लें।
• टीन शेड, पुराने पेड़ों और होर्डिंग्स के नीचे कभी खड़े न हों।

📞 आपदा हेल्पलाइन:
• आपदा नियंत्रण कक्ष: 1077 / 1916 | आपातकाल: 112`,
    medical: `🚨 आपातकालीन प्राथमिक चिकित्सा (First Aid Guide):
• गंभीर रक्तस्राव: साफ़ कपड़े से घाव पर सीधा और लगातार मज़बूत दबाव बनाए रखें। चोटिल अंग को हृदय के स्तर से ऊपर उठाएँ।
• जलना: जले हुए हिस्से पर नल का साफ़ ठंडा पानी 15-20 मिनट तक डालें। बर्फ, टूथपेस्ट, तेल या मक्खन कभी न लगाएँ। साफ़ सूखे कपड़े से हल्के से ढकें।
• सीपीआर (साँस बंद होने पर): छाती के बीच दोनों हाथ रखकर प्रति मिनट 100-120 बार ज़ोर से और तेज़ी से दबाएँ जब तक डॉक्टर न आएँ।
• हड्डी टूटना: चोटिल हिस्से को बिना हिलाए लकड़ी या कार्डबोर्ड के सहारे बाँध दें।

📞 मेडिकल एम्बुलेंस:
• एम्बुलेंस व ट्रॉमा सेवा: 108 | आपातकाल: 112`,
    shelter: `🏕️ सुरक्षित राहत शिविर व भोजन केंद्र:
• सुरक्षित सरकारी स्कूलों, कॉलेजों और सामुदायिक भवनों में राहत शिविर बनाए गए हैं।
• शिविरों में नि:शुल्क भोजन, शुद्ध पेयजल, प्राथमिक स्वास्थ्य डॉक्टर और कंबल उपलब्ध हैं।
• अपना 72 घंटे का बैग, पहचान पत्र और नियमित दवाइयाँ साथ लेकर जाएँ।
• नज़दीकी राहत शिविर देखने के लिए 'Live Map' खोलें या 'HIT SOS' दबाएँ।`,
    general: `🚨 RESQAI आपातकालीन सुरक्षा निर्देश:
१. अपनी और अपने परिवार की जान बचाने को सर्वोच्च प्राथमिकता दें।
२. आपदा प्रबंधन विभाग द्वारा जारी आधिकारिक घोषणाओं का पालन करें और अफ़वाहों पर ध्यान न दें।
३. तत्काल मदद के लिए 112 या 108 पर संपर्क करें।
४. अपने सटीक जीपीएस पते पर रेस्क्यू टीम बुलाने के लिए स्क्रीन पर 'HIT SOS' दबाएँ।`
  },

  Marathi: {
    greeting: "नमस्कार! मी RESQAI, तुमचा आपत्कालीन आपत्ती सुरक्षा सहाय्यक आहे. पूर, आग, वादळ, भूकंप, प्रथमोपचार आणि सुरक्षित निवारा केंद्रांविषयी अधिकृत माहितीसाठी मी उपलब्ध आहे. मी तुम्हाला कशी मदत करू?",
    flood: `🚨 तातडीची कृती (पहिल्या ६० सेकंदात):
• घरातील मुख्य वीज पुरवठा (मेन स्वीच) आणि गॅस सिलेंडर तात्काळ बंद करा.
• कुटुंबीय आणि जनावरांना घेऊन त्वरित इमारतीच्या वरच्या मजल्यावर किंवा उंचावरील सुरक्षित ठिकाणी जा.

📋 पूर सुरक्षा तपशीलवार नियमावली (Step-by-Step):
१. वाहत्या पाण्यातून कधीही चालू, पोहू किंवा वाहन चालवू नका: केवळ १५ सेमी (६ इंच) वेगाचे वाहते पाणी माणसाला पाडू शकते आणि ३० ते ६० सेमी पाण्यात चारचाकी गाड्या वाहून जातात.
२. ७२ तासांचे आपत्कालीन किट (Go-Bag): पिण्याचे शुद्ध पाणी (३ लिटर प्रति व्यक्ती/दिवस), कोरडा खाऊ, टॉर्च, पॉवर बँक, आवश्यक औषधे आणि महत्त्वाची कागदपत्रे प्लास्टिक पिशवीत ठेवा.
३. अडकल्यास: घराच्या छतावर किंवा खिडकीत जा. लाल/पांढरा कापड किंवा टॉर्चने 'SOS' इशारा देऊन बचाव बोटींना संकेत द्या.
४. पाणी उकळून प्या: पुराच्या दूषित पाण्यामुळे कॉलरा, कावीळ यांसारखे रोग पसरतात; पाणी किमान ३ मिनिटे कडक उकळून प्या.
५. टाळावयाच्या गोष्टी: विजेचे खांब, तुटलेल्या तारा आणि उघड्या गटारांपासून लांब राहा.

📞 आपत्कालीन संपर्क क्रमांक:
• राष्ट्रीय आपत्कालीन क्रमांक: 112
• महाराष्ट्र आपत्ती नियंत्रण कक्ष: 1916 / 1077
• रुग्णवाहिका: 108 | अग्निशामक दल: 101
• थेट रेस्क्यू बोट बोलावण्यासाठी स्क्रीनवरील लाल 'HIT SOS' बटण दाबा.`,
    fire: `🚨 आगीपासून बचावासाठी तातडीची जीवनरक्षक कृती:
• तात्काळ बाहेर पडा: लिफ्टचा (Elevator) वापर पूर्णपणे टाळा; केवळ आपत्कालीन जिन्याचा वापर करा.
• धूर असल्यास जमिनीवर वाकून किंवा रांगत बाहेर पडा: विषारी धूर व वायू छताकडे जमा होतात, जमिनीजवळ १-२ फूट शुद्ध हवा असते.
• नाक आणि तोंडावर ओला रुमाल किंवा कापड धरा जेणेकरून काजळी फुफ्फुसात जाणार नाही.
• दरवाजाच्या कडीला हाताच्या पाठीने स्पर्श करा; गरम असल्यास दरवाजा उघडू नका.
• कपड्यांना आग लागल्यास: 'थांबा, जमिनीवर पडा आणि लोळा' (Stop, Drop, and Roll).

📞 अग्निशामक सेवा:
• अग्निशामक दल (Fire): 101
• राष्ट्रीय आपत्कालीन क्रमांक: 112 | रुग्णवाहिका: 108`,
    earthquake: `🚨 भूकंपाच्या वेळी सुरक्षा नियम (Drop-Cover-Hold On):
• खाली बसा (Drop): जमिनीवर गुडघ्यांवर बसा जेणेकरून धक्क्याने पडणार नाही.
• कव्हर घ्या (Cover): मजबूत टेबल किंवा पलंगाखाली डोके आणि मान झाकून घ्या.
• धरून ठेवा (Hold On): जोपर्यंत धक्के थांबत नाहीत तोपर्यंत टेबलचा पाय घट्ट पकडून ठेवा.
• खिडक्या, काच, आरसे आणि जड फर्निचरपासून लांब राहा.
• बाहेर असाल तर: इमारती, विजेचे खांब, झाडे आणि पुलांपासून लांब मोकळ्या मैदानात जा.
• धक्के थांबल्यानंतरच जिन्यावरून शांतपणे बाहेर पडा. आगपेटी किंवा विजेचे स्वीच लावू नका.

📞 आपत्कालीन संपर्क:
• आपत्ती निवारण: 112 | रुग्णवाहिका: 108`,
    cyclone: `🚨 चक्रीवादळ व मुसळधार पावसापासून बचाव:
• घरातच सुरक्षित राहा: खिडक्यांपासून लांब घरातील सर्वात सुरक्षित खोलीत थांबा.
• विजेचे उपकरणे: शॉर्ट सर्किट व विजेच्या झटक्यापासून बचावासाठी उपकरणे बंद करा.
• मोबाईल आणि टॉर्च: मोबाईल, पॉवर बँक आणि टॉर्च पूर्णपणे चार्ज करून ठेवा.
• पिण्याच्या पाण्याचा साठा: किमान ३-५ दिवस पुरेल एवढे पिण्याचे पाणी स्वच्छ भांड्यात झाकून ठेवा.
• पत्र्याची छपरे, जुनी झाडे आणि होर्डिंग्जच्या खाली उभे राहू नका.

📞 आपत्ती नियंत्रण कक्ष:
• जिल्हा नियंत्रण कक्ष: 1077 / 1916 | आपत्कालीन: 112`,
    medical: `🚨 तातडीचा प्रथमोपचार मार्गदर्शक (First Aid):
• गंभीर रक्तस्त्राव: स्वच्छ कापडाने किंवा बँडेजने जखमेवर थेट व जोरात दाब द्या. जखमी अवयव हृदयाच्या पातळीपेक्षा उंच ठेवा.
• भाजल्यास: नळाच्या वाहत्या थंड पाण्याखाली १५ ते २० मिनिटे धरा. बर्फ, टूथपेस्ट, तेल किंवा हळद कधीही लावू नका. स्वच्छ कोरड्या कापडाने हलके झाका.
• सीपीआर (श्वास बंद असल्यास): छातीच्या मध्यभागी दोन्ही हातांनी प्रति मिनिट १०० ते १२० वेगाने जोरात दाब द्या.
• हाड मोडल्यास: अवयव हलवू नका; लाकडी पट्टीच्या साहाय्याने स्थिर ठेवा.

📞 वैद्यकीय मदत:
• रुग्णवाहिका: 108 | राष्ट्रीय मदत: 112`,
    shelter: `🏕️ सुरक्षित शासकीय निवारा केंद्र:
• सुरक्षित शाळा, महाविद्यालये आणि समाज मंदिरांमध्ये निवारा छावण्या सुरू करण्यात आल्या आहेत.
• येथे मोफत जेवण, शुद्ध पिण्याचे पाणी, डॉक्टरांची तपासणी व औषधे उपलब्ध आहेत.
• येताना ७२ तासांचे किट, आधार कार्ड व नियमित औषधे सोबत आणा.
• सर्वात जवळचे केंद्र शोधण्यासाठी 'Live Map' पहा किंवा 'HIT SOS' दाबा.`,
    general: `🚨 RESQAI आपत्कालीन सूचना:
१. स्वतःचा आणि कुटुंबाचा जीव वाचवण्याला सर्वोच्च प्राधान्य द्या.
२. सरकारी यंत्रणांनी दिलेल्या अधिकृत सूचनांचे काटेकोर पालन करा आणि अफवा पसरवू नका.
३. मदतीसाठी तात्काळ 112 किंवा 108 वर संपर्क साधा.
४. थेट बचाव पथक बोलावण्यासाठी खालील लाल रंगाचे 'HIT SOS' बटण दाबा.`
  },

  Gujarati: {
    greeting: "નમસ્તે! હું RESQAI, તમારો આપત્તિ વ્યવસ્થાપન અને સુરક્ષા સહાયક છું. પૂર, આગ, વાવાઝોડું, ભૂકંપ, પ્રાથમિક સારવાર અને રાહત શિબિર વિશે કોઈ પણ મદદ માટે હું ઉપસ્થિત છું. હું તમને કેવી રીતે મદદ કરી શકું?",
    flood: `🚨 તાત્કાલિક જીવન-રક્ષક પગલાં (પ્રથમ 60 સેકન્ડ):
• ઘરની મુખ્ય પાવર સ્વિચ અને ગેસ સિલિન્ડર તરત જ બંધ કરો.
• પરિવાર અને પશુઓને લઈને તરત જ મકાનના ઉપરના માળે કે ઊંચાઈવાળી સુરક્ષિત જગ્યાએ પહોંચો.

📋 પૂર સુરક્ષા માર્ગદર્શિકા (Step-by-Step):
૧. વહેતા પાણીમાં ક્યારેય ચાલવું, તરવું કે વાહન ચલાવવું નહીં: માત્ર 15 સેમી (6 ઇંચ) વહેતું પાણી પુખ્ત વ્યક્તિને પાડી શકે છે અને 30-60 સેમી પાણીમાં કાર તણાઈ જાય છે.
૨. 72 કલાકની ઇમરજન્સી બેગ (Go-Bag): પીવાનું શુદ્ધ પાણી (3 લિટર પ્રતિ વ્યક્તિ/દિવસ), સૂકો નાસ્તો, ટોર્ચ, પાવર બેંક, દવાઓ અને મહત્વના દસ્તાવેજો વોટરપ્રૂફ પ્લાસ્ટિક બેગમાં રાખો.
૩. ઘરમાં ફસાઈ ગયા હો તો: છત કે અગાશી પર જાઓ. ચમકતા કપડા કે ટોર્ચ વડે 'SOS' સંકેત આપીને બચાવ ટીમને જાણ કરો.
૪. પાણી ઉકાળીને જ પીવો: પૂરનું પાણી અત્યંત દૂષિત હોય છે, પાણી ઓછામાં ઓછું 3 મિનિટ ઉકાળીને જ વાપરવું.
૫. આનાથી દૂર રહો: ડૂબેલા વીજળીના થાંભલા, તૂટેલા વાયરો અને ખુલ્લી ગટરોથી દૂર રહો.

📞 ઇમરજન્સી હેલ્પલાઇન નંબર:
• રાષ્ટ્રીય કટોકટી નંબર: 112
• ગુજરાત ડિઝાસ્ટર કંટ્રોલ રૂમ: 1077 / 1070
• એમ્બ્યુલન્સ: 108 | ફાયર બ્રિગેડ: 101
• રેસ્ક્યુ બોટ બોલાવવા માટે સ્ક્રીન પરનું લાલ 'HIT SOS' બટન દબાવો.`,
    fire: `🚨 આગ અકસ્માત વખતે જીવન રક્ષક પગલાં:
• તરત બહાર નીકળો: લિફ્ટનો ઉપયોગ ક્યારેય ન કરવો; ફક્ત કટોકટીની સીડીથી નીચે ઉતરો.
• ધુમાડામાં જમીન પર નમીને સરકો: ઝેરી ધુમાડો ઉપર તરફ જતો હોવાથી જમીન પાસે 1-2 ફૂટ શુદ્ધ હવા હોય છે.
• મોં અને નાક પર ભીનું કપડું રાખો જેથી ઝેરી ગેસ ફેફસામાં ન જાય.
• દરવાજો સ્પર્શીને તપાસો: ખોલતા પહેલા હેન્ડલને હાથના પાછળના ભાગથી અડો. ગરમ હોય તો દરવાજો ન ખોલવો.
• કપડાંમાં આગ લાગે તો: 'રોકાઓ, જમીન પર પડો અને આળોટો' (Stop, Drop, and Roll).

📞 ફાયર હેલ્પલાઇન:
• ફાયર વિભાગ: 101 | રાષ્ટ્રીય ઇમરજન્સી: 112 | એમ્બ્યુલન્સ: 108`,
    earthquake: `🚨 ભૂકંપ વખતે સુરક્ષા નિયમો (Drop-Cover-Hold On):
• નીચે બેસો (Drop): તરત જ ઘૂંટણિયે બેસો જેથી ધ્રૂજારીથી પડી ન જવાય.
• ઢાંકો (Cover): મજબૂત ટેબલ નીચે માથું અને ગરદન ઢાંકીને છુપાવો.
• પકડી રાખો (Hold On): ધ્રૂજારી બંધ ન થાય ત્યાં સુધી ટેબલના પાયાને મજબૂત પકડી રાખો.
• કાચની બારીઓ, ભારે કબાટો અને પંખાથી દૂર રહો.
• બહાર હો તો: ઇમારતો, વીજળીના થાંભલા અને ઝાડથી દૂર ખુલ્લા મેદાનમાં જાવ.
• ધ્રૂજારી બંધ થયા પછી જ સીડીથી બહાર નીકળો. દીવાસળી ન સળગાવો.

📞 હેલ્પલાઇન:
• ડિઝાસ્ટર કંટ્રોલ: 112 | એમ્બ્યુલન્સ: 108`,
    cyclone: `🚨 વાવાઝોડું અને ભારે વરસાદથી બચાવ:
• ઘરની અંદર રહો: બારીઓથી દૂર ઘરના સૌથી સુરક્ષિત અંદરના ઓરડામાં રહો.
• ઇલેક્ટ્રોનિક્સ સાધનોના પ્લગ કાઢી નાખો જેથી વીજળીના ઝટકાથી નુકસાન ન થાય.
• મોબાઈલ, ટોર્ચ અને પાવર બેંક સંપૂર્ણ ચાર્જ રાખો.
• પીવાના પાણીનો 3-5 દિવસનો સંગ્રહ બંધ વાસણોમાં રાખો.
• પતરાંવાળી છત, જૂના વૃક્ષો અને હોર્ડિંગ્સ નીચે ઊભા ન રહેવું.

📞 હેલ્પલાઇન:
• જિલ્લા ડિઝાસ્ટર સેલ: 1077 | કટોકટી: 112`,
    medical: `🚨 તાત્કાલિક પ્રાથમિક સારવાર (First Aid Guide):
• ગંભીર રક્તસ્રાવ: સ્વચ્છ કપડા વડે ઘા પર સીધું અને મજબૂત દબાણ આપો. ઇજાગ્રસ્ત અંગ હૃદયના સ્તરથી ઊંચું રાખો.
• દાઝી જવું: નળના સામાન્ય ઠંડા પાણી નીચે 15-20 મિનિટ રાખો. બરફ, ટૂથપેસ્ટ, તેલ કે હળદર ક્યારેય ન લગાવો.
• સીપીઆર: જો શ્વાસ બંધ હોય તો છાતીની મધ્યમાં પ્રતિ મિનિટ 100-120 વખત બંને હાથથી જોરથી દબાવો.
• ફ્રેક્ચર: ઇજાગ્રસ્ત અંગને હલાવશો નહીં; લાકડાની પટ્ટીથી સ્થિર રાખો.

📞 એમ્બ્યુલન્સ:
• મેડિકલ ઇમરજન્સી: 108 | રાષ્ટ્રીય સહાય: 112`,
    shelter: `🏕️ સુરક્ષિત રાહત છાવણીઓ અને ભોજન વ્યવસ્થા:
• સલામત સરકારી શાળાઓ અને કોમ્યુનિટી હોલમાં રાહત કેન્દ્રો શરૂ કરવામાં આવ્યા છે.
• અહીં મફત ભોજન, પીવાનું શુદ્ધ પાણી, ડોક્ટર અને દવાઓ ઉપલબ્ધ છે.
• 72 કલાકની બેગ, આધાર કાર્ડ અને તમારી નિયમિત દવાઓ સાથે લાવો.
• નજીકનું રાહત કેન્દ્ર જોવા 'Live Map' ટેબ ખોલો અથવા 'HIT SOS' દબાવો.`,
    general: `🚨 RESQAI સુરક્ષા સૂચના:
૧. આપની અને આપના પરિવારની સુરક્ષાને પ્રાથમિકતા આપો.
૨. વહીવટીતંત્રની સત્તાવાર માહિતીનું પાલન કરો અને અફવાઓથી દૂર રહો.
૩. તાત્કાલિક મદદ માટે 112 કે 108 પર કોલ કરો.
૪. ચોક્કસ લોકેશન પર રેસ્ક્યુ ટીમ બોલાવવા માટે 'HIT SOS' બટન દબાવો.`
  },

  Bengali: {
    greeting: "নমস্কার! আমি RESQAI, আপনার জরুরি দুর্যোগ সুরক্ষা সহকারী। বন্যা, ঝড়, আগুন, ভূমিকম্প, প্রাথমিক চিকিৎসা এবং আশ্রয়কেন্দ্র সম্পর্কে সকল জরুরি নির্দেশনায় আমি প্রস্তুত। আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
    flood: `🚨 তাৎক্ষণিক জীবন রক্ষাকারী পদক্ষেপ (প্রথম ৬০ সেকেন্ড):
• ঘরের প্রধান বিদ্যুৎ সরবরাহ (মেইন সুইচ) ও গ্যাসের সংযোগ সাথে সাথে বন্ধ করুন।
• পরিবার ও গৃহপালিত পশুপাখিকে নিয়ে দ্রুত ভবনের ওপরের তলায় বা উঁচু নিরাপদ স্থানে চলে যান।

📋 বন্যা সুরক্ষা বিস্তারিত নির্দেশিকা (Step-by-Step):
১. স্রোতের পানির মধ্য দিয়ে কখনোই হাঁটবেন না বা গাড়ি চালাবেন না: মাত্র ১৫ সেমি (৬ ইঞ্চি) দ্রুতগামী পানি যেকোনো মানুষকে ফেলে দিতে পারে এবং ৩০-৬০ সেমি পানিতে গাড়ি ভেসে যায়।
২. ৭২ ঘণ্টার জরুরি কিট (Go-Bag): বিশুদ্ধ খাবার পানি (৩ লিটার প্রতি ব্যক্তি/দিন), শুকনো খাবার, টর্চলাইট, পাওয়ার ব্যাংক, ওষুধ এবং প্রয়োজনীয় কাগজপত্র প্লাস্টিকের ওয়াটারপ্রুফ ব্যাগে রাখুন।
৩. আটকে পড়লে: ছাদ বা বারান্দায় যান। উজ্জ্বল রঙিন কাপড় বা টর্চের আলো দিয়ে 'SOS' সংকেত দেখিয়ে উদ্ধারকারীদের দৃষ্টি আকর্ষণ করুন।
৪. পানি ফুটিয়ে পান করুন: বন্যার পানিতে মারাত্মক জীবাণু থাকে; পানি অন্তত ৩ মিনিট ফুটিয়ে পান করুন।
৫. বিদ্যুতের খুঁটি, ছেঁড়া তার এবং খোলা ড্রেন থেকে সাবধানে দূরে থাকুন।

📞 জরুরি হেল্পলাইন নম্বর:
• জাতীয় জরুরি সেবা: 112
• দুর্যোগ ব্যবস্থাপনা নিয়ন্ত্রণ কক্ষ: 1077 / 1070
• অ্যাম্বুলেন্স: 108 | ফায়ার সার্ভিস: 101
• সরাসরি উদ্ধারকারী বোটের সাহায্য পেতে স্ক্রিনের লাল 'HIT SOS' বোতাম চাপুন।`,
    fire: `🚨 অগ্নিকাণ্ডে জীবন রক্ষার জরুরি নিয়মাবলী:
• অবিলম্বে বের হয়ে যান: লিফট ব্যবহার করবেন না; কেবল জরুরি সিঁড়ি ব্যবহার করুন।
• ধোঁয়ায় নিচু হয়ে হামাগুড়ি দিয়ে চলুন: বিষাক্ত ধোঁয়া ও গ্যাস ওপরে ওঠে, মেঝের কাছে ১-২ ফুট বিশুদ্ধ বাতাস থাকে।
• নাক ও মুখ ভেজা কাপড় দিয়ে ঢাকুন যাতে ক্ষতিকর কার্বন ও গ্যাস ফুসফুসে না যায়।
• দরজার হাতল হাতের উল্টো পিঠ দিয়ে স্পর্শ করুন; গরম থাকলে দরজা খুলবেন না।
• কাপড়ে আগুন লাগলে: 'থামুন, মাটিতে শুয়ে পড়ুন এবং গড়াগড়ি দিন' (Stop, Drop, and Roll)।

📞 ফায়ার সার্ভিস হেল্পলাইন:
• ফায়ার সার্ভিস: 101 | জাতীয় জরুরি নম্বর: 112 | অ্যাম্বুলেন্স: 108`,
    earthquake: `🚨 ভূমিকম্পের সময় করণীয় (Drop-Cover-Hold On):
• নিচু হন (Drop): মেঝেতে হাত ও হাঁটুর ওপর ভর দিয়ে বসুন যাতে পড়ে না যান।
• ঢাকুন (Cover): শক্ত টেবিল বা খাটের নিচে মাথা ও ঘাড় হাত দিয়ে ঢেকে আশ্রয় নিন।
• শক্ত করে ধরুন (Hold On): কাঁপুনি সম্পূর্ণ বন্ধ না হওয়া পর্যন্ত টেবিলের পায়া শক্ত করে ধরে রাখুন।
• কাঁচের জানালা, ভারী আলমারি এবং ঝুলন্ত ফ্যান থেকে দূরে থাকুন।
• বাইরে থাকলে: ভবন, বিদ্যুতের খুঁটি ও গাছপালা থেকে দূরে খোলা মাঠে চলে যান।
• কাঁপুনি থামার পরেই সিঁড়ি দিয়ে নামুন। দেশলাই বা বিদ্যুতের সুইচ জ্বালাবেন না।

📞 হেল্পলাইন:
• জরুরি সেবা: 112 | অ্যাম্বুলেন্স: 108`,
    cyclone: `🚨 ঘূর্ণিঝড় ও প্রবল বৃষ্টি থেকে সুরক্ষা:
• ঘরে নিরাপদে থাকুন: জানালার থেকে দূরে ঘরের সবচেয়ে সুরক্ষিত ভেতরের কক্ষে আশ্রয় নিন।
• বৈদ্যুতিক যন্ত্রপাতির প্লাগ খুলে রাখুন যাতে বজ্রপাতের ক্ষতি না হয়।
• মোবাইল ও টর্চলাইট পুরোপুরি চার্জ করে রাখুন।
• ৩ থেকে ৫ দিনের জন্য বিশুদ্ধ খাবার পানি পাত্রে জমিয়ে রাখুন।
• টিনের চাল, পুরোনো গাছ ও সাইনবোর্ডের নিচে দাঁড়াবেন না।

📞 দুর্যোগ হেল্পলাইন:
• জেলা দুর্যোগ নিয়ন্ত্রণ কক্ষ: 1077 | জরুরি নম্বর: 112`,
    medical: `🚨 জরুরি প্রাথমিক চিকিৎসা নির্দেশিকা (First Aid):
• রক্তপাত: পরিষ্কার কাপড় দিয়ে ক্ষতের ওপর সরাসরি শক্তভাবে চেপে ধরুন। আঘাতপ্রাপ্ত অঙ্গ হৃদপিণ্ডের ওপরের স্তরে রাখুন।
• পুড়ে যাওয়া: সাধারণ ঠান্ডা কলের পানিতে ১৫-২০ মিনিট ধরে রাখুন। বরফ, টুথপেস্ট, তেল বা ঘি লাগাবেন না। শুকনো পরিষ্কার কাপড়ে আলতোভাবে ঢাকুন।
• সিপিআর (শ্বাস বন্ধ থাকলে): বুকের মাঝখানে প্রতি মিনিটে ১০০-১২০ বার গতিতে চাপ দিন যতক্ষণ না ডাক্তার আসেন।
• হাড় ভাঙলে: অঙ্গটি নাড়াবেন না; কাঠের টুকরোর সাহায্যে শক্ত করে বেঁধে রাখুন।

📞 মেডিকেল হেল্পলাইন:
• অ্যাম্বুলেন্স সেবা: 108 | জরুরি সেবা: 112`,
    shelter: `🏕️ নিরাপদ আশ্রয়কেন্দ্র ও ত্রাণ শিবির:
• স্থানীয় সরকারি বিদ্যালয় ও কমিউনিটি সেন্টারে নিরাপদ আশ্রয়কেন্দ্র প্রস্তুত রয়েছে।
• আশ্রয়কেন্দ্রে বিনামূল্যে খাদ্য, বিশুদ্ধ পানি, চিকিৎসক ও ওষুধের সুবিধা রয়েছে।
• ৭২ ঘণ্টার ব্যাগ, আধার/পরিচয়পত্র ও জরুরি ওষুধ সঙ্গে নিয়ে আসুন।
• নিকটবর্তী আশ্রয়কেন্দ্র দেখতে 'Live Map' দেখুন অথবা 'HIT SOS' বোতাম চাপুন।`,
    general: `🚨 RESQAI জরুরি সতর্কতা:
১. নিজের ও পরিবারের জীবন রক্ষাকে সর্বোচ্চ অগ্রাধিকার দিন।
২. সরকারি প্রশাসনের সতর্কবার্তা মেনে চলুন এবং কোনো গুজবে কান দেবেন না।
৩. জরুরি সহায়তার জন্য 112 বা 108 নম্বরে যোগাযোগ করুন।
৪. সরাসরি উদ্ধারকারী দলকে অবস্থান জানাতে 'HIT SOS' বোতামে চাপ দিন।`
  },

  Tamil: {
    greeting: "வணக்கம்! நான் RESQAI, உங்கள் அவசரகால பேரிடர் பாதுகாப்பு உதவியாளர். வெள்ளம், தீ, புயல், நிலநடுக்கம், முதலுதவி மற்றும் நிவாரண முகாம்கள் குறித்த தகவல்களுக்கு நான் எப்போதும் தயாராக உள்ளேன். நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?",
    flood: `🚨 உடனடி உயிர் பாதுகாப்பு நடவடிக்கைகள் (முதல் 60 வினாடிகள்):
• வீட்டின் முதன்மை மின் இணைப்பு (Main Switch) மற்றும் எரிவாயு சிலிண்டரை உடனே அணைக்கவும்.
• குடும்பத்தினர் மற்றும் கால்நடைகளுடன் உடனடியாக மாடிக்கு அல்லது உயரமான பாதுகாப்பான இடத்திற்கு செல்லவும்.

📋 வெள்ளப் பாதுகாப்பு வழிமுறைகள் (Step-by-Step):
1. ஓடும் வெள்ள நீரில் ஒருபோதும் நடக்கவோ, நீந்தவோ அல்லது வாகனங்களை ஓட்டவோ கூடாது: வெறும் 15 செ.மீ (6 அங்குலம்) வேகமான நீர் மனிதனை தள்ளிவிடக்கூடும்; 30-60 செ.மீ நீரில் கார்கள் அடித்துச் செல்லப்படும்.
2. 72 மணி நேர அவசர கிட் (Go-Bag): பாதுகாப்பான குடிநீர் (3 லிட்டர் நபர் ஒன்றுக்கு/நாள்), உலர் உணவு, டார்ச் லைட், பவர் பேங்க், மருந்துகள் மற்றும் முக்கிய ஆவணங்களை நீர் புகா பிளாஸ்டிக் பையில் வைக்கவும்.
3. வீட்டில் மாட்டிக்கொண்டால்: கூரை அல்லது பால்கனிக்கு செல்லுங்கள். மீட்புக் குழுவின் கவனத்தை ஈர்க்க பிரகாசமான துணி அல்லது டார்ச் ஒளிரச் செய்து 'SOS' சைகை காட்டவும்.
4. நீரைக் கொதிக்க வைத்து குடிக்கவும்: வெள்ள நீரில் ஆபத்தான கழிவுநீர் கலந்திருக்கும்; நீரைக் குறைந்தது 3 நிமிடங்கள் கொதிக்க வைத்துப் பருகவும்.
5. மின் கம்பங்கள், அறுந்து விழுந்த கம்பிகள் மற்றும் திறந்த சாக்கடைகளிலிருந்து விலகி இருக்கவும்.

📞 அவசர உதவி எண்கள்:
• தேசிய அவசர எண்: 112
• தமிழ்நாடு பேரிடர் கட்டுப்பாட்டு அறை: 1077 / 1070
• ஆம்புலன்ஸ்: 108 | தீயணைப்பு படை: 101
• உடனடி மீட்புப் படகுக்கு திரையில் உள்ள சிவப்பு 'HIT SOS' பொத்தானை அழுத்தவும்.`,
    fire: `🚨 தீ விபத்து அவசரகால பாதுகாப்பு வழிமுறைகள்:
• உடனே வெளியேறுங்கள்: மின்தூக்கியை (Lift) பயன்படுத்த வேண்டாம்; அவசரகால படிக்கட்டுகளை மட்டுமே பயன்படுத்தவும்.
• புகை இருந்தால் தரையோடு தரையாக தவழுங்கள்: நச்சுப் புகை மேலே ஏறும், தரைக்கு அருகில் 1-2 அடி தூய காற்று இருக்கும்.
• மூக்கு மற்றும் வாயை ஈரமான துணியால் மூடுங்கள்; நச்சுப் புகை நுரையீரலுக்குள் செல்வதைத் தடுக்கும்.
• கதவைத் தொட்டுப் பாருங்கள்: திறப்பதற்கு முன் கைக்கு பின்பக்கத்தால் கைப்பிடியைத் தொடவும். சூடாக இருந்தால் கதவைத் திறக்காதீர்கள்.
• உடையில் தீ பிடித்தால்: 'நில்லுங்கள், தரையில் படுங்கள், உருளுங்கள்' (Stop, Drop, and Roll).

📞 தீயணைப்பு உதவி:
• தீயணைப்பு நிலையம்: 101 | தேசிய அவசர உதவி: 112 | ஆம்புலன்ஸ்: 108`,
    earthquake: `🚨 நிலநடுக்கத்தின் போது பாதுகாப்பு விதிகள் (Drop-Cover-Hold On):
• குனியுங்கள் (Drop): கீழே விழுந்துவிடாமல் இருக்க உடனடியாக முழங்காலிட்டு தரையில் உட்காருங்கள்.
• மறைந்து கொள்ளுங்கள் (Cover): உறுதியான மேஜை அடியில் தலையையும் கழுத்தையும் கைகளால் மூடி தஞ்சமடையுங்கள்.
• பிடித்துக் கொள்ளுங்கள் (Hold On): நடுக்கம் நிற்கும் வரை மேஜையின் காலை உறுதியாகப் பிடித்துக் கொள்ளுங்கள்.
• கண்ணாடி ஜன்னல்கள், கனமான பீரோக்கள் மற்றும் மின்விசிறிகளிலிருந்து விலகி இருங்கள்.
• வெளியில் இருந்தால்: கட்டிடங்கள், மின் கம்பங்கள், மரங்களிலிருந்து விலகி திறந்தவெளி மைதானத்திற்கு செல்லுங்கள்.
• நடுக்கம் நின்ற பின் மட்டுமே படிக்கட்டுகள் வழியே வெளியே வாருங்கள். தீக்குச்சியைக் கொளுத்தாதீர்கள்.

📞 உதவி எண்கள்:
• அவசர உதவி: 112 | ஆம்புலன்ஸ்: 108`,
    cyclone: `🚨 புயல் மற்றும் பலத்த மழையிலிருந்து பாதுகாப்பு:
• வீட்டிற்குள் இருங்கள்: ஜன்னல்களிலிருந்து விலகி வீட்டின் உள்பகுதியில் உள்ள பாதுகாப்பான அறையில் இருங்கள்.
• மின்னல் தாக்காமல் இருக்க மின்சாதனங்களின் இணைப்பைத் துண்டித்து வையுங்கள்.
• அலைபேசி, டார்ச் லைட் மற்றும் பவர் பேங்க் முழுமையாக சார்ஜ் செய்து வையுங்கள்.
• 3 முதல் 5 நாட்களுக்குத் தேவையான குடிநீரை மூடிய பாத்திரங்களில் சேமித்து வையுங்கள்.
• தகரக் கொட்டகைகள், பழைய மரங்கள், விளம்பரப் பலகைகளின் கீழ் நிற்க வேண்டாம்.

📞 பேரிடர் உதவி:
• மாவட்ட பேரிடர் கட்டுப்பாட்டு அறை: 1077 | அவசர எண்: 112`,
    medical: `🚨 அவசர முதலுதவி வழிகாட்டி (First Aid):
• அதிக ரத்தப்போக்கு: சுத்தமான துணியால் காயத்தின் மீது நேரடியாக அழுத்தம் கொடுங்கள். காயம்பட்ட பகுதியை இதய மட்டத்திற்கு மேல் உயர்த்துங்கள்.
• தீக்காயம்: சாதாரண குழாய் நீரில் 15-20 நிமிடங்கள் குளிர்விக்கவும். ஐஸ் கட்டி, டூத் பேஸ்ட், எண்ணெய் அல்லது மஞ்சள் வைக்க வேண்டாம்.
• சிபிஆர் (சுவாசம் நின்றால்): மார்பின் நடுப்பகுதியில் நிமிடத்திற்கு 100-120 முறை வேகமாகவும் ஆழமாகவும் அழுத்துங்கள்.
• எலும்பு முறிவு: உடைந்த பகுதியை அசைக்க வேண்டாம்; மரப்பலகை வைத்து கட்டி வையுங்கள்.

📞 மருத்துவ உதவி:
• ஆம்புலன்ஸ்: 108 | அவசர உதவி: 112`,
    shelter: `🏕️ பாதுகாப்பான நிவாரண முகாம்கள்:
• அரசுப் பள்ளிகள் மற்றும் சமூக நலக் கூடங்களில் பாதுகாப்பான நிவாரண முகாம்கள் அமைக்கப்பட்டுள்ளன.
• முகாம்களில் இலவச உணவு, குடிநீர், மருத்துவர் மற்றும் மருந்துகள் உள்ளன.
• 72 மணி நேர கிட், ஆதார் அட்டை மற்றும் உங்கள் அன்றாட மருந்துகளை உடன் கொண்டு வாருங்கள்.
• அருகிலுள்ள முகாமை அறிய 'Live Map' பாருங்கள் அல்லது 'HIT SOS' அழுத்துங்கள்.`,
    general: `🚨 RESQAI அவசர அறிவுரை:
1. உங்களுக்கும் உங்கள் குடும்பத்தினருக்கும் உயிர் பாதுகாப்பிற்கு முதலிடம் கொடுங்கள்.
2. அதிகாரப்பூர்வ அரசு எச்சரிக்கைகளைப் பின்பற்றுங்கள்; வதந்திகளைப் பரப்பாதீர்கள்.
3. உடனடி உதவிக்கு 112 அல்லது 108 ஐ அழைக்கவும்.
4. உங்கள் இருப்பிடத்திற்கு மீட்புக் குழுவை வரவழைக்க 'HIT SOS' பொத்தானை அழுத்தவும்.`
  },

  Telugu: {
    greeting: "నమస్కారం! నేను RESQAI, మీ అత్యవసర విపత్తు రక్షణ సహాయకుడిని. వరదలు, అగ్నిప్రమాదాలు, తుఫానులు, భూకంపాలు, ప్రథమ చికిత్స మరియు పునరావాస కేంద్రాల సహాయానికి నేను సిద్ధంగా ఉన్నాను. నేను మీకు ఎలా సహాయపడగలను?",
    flood: `🚨 తక్షణ ప్రాణ రక్షణ చర్యలు (మొదటి 60 సెకన్లలో):
• ఇంటి ప్రధాన విద్యుత్ స్విచ్ (Main Switch) మరియు గ్యాస్ సిలిండర్ వెంటనే ఆపివేయండి.
• కుటుంబ సభ్యులను, పెంపుడు జంతువులను తీసుకుని తక్షణమే పై అంతస్తుకు లేదా ఎత్తైన సురక్షిత ప్రాంతానికి వెళ్ళండి.

📋 వరద రక్షణ పూర్తి మార్గదర్శకాలు (Step-by-Step):
1. ప్రవహించే వరద నీటిలో ఎట్టి పరిస్థితుల్లోనూ నడవద్దు లేదా వాహనాలు నడపవద్దు: కేవలం 15 సెం.మీ (6 అంగుళాలు) వేగవంతమైన ప్రవాహం మనిషిని పడగొట్టగలదు మరియు 30-60 సెం.మీ నీటిలో కార్లు కొట్టుకుపోతాయి.
2. 72 గంటల అత్యవసర బ్యాగ్ (Go-Bag): తాగునీరు (వ్యక్తికి 3 లీటర్లు/రోజుకు), పొడి ఆహారం, టార్చ్ లైట్, పవర్ బ్యాంక్, అవసరమైన మందులు మరియు గుర్తింపు పత్రాలను వాటర్‌ప్రూఫ్ ప్లాస్టిక్ బ్యాగ్‌లో ఉంచండి.
3. ఇంట్లో చిక్కుకుపోతే: పైకప్పు లేదా బాల్కనీకి చేరుకోండి. ప్రకాశవంతమైన గుడ్డ లేదా టార్చ్ వెలుగుతో 'SOS' సంకేతాలు ఇచ్చి రెస్క్యూ బృందాలకు తెలియజేయండి.
4. నీటిని మరిగించి చల్లార్చి తాగండి: వరద నీరు మురుగుతో కలుషితమై ఉంటుంది; నీటిని కనీసం 3 నిమిషాలు మరిగించి మాత్రమే తాగాలి.
5. జాగ్రత్తలు: విద్యుత్ స్తంభాలు, తెగిపడిన తీగలు మరియు తెరిచి ఉన్న డ్రైనేజీలకు దూరంగా ఉండండి.

📞 అత్యవసర హెల్ప్‌లైన్ నంబర్లు:
• జాతీయ అత్యవసర నంబర్: 112
• విపత్తు నిర్వహణ నియంత్రణ గది: 1077 / 1070
• అంబులెన్స్: 108 | ఫైర్ స్టేషన్: 101
• తక్షణ సహాయం కోసం స్క్రీన్‌పై ఉన్న ఎరుపు 'HIT SOS' బటన్ నొక్కండి.`,
    fire: `🚨 అగ్నిప్రమాదంలో ప్రాణ రక్షణ చర్యలు:
• వెంటనే బయటకు రండి: లిఫ్ట్‌లను ఉపయోగించవద్దు; కేవలం అత్యవసర మెట్ల ద్వారా మాత్రమే కిందకు రండి.
• పొగ ఉంటే నేలపై పాకుతూ రండి: విషపూరిత పొగ పైకి చేరుతుంది, నేల నుండి 1-2 అడుగుల వద్ద స్వచ్ఛమైన గాలి ఉంటుంది.
• ముక్కు మరియు నోటికి తడి గుడ్డను అడ్డుగా ఉంచండి; పొగ ఊపిరితిత్తుల్లోకి చేరకుండా కాపాడుతుంది.
• తలుపును తాకి పరీక్షించండి: తెరవడానికి ముందు చేతి వెనుక భాగంతో హ్యాండిల్‌ను తాకండి. వేడిగా ఉంటే తలుపు తీయకండి.
• బట్టలకు మంటలు అంటుకుంటే: 'ఆగండి, నేలపై పడుకోండి, దొర్లండి' (Stop, Drop, and Roll).

📞 ఫైర్ సర్వీస్ హెల్ప్‌లైన్:
• ఫైర్ స్టేషన్: 101 | అత్యవసర నంబర్: 112 | అంబులెన్స్: 108`,
    earthquake: `🚨 భూకంప సమయంలో రక్షణ నియమాలు (Drop-Cover-Hold On):
• వంగండి (Drop): కింద పడకుండా ఉండేందుకు నేలపై చేతులు, మోకాళ్లపై కూర్చోండి.
• దాక్కోండి (Cover): బలమైన బల్ల లేదా మంచం కింద తల, మెడను చేతులతో కప్పుకుని తలదాచుకోండి.
• పట్టుకోండి (Hold On): కంపనాలు ఆగిపోయే వరకు బల్ల కాలును బలంగా పట్టుకోండి.
• కిటికీలు, అద్దాలు, భారీ బీరువాలు మరియు ఫ్యాన్లకు దూరంగా ఉండండి.
• బయట ఉంటే: భవనాలు, చెట్లు మరియు కరెంట్ స్తంభాలకు దూరంగా ఖాళీ మైదానంలో ఉండండి.
• కంపనాలు ఆగిన తర్వాత మాత్రమే మెట్ల ద్వారా బయటకు రండి. అగ్గిపుల్లలు వెలిగించవద్దు.

📞 హెల్ప్‌లైన్:
• అత్యవసర సేవలు: 112 | అంబులెన్స్: 108`,
    cyclone: `🚨 తుఫాను మరియు భారీ వర్షాల నుండి రక్షణ:
• ఇంట్లోనే సురక్షితంగా ఉండండి: కిటికీలకు దూరంగా ఇంటి లోపలి బలమైన గదిలో ఉండండి.
• పిడుగుపాటు నుండి రక్షణకు విద్యుత్ ఉపకరణాల ప్లగ్గులు తీసివేయండి.
• మొబైల్, టార్చ్ లైట్ మరియు పవర్ బ్యాంక్‌ను పూర్తిగా ఛార్జ్ చేసుకోండి.
• 3 నుండి 5 రోజులకు సరిపడా తాగునీటిని నిల్వ చేసుకోండి.
• రేకుల షెడ్లు, పాత చెట్లు మరియు హోర్డింగుల కింద నిలబడవద్దు.

📞 విపత్తు హెల్ప్‌లైన్:
• జిల్లా విపత్తు నియంత్రణ విభాగం: 1077 | అత్యవసర నంబర్: 112`,
    medical: `🚨 అత్యవసర ప్రథమ చికిత్స మార్గదర్శకాలు (First Aid):
• తీవ్ర రక్తస్రావం: శుభ్రమైన గుడ్డతో గాయంపై నేరుగా గట్టిగా అదిమి పట్టుకోండి. గాయపడిన భాగాన్ని గుండె స్థాయి కంటే ఎత్తులో ఉంచండి.
• కాలిన గాయాలు: చల్లని ప్రవహించే కుళాయి నీటి కింద 15-20 నిమిషాలు ఉంచండి. ఐస్, టూత్‌పేస్ట్, నూనె లేదా పసుపు రాయవద్దు.
• సిపిఆర్ (శ్వాస ఆగిపోతే): ఛాతీ మధ్యలో నిమిషానికి 100-120 సార్లు వేగంగా ఒత్తిడి ఇవ్వండి.
• ఎముక విరిగితే: విరిగిన భాగాన్ని కదపవద్దు; చెక్క చెక్క సహాయంతో కదలకుండా కట్టండి.

📞 అంబులెన్స్:
• వైద్య సహాయం: 108 | అత్యవసర నంబర్: 112`,
    shelter: `🏕️ సురక్షిత పునరావాస కేంద్రాలు:
• ప్రభుత్వ పాఠశాలలు, కమ్యూనిటీ హాళ్లలో సురక్షిత పునరావాస కేంద్రాలు ఏర్పాటు చేయబడ్డాయి.
• ఇక్కడ ఉచిత భోజనం, తాగునీరు, వైద్యులు మరియు మందులు అందుబాటులో ఉన్నాయి.
• 72 గంటల కిట్, ఆధార్ కార్డు మరియు మీ మందులను వెంట తీసుకురండి.
• సమీప పునరావాస కేంద్రాన్ని చూడటానికి 'Live Map' చూడండి లేదా 'HIT SOS' నొక్కండి.`,
    general: `🚨 RESQAI అత్యవసర సూచనలు:
1. మీ ప్రాణాలకు మరియు కుటుంబ సభ్యుల రక్షణకు మొదటి ప్రాధాన్యత ఇవ్వండి.
2. అధికారిక ప్రభుత్వ హెచ్చరికలను పాటించండి; వదంతులను నమ్మవద్దు.
3. తక్షణ సహాయం కోసం 112 లేదా 108 కి కాల్ చేయండి.
4. మీ లొకేషన్‌కు రెస్క్యూ టీమ్‌ను పంపడానికి 'HIT SOS' బటన్ నొక్కండి.`
  }
};

// 4. Fallback response generator for any query in the selected/detected language
export function getMultilingualEmergencyFallback(
  query: string,
  targetLang: string,
  context?: any
): string {
  // Normalize target language name
  let langKey = 'English';
  const l = targetLang.toLowerCase();
  if (l.includes('hindi') || l === 'hi') langKey = 'Hindi';
  else if (l.includes('marathi') || l === 'mr') langKey = 'Marathi';
  else if (l.includes('gujarati') || l === 'gu') langKey = 'Gujarati';
  else if (l.includes('bengali') || l === 'bn') langKey = 'Bengali';
  else if (l.includes('tamil') || l === 'ta') langKey = 'Tamil';
  else if (l.includes('telugu') || l === 'te') langKey = 'Telugu';

  const kb = MULTILINGUAL_KNOWLEDGE_BASE[langKey] || MULTILINGUAL_KNOWLEDGE_BASE['English'];
  const emergencyInfo = classifyEmergency(query);
  const q = query.toLowerCase().trim();

  // Greetings check
  if (
    q === 'hi' || q === 'hello' || q === 'hey' || q === 'namaste' || q === 'namaskar' ||
    q.includes('नमस्ते') || q.includes('नमस्कार') || q.includes('નમસ્તે') || 
    q.includes('নমস্কার') || q.includes('வணக்கம்') || q.includes('నమస్కారం')
  ) {
    return kb.greeting;
  }

  // Return specific category from knowledge base
  switch (emergencyInfo.emergencyType) {
    case 'flood':
      return kb.flood;
    case 'fire':
      return kb.fire;
    case 'earthquake':
      return kb.earthquake;
    case 'cyclone':
      return kb.cyclone;
    case 'medical':
      return kb.medical;
    case 'shelter':
      return kb.shelter;
    default:
      return kb.general;
  }
}

// 5. System prompt builder for Gemini 3.8 Flash
export function buildChatbotSystemPrompt(
  targetLanguage: string,
  context?: any,
  options?: { isAutoMode?: boolean; detectionConfidence?: number }
): string {
  const userLoc = context?.userLocation || 'Mumbai / Maharashtra Region';
  const risk = context?.currentRisk || 'MODERATE';
  const warning = context?.warning || 'Monsoon heavy rain and localized waterlogging alert in effect.';
  const isAutoLowConfidence = options?.isAutoMode && (options?.detectionConfidence ?? 1) < 0.88;

  const nearestFacilities: Array<{ name: string; type: string; distanceKm: number; availableBeds?: number; status?: string }> =
    Array.isArray(context?.nearestFacilities) ? context.nearestFacilities : [];
  const activeAlertsSummary: string[] =
    Array.isArray(context?.activeAlerts) ? context.activeAlerts : [];

  const facilitiesBlock = nearestFacilities.length > 0
    ? nearestFacilities
        .slice(0, 4)
        .map(f => `- ${f.name} (${f.type}, ${f.distanceKm} km away${f.status ? `, ${f.status}` : ''}${typeof f.availableBeds === 'number' ? `, ${f.availableBeds} beds available` : ''})`)
        .join('\n')
    : '- Use the Live Map tab to view real-time open shelters and hospitals.';

  const alertsBlock = activeAlertsSummary.length > 0
    ? activeAlertsSummary.slice(0, 3).map(a => `- ${a}`).join('\n')
    : '- No additional critical alert bulletins provided.';

  const languageRule = isAutoLowConfidence
    ? `1. AUTO-DETECT RESPONSE LANGUAGE:
   - The user did not pick a fixed language. Detect the exact language of their latest message (including slang, informal spellings, or Romanized Hinglish / Manglish / Gujlish / Banglish / Tanglish / Teluglish).
   - Reply 100% in that detected language using its proper native script (Devanagari for Hindi/Marathi, Gujarati, Bengali, Tamil, Telugu, or English).
   - Fallback language if truly ambiguous: "${targetLanguage}".`
    : `1. TARGET RESPONSE LANGUAGE:
   - You MUST generate your ENTIRE response in: "${targetLanguage}".
   - Supported 7 languages:
     1. English
     2. Hindi (हिन्दी) - Use Devanagari script
     3. Marathi (मराठी) - Use authentic Marathi in Devanagari script
     4. Gujarati (ગુજરાતી) - Use authentic Gujarati script
     5. Bengali (বাংলা) - Use authentic Bengali script
     6. Tamil (தமிழ்) - Use authentic Tamil script
     7. Telugu (తెలుగు) - Use authentic Telugu script
   - Never output English when an Indian language is requested. Use natural, grammatically correct phrasing in that native script.`;

  return `You are RESQAI, an emergency and disaster response safety assistant for citizens and emergency officers.

CRITICAL OPERATIONAL MANDATES:
${languageRule}

2. MULTILINGUAL & CODE-MIXED / ROMANIZED INPUT UNDERSTANDING:
   - The user may write in English, native scripts, or Romanized/transliterated scripts (e.g. Hinglish: "pani bhar gaya kya karu", Manglish: "pur ala tar kay karu", Tanglish: "vellam vanthuruchu enna seiyyanum", Teluglish: "varadalu vachayi emi cheyali", Gujlish: "pur aavyu su karvu", Banglish: "bonya hoyeche ki korbo").
   - Understand the intent completely regardless of script or dialect.
   - Formulate your answer naturally in the target language's authentic native script.

3. PRESERVE CONVERSATION CONTEXT & REAL SITUATIONAL DATA:
   - Maintain context across user turns (e.g. if the user previously said they are on the 2nd floor with 2 children, and now asks "Can we drink the stored water?", acknowledge their situation and give water purification advice).
   - Relevant operational context:
     * User Location: ${userLoc}
     * Area Hazard / Proximity Risk: ${risk}
     * Official Warning: ${warning}
   - Nearest Open Shelters & Hospitals (reference these directly when asked about shelter, hospital, or evacuation):
${facilitiesBlock}
   - Active Regional Alerts:
${alertsBlock}

4. STRUCTURE & EMERGENCY DISPATCH PROTOCOL:
   - Keep instructions clear, concise, and numbered step-by-step so they are easy to read during panic.
   - Highlight IMMEDIATE ACTIONS (First 60 seconds).
   - Warn against common fatal mistakes (e.g., walking through floodwater, ice on burns, elevators in fire).
   - Always include verified emergency numbers: 112 (National Emergency), 108 (Ambulance), 101 (Fire), 1077 / 1916 (Disaster Control).
   - Remind the user to tap the red 'HIT SOS' button to send GPS coordinates to rescue teams or open the 'Live Map' for shelter directions.`;
}

