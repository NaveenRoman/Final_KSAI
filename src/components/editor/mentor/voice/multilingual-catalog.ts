/**
 * Codexa AI — Screen Mentor Phase 2.4: Multilingual Voice Catalog
 * Audited language resources for English (en-US), Telugu (te-IN), and Hindi (hi-IN).
 * Provides templates for greetings, contextual application announcements,
 * TEACH guidance, and AUTO CODE proposals.
 */

import { IDEName } from "../ide-recognition/types";
import { VoiceLanguage, VoiceLanguageMeta } from "./types";

export const SUPPORTED_LANGUAGES: Record<VoiceLanguage, VoiceLanguageMeta> = {
  en: {
    code: "en",
    name: "English",
    nativeName: "English",
    bcp47: "en-US",
    sttCode: "en-US",
    defaultVoiceHint: "Puck / Guy",
  },
  te: {
    code: "te",
    name: "Telugu",
    nativeName: "తెలుగు",
    bcp47: "te-IN",
    sttCode: "te-IN",
    defaultVoiceHint: "Mohan / Shruti",
  },
  hi: {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    bcp47: "hi-IN",
    sttCode: "hi-IN",
    defaultVoiceHint: "Madhur / Swara",
  },
};

export const GREETING_TEMPLATES: Record<
  VoiceLanguage,
  { withName: string; fallback: string }
> = {
  en: {
    withName: "Hello, {name}! I'm Codexa. I'm your personal AI programming mentor. I'm ready to help you. What are we building today?",
    fallback: "Hello! I'm Codexa. I'm your personal AI programming mentor. I'm ready to help you. What are we building today?",
  },
  te: {
    withName: "నమస్కారం, {name}! నేను కొడెక్సా, మీ పర్సనల్ AI ప్రోగ్రామింగ్ మెంటార్. మీకు సహాయం చేయడానికి నేను సిద్ధంగా ఉన్నాను. ఈ రోజు మనం ఏమి నిర్మిస్తున్నాం?",
    fallback: "నమస్కారం! నేను కొడెక్సా, మీ పర్సనల్ AI ప్రోగ్రామింగ్ మెంటార్. మీకు సహాయం చేయడానికి నేను సిద్ధంగా ఉన్నాను. ఈ రోజు మనం ఏమి నిర్మిస్తున్నాం?",
  },
  hi: {
    withName: "नमस्ते, {name}! मैं कोडेक्सा हूँ, आपका पर्सनल AI प्रोग्रामिंग मेंटर। मैं आपकी मदद के लिए तैयार हूँ। आज हम क्या बना रहे हैं?",
    fallback: "नमस्ते! मैं कोडेक्सा हूँ, आपका पर्सनल AI प्रोग्रामिंग मेंटर। मैं आपकी मदद के लिए तैयार हूँ। आज हम क्या बना रहे हैं?",
  },
};

