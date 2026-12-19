import type { SupportedLanguage } from "./types";

export interface AlertPhraseSet {
  falling: string;
  low_70: string;
  low_54: string;
  outdated: string;
  test: string;
  normal: string;
  speechLang: string;
}

export const ALERT_PHRASES: Record<SupportedLanguage, AlertPhraseSet> = {
  en: {
    falling: "Your glucose is falling. Please stop your vehicle safely and check your glucose.",
    low_70:
      "Warning. Your glucose reading is below 70. Please stop your vehicle safely, check your glucose, and follow your doctor's recovery guidance.",
    low_54:
      "Urgent alert. Critically low glucose below 54. Stop your vehicle safely right now and seek medical recovery steps immediately.",
    outdated: "Your last glucose reading is outdated. Please enter a fresh measurement.",
    test: "HypoDrive AI audio safety alert test. Alerts are active in English.",
    normal: "Monitoring active. No immediate warning generated.",
    speechLang: "en-IN",
  },
  hi: {
    falling: "आपका ग्लूकोज़ कम हो रहा है। कृपया वाहन को सुरक्षित रूप से रोकें और ग्लूकोज़ जांचें।",
    low_70:
      "चेतावनी। आपका ग्लूकोज़ 70 से नीचे है। कृपया सुरक्षित रूप से रुकें, जांच करें और डॉक्टर के निर्देशों का पालन करें।",
    low_54:
      "तुरंत चेतावनी। आपका ग्लूकोज़ बहुत कम है, 54 से नीचे। कृपया तुरंत सुरक्षित रूप से वाहन रोकें।",
    outdated: "आपकी पिछली ग्लूकोज़ रीडिंग पुरानी है। कृपया नई रीडिंग दर्ज करें।",
    test: "हाइपोड्राइव एआई ऑडियो चेतावनी परीक्षण। हिन्दी में अलर्ट सक्रिय हैं।",
    normal: "निगरानी सक्रिय है। अभी कोई तत्काल चेतावनी नहीं है।",
    speechLang: "hi-IN",
  },
  te: {
    falling: "మీ గ్లూకోజ్ తగ్గుతోంది. దయచేసి మీ వాహనాన్ని సురక్షితంగా ఆపి, గ్లూకోజ్ పరీక్షించుకోండి.",
    low_70:
      "హెచ్చరిక. మీ గ్లూకోజ్ 70 కంటే తక్కువగా ఉంది. దయచేసి సురక్షితంగా ఆపి డాక్టర్ సూచనలను పాటించండి.",
    low_54:
      "అత్యవసర హెచ్చరిక. గ్లూకోజ్ 54 కంటే చాలా తక్కువగా ఉంది. వెంటనే వాహనాన్ని సురక్షితంగా ఆపండి.",
    outdated: "మీ చివరి గ్లూకోజ్ రీడింగ్ పాతది. దయచేసి కొత్త రీడింగ్ నమోదు చేయండి.",
    test: "హైపోడ్రైవ్ ఏఐ ఆడియో హెచ్చరిక పరీక్ష. తెలుగులో హెచ్చరికలు సిద్ధంగా ఉన్నాయి.",
    normal: "పర్యవేక్షణ సక్రియంగా ఉంది. ప్రస్తుతం తక్షణ హెచ్చరిక లేదు.",
    speechLang: "te-IN",
  },
  kn: {
    falling: "ನಿಮ್ಮ ಗ್ಲೂಕೋಸ್ ಕಡಿಮೆಯಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ವಾಹನವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿ ಮತ್ತು ಗ್ಲೂಕೋಸ್ ಪರೀಕ್ಷಿಸಿ.",
    low_70:
      "ಎಚ್ಚರಿಕೆ. ನಿಮ್ಮ ಗ್ಲೂಕೋಸ್ 70 ಕ್ಕಿಂತ ಕಡಿಮೆಯಿದೆ. ದಯವಿಟ್ಟು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿ ವೈದ್ಯರ ಸಲಹೆ ಪಾಲಿಸಿ.",
    low_54:
      "ತುರ್ತು ಎಚ್ಚರಿಕೆ. ಗ್ಲೂಕೋಸ್ 54 ಕ್ಕಿಂತ ತುಂಬಾ ಕಡಿಮೆಯಿದೆ. ತಕ್ಷಣ ವಾಹನವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿ.",
    outdated: "ನಿಮ್ಮ ಕೊನೆಯ ಗ್ಲೂಕೋಸ್ ಮಾಪನ ಹಳೆಯದಾಗಿದೆ. ದಯವಿಟ್ಟು ಹೊಸ ಮಾಪನವನ್ನು ನಮೂದಿಸಿ.",
    test: "ಹೈಪೋಡ್ರೈವ್ ಎಐ ಆಡಿಯೋ ಎಚ್ಚರಿಕೆ ಪರೀಕ್ಷೆ. ಕನ್ನಡದಲ್ಲಿ ಎಚ್ಚರಿಕೆಗಳು ಸಕ್ರಿಯವಾಗಿವೆ.",
    normal: "ಮೇಲ್ವಿಚಾರಣೆ ಸಕ್ರಿಯವಾಗಿದೆ. ತಕ್ಷಣದ ಯಾವುದೇ ಎಚ್ಚರಿಕೆ ಇಲ್ಲ.",
    speechLang: "kn-IN",
  },
};

export function speakSafetyAlert(
  phraseKey: keyof Omit<AlertPhraseSet, "speechLang">,
  lang: SupportedLanguage = "en"
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    const pack = ALERT_PHRASES[lang] ?? ALERT_PHRASES.en;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(pack[phraseKey]);
    utter.lang = pack.speechLang;
    utter.rate = 0.95;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function triggerOptionalVibration(pattern: number[] = [200, 120, 200]): boolean {
  if (typeof window === "undefined" || !("vibrate" in navigator)) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}
