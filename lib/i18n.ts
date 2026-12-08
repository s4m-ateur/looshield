// All UI text in English and Hindi (plain everyday Hindi, Devanagari).
// Components read these through useLang() from components/LangProvider.tsx.
import { addDays, formatDate, type Lang } from "./format.ts";
import { MY_LOCATION_ID, placeLabel, type Place } from "./weather.ts";

export type { Lang };
export const LANGS: Lang[] = ["en", "hi"];

type Level = 0 | 1 | 2 | 3;
type JobKey = "delivery" | "construction" | "farm" | "vendor";

export type Strings = {
  langName: string;
  skip: string;
  header: { badge: string; line1: string; line2a: string; line2b: string; future: string; toggleLabel: string };
  location: {
    heading: string;
    popular: string;
    searchLabel: string;
    placeholder: string;
    search: string;
    useMine: string;
    finding: string;
    searching: string;
    noResults: (q: string) => string;
    geoUnsupported: string;
    geoDenied: string;
    geoFailed: string;
    myLocation: string;
    searchFailed: string;
  };
  jobs: { heading: string; label: Record<JobKey, string>; workload: Record<"heavy" | "moderate" | "light", string> };
  replay: { kicker: string; text: string; button: string; note: (from: string, to: string) => string; banner: string; place: string; back: string };
  day: {
    heading: string;
    idle: string;
    loading: string;
    errorTitle: string;
    errorBody: string;
    tryAgain: string;
    noData: string;
    announce: (place: string, job: string, focus: string, level: string, next: string) => string;
  };
  risk: { label: Record<Level, string>; advice: Record<Level, string>; levelsAria: string };
  summary: {
    rightNow: (hour: string) => string;
    hottest: (date: string, hour: string) => string;
    feelsLike: (c: number) => string;
    safeNow: (until: string) => string;
    nextSafe: (day: string, range: string) => string;
    noSafe: string;
    atAGlance: (day: string) => string;
    peak: string;
    at: (hour: string) => string;
    safeHours: string;
    hoursUnit: string;
    between: string;
    worst: string;
    noDanger: string;
  };
  timeline: {
    next48: string;
    replayTitle: (from: string, to: string) => string;
    now: string;
    temperature: string;
    feelsLike: string;
    humidity: string;
    wetBulb: string;
    uv: string;
    wind: string;
    hint: string;
    barLabel: (day: string, hour: string, isNow: boolean, level: string, c: number) => string;
    /** Heading of the screen-reader-only text version of the timeline. */
    textSummary: string;
  };
  windows: {
    heading: string;
    sub: string;
    safeH: (h: number) => string;
    none: string;
    partial: (range: string) => string;
    aria: (day: string) => string;
  };
  plan: {
    heading: string;
    ai: string;
    rules: string;
    writing: string;
    work: string;
    water: string;
    warning: string;
    retry: string;
    share: string;
    shareHint: string;
    copy: string;
    copied: string;
    copyFailed: string;
    shareReplay: string;
    shareEmergency: string;
    readAloud: string;
    stopReading: string;
    noHindiVoice: string;
  };
  future: {
    heading: string;
    intro: string;
    valueText: (x: string) => string;
    drop: (x: string, day: string, a: number, b: number) => string;
    same: (x: string, day: string, a: number) => string;
    hint: string;
    badge: (x: string) => string;
    planNote: string;
    today: string;
    tomorrow: string;
    onDay: (d: string) => string;
  };
  why: { heading: string; body: [string, string, string, string, string]; steps: { title: string; text: string }[] };
  info: {
    heading: string;
    heuristic: [string, string, string];
    intro: [string, string, string];
    feels: (c: number, d: number, e: number) => string;
    feelsTitle: string;
    wetTitle: string;
    wet: (c: number, d: number, e: number) => string;
    heavyTitle: string;
    heavy: string;
    windowTitle: string;
    window: string;
  };
  footer: { emergency: string; call112: string; call108: string; disclaimer: [string, string, string]; data: string };
  cityName: Record<string, string>;
};