export const APP_ANNOUNCEMENTS: Record<VoiceLanguage, Partial<Record<IDEName, string>>> = {
  en: {
    "Android Studio": "I can see you're working in Android Studio. How can I help you?",
    "Microsoft Visual Studio": "I can see Visual Studio is open. How can I help you?",
    "Visual Studio Code": "I can see you're working in Visual Studio Code. What are we building today?",
    "Antigravity": "I can see Antigravity is open. What are we building today?",
    "IntelliJ IDEA": "I can see IntelliJ IDEA is open. How can I help with your project?",
    "PyCharm": "I can see you're working in PyCharm. What Python project are we building?",
    "Xcode": "I can see Xcode is open. What iOS application are we developing today?",
    "Eclipse": "I can see Eclipse is open. How can I help with your workspace?",
    "Jupyter Notebook": "I can see you're working in a Jupyter Notebook. Would you like help with your AI model?",
    "JupyterLab": "I can see JupyterLab is open. How can I assist with your data science workflow?",
    "Google Colab": "I can see you're working in Google Colab. Would you like help with your AI model?",
    "Roblox Studio": "I can see Roblox Studio is open. Would you like help developing your game?",
    "Unity": "I can see Unity is open. What game are we building today?",
    "Unreal Engine": "I can see Unreal Engine is open. What are we creating in your scene?",
    "Postman": "I can see Postman is open. Are we testing APIs today?",
    "Docker Desktop": "I can see Docker Desktop is open. What containers are we managing today?",
    "Browser Developer Tools": "I can see Browser Developer Tools is open. Are we debugging a web application?",
    "GitHub Desktop": "I can see GitHub Desktop is open. Are we managing your Git repository?",
  },
  te: {
    "Android Studio": "మీరు ఆండ్రాయిడ్ స్టూడియోలో పనిచేస్తున్నట్లు నేను చూస్తున్నాను. నేను మీకు ఎలా సహాయపడగలను?",
    "Microsoft Visual Studio": "విజువల్ స్టూడియో తెరిచి ఉందని నేను చూస్తున్నాను. నేను మీకు ఎలా సహాయపడగలను?",
    "Visual Studio Code": "మీరు విజువల్ స్టూడియో కోడ్‌లో పనిచేస్తున్నట్లు నేను చూస్తున్నాను. ఈ రోజు మనం ఏమి నిర్మిస్తున్నాం?",
    "Antigravity": "యాంటీగ్రావిటీ తెరిచి ఉందని నేను చూస్తున్నాను. ఈ రోజు మనం ఏమి నిర్మిస్తున్నాం?",
    "IntelliJ IDEA": "ఇంటెలిజె ఐడియా తెరిచి ఉందని నేను చూస్తున్నాను. మీ ప్రాజెక్ట్‌తో నేను ఎలా సహాయపడగలను?",
    "PyCharm": "మీరు పైచార్మ్‌లో పనిచేస్తున్నట్లు నేను చూస్తున్నాను. ఈ రోజు మనం ఏ పైథాన్ ప్రాజెక్ట్‌ను నిర్మిస్తున్నాం?",
    "Xcode": "ఎక్స్‌కోడ్ తెరిచి ఉందని నేను చూస్తున్నాను. ఈ రోజు మనం ఏ iOS అప్లికేషన్‌ను అభివృద్ధి చేస్తున్నాం?",
    "Eclipse": "ఎక్లిప్స్ తెరిచి ఉందని నేను చూస్తున్నాను. మీ వర్క్‌స్పేస్‌తో నేను ఎలా సహాయపడగలను?",
    "Jupyter Notebook": "మీరు జూపిటర్ నోట్‌బుక్‌లో పనిచేస్తున్నట్లు నేను చూస్తున్నాను. మీ AI మోడల్‌తో మీకు సహాయం కావాలా?",
    "JupyterLab": "జూపిటర్‌ల్యాబ్ తెరిచి ఉందని నేను చూస్తున్నాను. మీ డేటా సైన్స్ వర్క్‌ఫ్లోతో నేను ఎలా సహాయపడగలను?",
    "Google Colab": "మీరు గూగుల్ కొలాబ్‌లో పనిచేస్తున్నట్లు నేను చూస్తున్నాను. మీ AI మోడల్‌తో మీకు సహాయం కావాలా?",
    "Roblox Studio": "రోబ్లాక్స్ స్టూడియో తెరిచి ఉందని నేను చూస్తున్నాను. మీ గేమ్‌ను అభివృద్ధి చేయడంలో మీకు సహాయం కావాలా?",
    "Unity": "యూనిటీ తెరిచి ఉందని నేను చూస్తున్నాను. ఈ రోజు మనం ఏ గేమ్‌ను నిర్మిస్తున్నాం?",
    "Unreal Engine": "అన్‌రియల్ ఇంజిన్ తెరిచి ఉందని నేను చూస్తున్నాను. మీ సీన్‌లో మనం ఏమి సృష్టిస్తున్నాం?",
    "Postman": "పోస్ట్‌మ్యాన్ తెరిచి ఉందని నేను చూస్తున్నాను. ఈ రోజు మనం APIలను పరీక్షిస్తున్నామా?",
    "Docker Desktop": "డాకర్ డెస్క్‌టాప్ తెరిచి ఉందని నేను చూస్తున్నాను. ఈ రోజు మనం ఏ కంటైనర్‌లను నిర్వహిస్తున్నాం?",
    "Browser Developer Tools": "బ్రౌజర్ డెవలపర్ టూల్స్ తెరిచి ఉందని నేను చూస్తున్నాను. మనం వెబ్ అప్లికేషన్‌ను డీబగ్ చేస్తున్నామా?",
    "GitHub Desktop": "గిట్‌హబ్ డెస్క్‌టాప్ తెరిచి ఉందని నేను చూస్తున్నాను. మీ గిట్ రిపోజిటరీని నిర్వహిస్తున్నామా?",
  },
  hi: {
    "Android Studio": "मैं देख सकता हूँ कि आप एंड्रॉइड स्टूडियो में काम कर रहे हैं। मैं आपकी क्या मदद कर सकता हूँ?",
    "Microsoft Visual Studio": "मैं देख सकता हूँ कि विज़ुअल स्टूडियो खुला है। मैं आपकी क्या मदद कर सकता हूँ?",
    "Visual Studio Code": "मैं देख सकता हूँ कि आप विज़ुअल स्टूडियो कोड में काम कर रहे हैं। आज हम क्या बना रहे हैं?",
    "Antigravity": "मैं देख सकता हूँ कि एंटीग्रेविटी खुली है। आज हम क्या बना रहे हैं?",
    "IntelliJ IDEA": "मैं देख सकता हूँ कि इंटेलीज आइडिया खुला है। मैं आपके प्रोजेक्ट में क्या मदद कर सकता हूँ?",
    "PyCharm": "मैं देख सकता हूँ कि आप पाईचार्म में काम कर रहे हैं। आज हम कौन सा पायथन प्रोजेक्ट बना रहे हैं?",
    "Xcode": "मैं देख सकता हूँ कि एक्सकोड खुला है। आज हम कौन सा iOS एप्लिकेशन बना रहे हैं?",
    "Eclipse": "मैं देख सकता हूँ कि एक्लिप्स खुला है। मैं आपके वर्कस्पेस में क्या मदद कर सकता हूँ?",
    "Jupyter Notebook": "मैं देख सकता हूँ कि आप जुपिटर नोटबुक में काम कर रहे हैं। क्या आपको अपने AI मॉडल में मदद चाहिए?",
    "JupyterLab": "मैं देख सकता हूँ कि जुपिटरलैब खुला है। मैं आपके डेटा साइंस वर्कफ़्लो में कैसे मदद कर सकता हूँ?",
    "Google Colab": "मैं देख सकता हूँ कि आप गूगल कोलैब में काम कर रहे हैं। क्या आपको अपने AI मॉडल में मदद चाहिए?",
    "Roblox Studio": "मैं देख सकता हूँ कि रोबोक्स स्टूडियो खुला है। क्या आप अपना गेम विकसित करने में मदद चाहते हैं?",
    "Unity": "मैं देख सकता हूँ कि यूनिटी खुली है। आज हम कौन सा गेम बना रहे हैं?",
    "Unreal Engine": "मैं देख सकता हूँ कि अनरियल इंजन खुला है। हम आपके सीन में क्या बना रहे हैं?",
    "Postman": "मैं देख सकता हूँ कि पोस्टमैन खुला है। क्या आज हम API का परीक्षण कर रहे हैं?",
    "Docker Desktop": "मैं देख सकता हूँ कि डॉकर डेस्कटॉप खुला है। आज हम कौन से कंटेनर प्रबंधित कर रहे हैं?",
    "Browser Developer Tools": "मैं देख सकता हूँ कि ब्राउज़र डेवलपर टूल्स खुले हैं। क्या हम किसी वेब एप्लिकेशन को डीबग कर रहे हैं?",
    "GitHub Desktop": "मैं देख सकता हूँ कि गिटहब डेस्कटॉप खुला है। क्या हम आपकी गिट रिपॉजिटरी प्रबंधित कर रहे हैं?",
  },
};

