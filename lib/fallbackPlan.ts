// Rule-based safety plan, used when there is no AI key, the AI call fails or it is too slow.
// The demo must never break because of the AI, so this always returns a complete plan.
import { formatRange, type Lang } from "./format.ts";
import { clip, MAX_SHARE_CHARS, type HourSpan, type PlanJobId, type PlanRequest, type SafetyPlan } from "./plan.ts";

const spans = (s: HourSpan[], lang: Lang) => s.map(([a, b]) => formatRange(a, b, lang)).join(lang === "hi" ? ", " : ", ");

export const EMERGENCY_LINE: Record<Lang, string> = {
  en: "Emergency: call 112 (national emergency) or 108 (ambulance). Move the person to shade, cool them with water and fan them until help comes.",
  hi: "आपातकाल में 112 (राष्ट्रीय आपातकाल) या 108 (एम्बुलेंस) पर कॉल करें। व्यक्ति को छाँव में ले जाएँ, पानी से ठंडा करें और मदद आने तक हवा करते रहें।",
};

const JOB_TIP: Record<PlanJobId, Record<Lang, string>> = {
  delivery: {
    en: "Plan more deliveries in the cooler hours. Wait in shade between orders, not in the sun.",
    hi: "ज़्यादा डिलीवरी ठंडे समय में करें। ऑर्डर के बीच धूप में नहीं, छाँव में रुकें।",
  },
  construction: {
    en: "Do heavy lifting and concrete work early in the morning. Rotate heavy tasks with your team.",
    hi: "भारी सामान उठाने और ढलाई का काम सुबह जल्दी करें। भारी काम साथियों के साथ बारी-बारी से करें।",
  },
  farm: {
    en: "Do field work at dawn and in the evening. Rest under a tree or shed in the afternoon.",
    hi: "खेत का काम सुबह जल्दी और शाम को करें। दोपहर में पेड़ या छप्पर के नीचे आराम करें।",
  },
  vendor: {
    en: "Keep your stall or post under an umbrella or shade cloth, and keep water with you.",
    hi: "अपनी दुकान या ड्यूटी की जगह पर छाता या तिरपाल लगाएँ, और पानी पास रखें।",
  },
};

const WARNING_SIGNS: Record<Lang, string[]> = {
  en: [
    "Heavy sweating, weakness, dizziness, headache or cramps: stop work, rest in shade and drink water.",
    "Vomiting or a fast heartbeat: stop work at once and cool down.",
    "Confusion, fainting, no sweating or very hot skin is heat stroke: call 108 and seek medical help now.",
  ],
  hi: [
    "बहुत पसीना, कमज़ोरी, चक्कर, सिरदर्द या ऐंठन: काम रोकें, छाँव में आराम करें और पानी पिएँ।",
    "उल्टी या दिल की तेज़ धड़कन: तुरंत काम रोकें और शरीर ठंडा करें।",
    "बेहोशी, उलझन, पसीना बंद होना या शरीर बहुत गर्म होना लू (हीट स्ट्रोक) है: 108 पर कॉल करें और तुरंत डॉक्टर की मदद लें।",
  ],
};

function water(level: number, lang: Lang): string[] {
  if (lang === "hi") {
    if (level >= 3)
      return [
        "हर 15–20 मिनट में एक गिलास पानी पिएँ, प्यास न लगे तब भी।",
        "हर घंटे कम से कम 15 मिनट छाँव में आराम करें।",
        "हल्के रंग के ढीले सूती कपड़े और सिर पर गमछा या टोपी पहनें।",
      ];
    if (level >= 2)
      return [
        "हर 20 मिनट में पानी पिएँ। नमक-चीनी का घोल या छाछ भी लें।",
        "हर घंटे 10–15 मिनट छाँव में आराम करें।",
        "हल्के रंग के ढीले कपड़े और सिर ढककर रखें।",
      ];
    return ["हर आधे घंटे में पानी पिएँ।", "थकान लगे तो छाँव में थोड़ा आराम करें।"];
  }
  if (level >= 3)
    return [
      "Drink a glass of water every 15–20 minutes, even if you are not thirsty.",
      "Rest in shade for at least 15 minutes every hour.",
      "Wear loose, light-coloured cotton and cover your head with a cloth or cap.",
    ];
  if (level >= 2)
    return [
      "Drink water every 20 minutes. ORS, nimbu pani or buttermilk also help.",
      "Rest in shade for 10–15 minutes every hour.",
      "Wear loose, light-coloured clothes and cover your head.",
    ];
  return ["Drink water every 30 minutes.", "Take a short shade break when you feel tired."];
}