const en: Strings = {
  langName: "English",
  skip: "Skip to main content",
  header: {
    badge: "Heat safety for outdoor workers",
    line1: "Weather apps say it's 44°C.",
    line2a: "We tell you ",
    line2b: "when it's safe to work",
    future:
      "The future we need: India's heatwaves get longer and more humid every year. Delivery riders, builders, farm workers and vendors can't stay indoors, so LooShield helps them work safely.",
    toggleLabel: "Language",
  },
  location: {
    heading: "Where are you working?",
    popular: "Popular cities",
    searchLabel: "Search for a city",
    placeholder: "Search another city…",
    search: "Search",
    useMine: "Use my location",
    finding: "Finding your location…",
    searching: "Searching…",
    noResults: (q) => `No places found for “${q}”. Check the spelling and try again.`,
    geoUnsupported: "This browser can't share your location. Please search for your city instead.",
    geoDenied: "Location permission was denied. Please search for your city instead.",
    geoFailed: "Couldn't get your location. Please search for your city instead.",
    myLocation: "My location",
    searchFailed: "Search failed. Check your internet and try again.",
  },
  jobs: {
    heading: "What work do you do?",
    label: {
      delivery: "Delivery rider",
      construction: "Construction worker",
      farm: "Farmer / farm labour",
      vendor: "Street vendor / outdoor guard",
    },
    workload: { heavy: "Heavy work", moderate: "Moderate work", light: "Light work" },
  },
  replay: {
    kicker: "Real heatwave replay",
    text: "It's winter, so today may look safe. See what LooShield shows on a real 45°C day.",
    button: "Replay May 2024 heatwave",
    note: (from, to) => `Real hourly data: Delhi, ${from} – ${to}.`,
    banner: "Replaying historical data: Delhi, May 2024",
    place: "Delhi, India",
    back: "Back to live forecast",
  },
  day: {
    heading: "Your day",
    idle: "Pick a city above to see the heat risk for the next 48 hours.",
    loading: "Loading the weather data…",
    errorTitle: "Couldn't load the weather",
    errorBody: "Check your internet connection and try again.",
    tryAgain: "Try again",
    noData: "The data for this place has no usable hours. Please try again later or pick another place.",
    announce: (place, job, focus, level, next) => `Heat risk ready for ${place}, ${job}. ${focus}: ${level}. ${next}.`,
  },
  risk: {
    label: { 0: "Safe", 1: "Caution", 2: "Danger", 3: "Extreme" },
    advice: {
      0: "Normal work with regular water breaks.",
      1: "Work, but drink water often and rest in shade.",
      2: "Avoid heavy work. Take long breaks in shade.",
      3: "Stop outdoor work if you can. Heat stroke risk.",
    },
    levelsAria: "Risk levels",
  },
  summary: {
    rightNow: (h) => `Right now · ${h}`,
    hottest: (d, h) => `Hottest hour · ${d}, ${h}`,
    feelsLike: (c) => `Feels like ${c}°C`,
    safeNow: (until) => `Safe to work now, until ${until}`,
    nextSafe: (day, range) => `Next safe time to work: ${day}, ${range}`,
    noSafe: "No safe 2-hour window in this period",
    atAGlance: (day) => `${day} at a glance`,
    peak: "Peak feels-like",
    at: (h) => `at ${h}`,
    safeHours: "Safe work hours",
    hoursUnit: "h",
    between: "between 5 AM and 8 PM",
    worst: "Worst hours",
    noDanger: "No Danger or Extreme hours",
  },
  timeline: {
    next48: "Next 48 hours, hour by hour",
    replayTitle: (from, to) => `${from} – ${to}, hour by hour`,
    now: "Now",
    temperature: "Temperature",
    feelsLike: "Feels like",
    humidity: "Humidity",
    wetBulb: "Wet-bulb",
    uv: "UV index",
    wind: "Wind",
    hint: "Tap an hour for details · swipe for more",
    textSummary: "Heat risk by time of day (text version)",
    barLabel: (day, hour, isNow, level, c) => `${day} ${hour}${isNow ? " (now)" : ""}: ${level}, feels like ${c}°C`,
  },
  windows: {
    heading: "Best times to work",
    sub: "2+ hours in a row, 5 AM to 8 PM, at Safe or Caution.",
    safeH: (h) => `${h} safe h`,
    none: "No safe 2-hour block. Avoid heavy work; rest in shade often.",
    partial: (r) => `Only ${r} is in the data for this day.`,
    aria: (d) => `Safe windows, ${d}`,
  },
  plan: {
    heading: "Your safety plan",
    ai: "✨ Written by AI (Gemini)",
    rules: "📐 Standard plan (built-in rules)",
    writing: "Writing your safety plan…",
    work: "When to work",
    water: "Water, breaks and clothes",
    warning: "Warning signs",
    retry: "Try the AI plan again",
    share: "Share on WhatsApp",
    shareHint: "Send this plan to your family, team or contractor.",
    copy: "Copy text",
    copied: "Copied!",
    copyFailed: "Could not copy. Please select the text and copy it.",
    shareReplay: "⏪ Replay of a real heatwave (Delhi, May 2024), not today's forecast.",
    shareEmergency: "Emergency: call 112, ambulance 108.",
    readAloud: "Read aloud",
    stopReading: "Stop",
    noHindiVoice: "This phone has no Hindi voice installed, so the reading may sound unclear.",
  },
  future: {
    heading: "A hotter future",
    intro: "India is warming. Add degrees to see how the safe hours shrink.",
    valueText: (x) => `${x} degrees warmer`,
    drop: (x, day, a, b) => `In a +${x}°C world, safe working hours ${day} drop from ${a} to ${b}.`,
    same: (x, day, a) => `In a +${x}°C world, safe working hours ${day} stay at ${a}.`,
    hint: "Drag the slider to add 0.5–2°C of warming.",
    badge: (x) => `🌡️ +${x}°C future view, not the forecast`,
    planNote: "The safety plan below uses the real data (+0°C).",
    today: "today",
    tomorrow: "tomorrow",
    onDay: (d) => `on ${d}`,
  },
  why: {
    heading: "Why LooShield?",
    body: [
      "India's heatwaves are getting ",
      "longer, hotter and more humid",
      " every year. Delivery riders, builders, farm workers and vendors can't stay indoors, and humid heat is the most dangerous kind because sweat stops cooling the body. Weather apps show a number; LooShield turns it into ",
      "when it is safe to work",
      ".",
    ],
    steps: [
      { title: "Real forecast", text: "Hourly heat and humidity for your city from Open-Meteo." },
      { title: "Risk for your job", text: "Feels-like + wet-bulb heat, adjusted for heavy work." },
      { title: "Safe hours", text: "The best times to work, rest and drink water." },
    ],
  },
  info: {
    heading: "How we calculate risk",
    heuristic: ["This is a ", "simplified heuristic", " for guidance, not a medical or official safety standard."],
    intro: ["For every hour we look at two things and take the ", "worse", " one:"],
    feelsTitle: "Feels-like temperature",
    feels: (c, d, e) => `: Safe below ${c}°C, Caution ${c}–${d}°C, Danger ${d}–${e}°C, Extreme ${e}°C and above.`,
    wetTitle: "Wet-bulb temperature",
    wet: (c, d, e) =>
      ` (heat + humidity; when it is high, sweat stops cooling you): Safe below ${c}°C, Caution ${c}–${d}°C, Danger ${d}–${e}°C, Extreme ${e}°C and above. Calculated with the Stull (2011) formula.`,
    heavyTitle: "Heavy work",
    heavy: " (construction, farming) makes the body hotter, so any hour that isn't Safe is moved up one level.",
    windowTitle: "A safe work window",
    window: " is 2 or more hours in a row, between 5 AM and 8 PM, at Safe or Caution.",
  },
  footer: {
    emergency: "In an emergency, call:",
    call112: "112 Emergency",
    call108: "108 Ambulance",
    disclaimer: ["This is guidance, not medical advice. In an emergency call ", " (national emergency) or ", " (ambulance)."],
    data: "Weather data by",
  },
  cityName: {},
};