export const WORKFLOW_PHRASES: Record<
  VoiceLanguage,
  {
    teachIntro: string;
    autoCodeProposal: string;
    autoCodeExplain: (targetFile: string) => string;
    micPermissionDenied: string;
    speechServiceUnavailable: string;
    pausedNotice: string;
  }
> = {
  en: {
    teachIntro: "Here is your guided step for the active screen.",
    autoCodeProposal: "I have prepared a code proposal. Please review it before applying.",
    autoCodeExplain: (targetFile: string) =>
      `I've prepared a code proposal for ${targetFile}. Please review the diff in Codexa before applying. External IDE files are never modified automatically.`,
    micPermissionDenied: "Microphone permission is required for voice interaction.",
    speechServiceUnavailable: "Voice synthesis service is currently unreachable.",
    pausedNotice: "Screen mentor is currently paused.",
  },
  te: {
    teachIntro: "మీ సక్రియ స్క్రీన్ కోసం దశలవారీ మార్గదర్శకత్వం ఇక్కడ ఉంది.",
    autoCodeProposal: "నేను కోడ్ ప్రతిపాదనను సిద్ధం చేసాను. దయచేసి వర్తించే ముందు దాన్ని సమీక్షించండి.",
    autoCodeExplain: (targetFile: string) =>
      `నేను ${targetFile} కోసం కోడ్ ప్రతిపాదనను సిద్ధం చేసాను. వర్తించే ముందు కొడెక్సాలో సమీక్షించండి. బాహ్య ఫైల్‌లు నేరుగా సవరించబడవు.`,
    micPermissionDenied: "వాయిస్ పరస్పర చర్య కోసం మైక్రోఫోన్ అనుమతి అవసరం.",
    speechServiceUnavailable: "వాయిస్ సేవ ప్రస్తుతం అందుబాటులో లేదు.",
    pausedNotice: "స్క్రీన్ మెంటర్ ప్రస్తుతం పాజ్ చేయబడింది.",
  },
  hi: {
    teachIntro: "आपकी स्क्रीन के लिए चरण-दर-चरण मार्गदर्शन यहाँ है।",
    autoCodeProposal: "मैंने एक कोड प्रस्ताव तैयार किया है। कृपया लागू करने से पहले इसकी समीक्षा करें।",
    autoCodeExplain: (targetFile: string) =>
      `मैंने ${targetFile} के लिए एक कोड प्रस्ताव तैयार किया है। कृपया लागू करने से पहले कोडेक्सा में इसकी समीक्षा करें। बाहरी फ़ाइलें स्वचालित रूप से नहीं बदली जाती हैं।`,
    micPermissionDenied: "ध्वनि संवाद के लिए माइक्रोफ़ोन अनुमति आवश्यक है।",
    speechServiceUnavailable: "आवाज़ सेवा वर्तमान में अनुपलब्ध है।",
    pausedNotice: "स्क्रीन मेंटर वर्तमान में रुका हुआ है।",
  },
};