/** Build a complete plan from the computed risk windows, in English or Hindi. */
export function fallbackPlan(req: PlanRequest): SafetyPlan {
  const { lang, days, jobId, city } = req;
  const day = days[0];
  const hi = lang === "hi";
  const maxLevel = day.extreme.length ? 3 : day.danger.length ? 2 : 0;
  const worst = maxLevel === 3 ? day.extreme : day.danger;

  let headline: string;
  if (maxLevel === 3) {
    headline = hi
      ? `${day.label} बहुत ज़्यादा गर्मी: ${spans(worst, lang)} बाहर काम न करें।`
      : `${day.label}: extreme heat. Do not work outside ${spans(worst, lang)}.`;
  } else if (maxLevel === 2) {
    headline = hi
      ? `${day.label} खतरनाक गर्मी ${spans(worst, lang)}। भारी काम न करें।`
      : `${day.label}: dangerous heat ${spans(worst, lang)}. Avoid heavy work then.`;
  } else {
    headline = hi
      ? `${day.label} गर्मी का खतरा कम है। पानी पीते रहें।`
      : `${day.label}: heat risk is low. Keep drinking water.`;
  }

  const workPlan: string[] = [];
  workPlan.push(
    day.safeWindows.length
      ? hi
        ? `${day.label} काम का सबसे सुरक्षित समय: ${spans(day.safeWindows, lang)}।`
        : `${day.label}, work in the safest hours: ${spans(day.safeWindows, lang)}.`
      : hi
        ? `${day.label} 2 घंटे का कोई सुरक्षित समय नहीं है। काम कम करें और बार-बार आराम करें।`
        : `${day.label} has no safe 2-hour block. Cut work to the minimum and rest often.`,
  );
  if (maxLevel >= 2) {
    workPlan.push(
      hi
        ? `${spans(worst, lang)} धूप में भारी काम बंद रखें।`
        : `Stop heavy work in the sun ${spans(worst, lang)}.`,
    );
  }
  workPlan.push(JOB_TIP[jobId][lang]);
  const next = days[1];
  if (next) {
    workPlan.push(
      next.safeWindows.length
        ? hi
          ? `${next.label}: सुरक्षित समय ${spans(next.safeWindows, lang)}।`
          : `${next.label}: safe hours ${spans(next.safeWindows, lang)}.`
        : hi
          ? `${next.label}: कोई सुरक्षित 2 घंटे का समय नहीं।`
          : `${next.label}: no safe 2-hour block.`,
    );
  }
  if (workPlan.length < 3) {
    workPlan.push(hi ? "काम शुरू करने से पहले पानी की बोतल भर लें।" : "Fill your water bottle before you start work.");
  }

  const shareText = clip(
    hi
      ? `🛡️ LooShield, ${city}: ${headline} ${workPlan[0]} हर 20 मिनट पानी पिएँ, हर घंटे छाँव में आराम करें। चक्कर, उलझन या बेहोशी हो तो तुरंत 112 / 108 पर कॉल करें।`
      : `🛡️ LooShield, ${city}: ${headline} ${workPlan[0]} Drink water every 20 minutes and rest in shade every hour. Dizzy, confused or fainting? Call 112 / 108 at once.`,
    MAX_SHARE_CHARS,
  );

  return {
    headline,
    workPlan: workPlan.slice(0, 5),
    waterAndBreaks: water(maxLevel, lang),
    warningSigns: WARNING_SIGNS[lang],
    emergency: EMERGENCY_LINE[lang],
    shareText,
  };
}