const hi: Strings = {
  langName: "हिंदी",
  skip: "मुख्य जानकारी पर जाएँ",
  header: {
    badge: "बाहर काम करने वालों के लिए गर्मी से सुरक्षा",
    line1: "मौसम ऐप बताते हैं 44°C है।",
    line2a: "हम बताते हैं ",
    line2b: "काम करना कब सुरक्षित है",
    future:
      "जिस भविष्य की हमें ज़रूरत है: भारत में लू हर साल लंबी और ज़्यादा उमस भरी हो रही है। डिलीवरी राइडर, मज़दूर, खेतिहर और रेहड़ी वाले घर में नहीं रह सकते, इसलिए LooShield उन्हें सुरक्षित काम करने में मदद करता है।",
    toggleLabel: "भाषा",
  },
  location: {
    heading: "आप कहाँ काम कर रहे हैं?",
    popular: "मुख्य शहर",
    searchLabel: "शहर खोजें",
    placeholder: "दूसरा शहर खोजें (अंग्रेज़ी में)…",
    search: "खोजें",
    useMine: "मेरी लोकेशन लें",
    finding: "आपकी लोकेशन ढूँढ रहे हैं…",
    searching: "खोज रहे हैं…",
    noResults: (q) => `“${q}” नाम की कोई जगह नहीं मिली। स्पेलिंग देखकर फिर कोशिश करें।`,
    geoUnsupported: "यह ब्राउज़र लोकेशन नहीं दे सकता। कृपया अपना शहर खोजें।",
    geoDenied: "लोकेशन की अनुमति नहीं मिली। कृपया अपना शहर खोजें।",
    geoFailed: "आपकी लोकेशन नहीं मिल पाई। कृपया अपना शहर खोजें।",
    myLocation: "मेरी लोकेशन",
    searchFailed: "खोज नहीं हो पाई। इंटरनेट देखकर फिर कोशिश करें।",
  },
  jobs: {
    heading: "आप कौन-सा काम करते हैं?",
    label: {
      delivery: "डिलीवरी राइडर",
      construction: "निर्माण मज़दूर",
      farm: "किसान / खेत मज़दूर",
      vendor: "रेहड़ी-पटरी वाले / गार्ड",
    },
    workload: { heavy: "भारी काम", moderate: "मध्यम काम", light: "हल्का काम" },
  },
  replay: {
    kicker: "असली लू का रीप्ले",
    text: "अभी सर्दी है, इसलिए आज सब सुरक्षित दिख सकता है। देखें 45°C वाले असली दिन LooShield क्या बताता है।",
    button: "मई 2024 की लू दोबारा देखें",
    note: (from, to) => `असली घंटेवार डेटा: दिल्ली, ${from} – ${to}।`,
    banner: "पुराना डेटा दिखाया जा रहा है: दिल्ली, मई 2024",
    place: "दिल्ली, भारत",
    back: "आज के मौसम पर लौटें",
  },
  day: {
    heading: "आपका दिन",
    idle: "अगले 48 घंटों का गर्मी का खतरा देखने के लिए ऊपर शहर चुनें।",
    loading: "मौसम का डेटा आ रहा है…",
    errorTitle: "मौसम की जानकारी नहीं मिल पाई",
    errorBody: "इंटरनेट कनेक्शन देखकर फिर कोशिश करें।",
    tryAgain: "फिर कोशिश करें",
    noData: "इस जगह के लिए काम का डेटा नहीं मिला। थोड़ी देर बाद या दूसरी जगह चुनकर कोशिश करें।",
    announce: (place, job, focus, level, next) => `${place}, ${job} के लिए गर्मी का खतरा तैयार है। ${focus}: ${level}। ${next}।`,
  },
  risk: {
    label: { 0: "सुरक्षित", 1: "सावधान", 2: "खतरा", 3: "अत्यधिक खतरा" },
    advice: {
      0: "सामान्य काम करें, बीच-बीच में पानी पीते रहें।",
      1: "काम करें, पर बार-बार पानी पिएँ और छाँव में आराम करें।",
      2: "भारी काम न करें। छाँव में लंबा आराम करें।",
      3: "हो सके तो बाहर का काम बंद करें। लू लगने का खतरा।",
    },
    levelsAria: "खतरे के स्तर",
  },
  summary: {
    rightNow: (h) => `अभी · ${h}`,
    hottest: (d, h) => `सबसे गर्म घंटा · ${d}, ${h}`,
    feelsLike: (c) => `महसूस होगा ${c}°C`,
    safeNow: (until) => `अभी काम करना सुरक्षित है, ${until} तक`,
    nextSafe: (day, range) => `अगला सुरक्षित समय: ${day}, ${range}`,
    noSafe: "इस समय में 2 घंटे का कोई सुरक्षित समय नहीं",
    atAGlance: (day) => `${day} एक नज़र में`,
    peak: "सबसे ज़्यादा महसूस गर्मी",
    at: (h) => h,
    safeHours: "काम के सुरक्षित घंटे",
    hoursUnit: "घंटे",
    between: "सुबह 5 से शाम 8 बजे के बीच",
    worst: "सबसे खराब घंटे",
    noDanger: "कोई खतरे वाला घंटा नहीं",
  },
  timeline: {
    next48: "अगले 48 घंटे, हर घंटे का हाल",
    replayTitle: (from, to) => `${from} – ${to}, हर घंटे का हाल`,
    now: "अभी",
    temperature: "तापमान",
    feelsLike: "महसूस",
    humidity: "नमी",
    wetBulb: "वेट-बल्ब",
    uv: "UV इंडेक्स",
    wind: "हवा",
    hint: "जानकारी के लिए किसी घंटे पर टैप करें · आगे देखने के लिए स्वाइप करें",
    textSummary: "दिन के समय के हिसाब से गर्मी का खतरा (लिखित रूप)",
    barLabel: (day, hour, isNow, level, c) => `${day} ${hour}${isNow ? " (अभी)" : ""}: ${level}, महसूस ${c}°C`,
  },
  windows: {
    heading: "काम का सबसे अच्छा समय",
    sub: "सुबह 5 से शाम 8 बजे के बीच, लगातार 2+ घंटे, सुरक्षित या सावधान स्तर।",
    safeH: (h) => `${h} सुरक्षित घंटे`,
    none: "2 घंटे का कोई सुरक्षित समय नहीं। भारी काम न करें; बार-बार छाँव में आराम करें।",
    partial: (r) => `इस दिन का सिर्फ़ ${r} का डेटा है।`,
    aria: (d) => `सुरक्षित समय, ${d}`,
  },
  plan: {
    heading: "आपका सुरक्षा प्लान",
    ai: "✨ AI (Gemini) ने लिखा",
    rules: "📐 सामान्य प्लान (तय नियमों से)",
    writing: "आपका सुरक्षा प्लान बन रहा है…",
    work: "काम कब करें",
    water: "पानी, आराम और कपड़े",
    warning: "खतरे के लक्षण",
    retry: "AI प्लान फिर से लाएँ",
    share: "WhatsApp पर भेजें",
    shareHint: "यह प्लान अपने परिवार, साथियों या ठेकेदार को भेजें।",
    copy: "टेक्स्ट कॉपी करें",
    copied: "कॉपी हो गया!",
    copyFailed: "कॉपी नहीं हुआ। टेक्स्ट चुनकर कॉपी करें।",
    shareReplay: "⏪ यह मई 2024 की असली लू (दिल्ली) का रीप्ले है, आज का मौसम नहीं।",
    shareEmergency: "आपात स्थिति में 112, एम्बुलेंस 108 पर कॉल करें।",
    readAloud: "सुनें",
    stopReading: "रोकें",
    noHindiVoice: "इस फ़ोन में हिंदी आवाज़ नहीं है, इसलिए पढ़ना साफ़ न सुनाई दे।",
  },
  future: {
    heading: "आने वाला गर्म भविष्य",
    intro: "भारत गर्म हो रहा है। डिग्री बढ़ाकर देखें कि सुरक्षित घंटे कितने घटते हैं।",
    valueText: (x) => `${x} डिग्री ज़्यादा गर्म`,
    drop: (x, day, a, b) => `+${x}°C ज़्यादा गर्म दुनिया में, ${day} काम के सुरक्षित घंटे ${a} से घटकर ${b} रह जाते हैं।`,
    same: (x, day, a) => `+${x}°C ज़्यादा गर्म दुनिया में भी, ${day} काम के सुरक्षित घंटे ${a} ही रहते हैं।`,
    hint: "0.5–2°C गर्मी जोड़ने के लिए स्लाइडर खिसकाएँ।",
    badge: (x) => `🌡️ +${x}°C भविष्य का अनुमान, आज का मौसम नहीं`,
    planNote: "नीचे का सुरक्षा प्लान असली डेटा (+0°C) पर बना है।",
    today: "आज",
    tomorrow: "कल",
    onDay: (d) => `${d} को`,
  },
  why: {
    heading: "LooShield क्यों?",
    body: [
      "भारत में लू हर साल ",
      "लंबी, ज़्यादा गर्म और ज़्यादा उमस वाली",
      " होती जा रही है। डिलीवरी राइडर, मज़दूर, किसान और रेहड़ी वाले घर में नहीं रुक सकते। उमस वाली गर्मी सबसे खतरनाक है, क्योंकि तब पसीने से शरीर ठंडा नहीं होता। मौसम ऐप सिर्फ़ तापमान बताते हैं; LooShield बताता है ",
      "काम करना कब सुरक्षित है",
      "।",
    ],
    steps: [
      { title: "असली मौसम", text: "Open-Meteo से आपके शहर की हर घंटे की गर्मी और नमी।" },
      { title: "आपके काम का खतरा", text: "महसूस होने वाली गर्मी + वेट-बल्ब, भारी काम के हिसाब से।" },
      { title: "सुरक्षित घंटे", text: "काम, आराम और पानी पीने का सबसे अच्छा समय।" },
    ],
  },
  info: {
    heading: "हम खतरा कैसे निकालते हैं",
    heuristic: ["यह सलाह के लिए एक ", "आसान अनुमान (simplified heuristic)", " है, कोई डॉक्टरी या सरकारी मानक नहीं।"],
    intro: ["हर घंटे के लिए हम दो चीज़ें देखते हैं और जो ", "ज़्यादा खराब", " हो, वही लेते हैं:"],
    feelsTitle: "महसूस होने वाला तापमान",
    feels: (c, d, e) => `: ${c}°C से कम सुरक्षित, ${c}–${d}°C सावधान, ${d}–${e}°C खतरा, ${e}°C या ज़्यादा अत्यधिक खतरा।`,
    wetTitle: "वेट-बल्ब तापमान",
    wet: (c, d, e) =>
      ` (गर्मी + नमी; यह ज़्यादा हो तो पसीने से शरीर ठंडा नहीं होता): ${c}°C से कम सुरक्षित, ${c}–${d}°C सावधान, ${d}–${e}°C खतरा, ${e}°C या ज़्यादा अत्यधिक खतरा। Stull (2011) फ़ॉर्मूले से।`,
    heavyTitle: "भारी काम",
    heavy: " (निर्माण, खेती) से शरीर ज़्यादा गर्म होता है, इसलिए जो घंटा सुरक्षित नहीं है उसका खतरा एक स्तर बढ़ा दिया जाता है।",
    windowTitle: "सुरक्षित समय",
    window: " का मतलब है सुबह 5 से शाम 8 बजे के बीच लगातार 2 या ज़्यादा घंटे, सुरक्षित या सावधान स्तर पर।",
  },
  footer: {
    emergency: "आपातकाल में कॉल करें:",
    call112: "112 आपातकाल",
    call108: "108 एम्बुलेंस",
    disclaimer: ["यह सलाह है, डॉक्टरी सलाह नहीं। आपातकाल में ", " (राष्ट्रीय आपातकाल) या ", " (एम्बुलेंस) पर कॉल करें।"],
    data: "मौसम का डेटा:",
  },
  cityName: {
    "1273294": "दिल्ली",
    "1279233": "अहमदाबाद",
    "1262180": "नागपुर",
    "1264733": "लखनऊ",
    "1264527": "चेन्नई",
    "1269843": "हैदराबाद",
  },
};

export const STRINGS: Record<Lang, Strings> = { en, hi };

/**
 * The day in the future-slider sentence: "today" / "आज", "tomorrow" / "कल", else "on Sun, 26 May" / "रवि, 26 मई को".
 * `today` is the city's local date (omit it in replay mode, where only real dates are used).
 */
export function futureDayPhrase(date: string, today: string | undefined, lang: Lang): string {
  const f = STRINGS[lang].future;
  if (today && date === today) return f.today;
  if (today && date === addDays(today, 1)) return f.tomorrow;
  return f.onDay(formatDate(date, false, lang));
}

/** Display name for a place in the current language ("My location", a translated city, or "City, State, Country"). */
export function placeName(p: Place, t: Strings): string {
  if (p.id === MY_LOCATION_ID) return t.location.myLocation;
  return t.cityName[p.id] ?? placeLabel(p);
}