/**
 * Generates personalized greeting for student display name, handling missing names gracefully.
 */
export function formatGreeting(language: VoiceLanguage, name?: string | null): string {
  const cleanName = (name || "").trim();
  const templates = GREETING_TEMPLATES[language] || GREETING_TEMPLATES.en;

  if (cleanName) {
    return templates.withName.replace("{name}", cleanName);
  }
  return templates.fallback;
}

/**
 * Retrieves the contextual application announcement for an acknowledged IDE.
 * Returns null if the IDE is Unknown or unrecognized.
 */
export function formatAppAnnouncement(
  language: VoiceLanguage,
  ideName: IDEName
): string | null {
  if (ideName === "Unknown IDE") return null;
  const langAnnouncements = APP_ANNOUNCEMENTS[language] || APP_ANNOUNCEMENTS.en;
  if (langAnnouncements[ideName]) {
    return langAnnouncements[ideName]!;
  }

  // Natural fallback announcement for registered environments
  if (language === "te") {
    return `${ideName} తెరిచి ఉందని నేను చూస్తున్నాను. నేను మీకు ఎలా సహాయపడగలను?`;
  }
  if (language === "hi") {
    return `मैं देख सकता हूँ कि ${ideName} खुला है। मैं आपकी क्या मदद कर सकता हूँ?`;
  }
  return `I can see ${ideName} is open. How can I help you?`;
}

/**
 * Returns language metadata by code.
 */
export function getLanguageMeta(language: VoiceLanguage): VoiceLanguageMeta {
  return SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES.en;
}
