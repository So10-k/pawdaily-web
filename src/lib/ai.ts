import { httpsCallable } from "firebase/functions";
import { addDoc, collection } from "firebase/firestore";
import { functions, db } from "./firebase";
import { toEpochSeconds } from "./utils";
import { Dog, LogEntry, LogType } from "./types";

export interface Msg { role: "system" | "user" | "assistant"; content: string }

const diagnoseFn = httpsCallable<{ messages: Msg[] }, { content: string }>(functions, "diagnose");
const insightFn = httpsCallable<{ messages: Msg[] }, { content: string }>(functions, "aiInsight");

export const runDiagnose = async (messages: Msg[]) => (await diagnoseFn({ messages })).data.content;
export const runInsight = async (messages: Msg[]) => (await insightFn({ messages })).data.content;

// ── Dog Diagnoser types (mirror the iOS strict JSON) ──
export interface DiagnoserQuestion { prompt: string; options: string[]; allowsFreeText?: boolean }
export interface DiagnoserCause { name: string; icon?: string; likelihood: number; explanation: string }
export interface DiagnoserUrgency { level: string; score: number; headline: string }
export interface DiagnoserAssessment {
  urgency: DiagnoserUrgency; summary: string; causes: DiagnoserCause[];
  homeCare: string[]; seeVetIf: string[]; vetRecommendation: string;
}
export interface DiagnoserStep {
  kind: string; leadingHypothesis?: string; progress?: number;
  question?: DiagnoserQuestion; assessment?: DiagnoserAssessment;
}

export type UrgencyTier = "routine" | "soon" | "urgent" | "emergency";
const SEV: Record<UrgencyTier, number> = { routine: 0, soon: 1, urgent: 2, emergency: 3 };
const scoreTier = (s: number): UrgencyTier => (s < 40 ? "routine" : s < 70 ? "soon" : s < 85 ? "urgent" : "emergency");

/** Safe tier: the MORE urgent of the model's stated level and what its score implies. */
export function urgencyTier(u: DiagnoserUrgency): UrgencyTier {
  const valid = ["routine", "soon", "urgent", "emergency"].includes(u.level?.toLowerCase());
  const stated = (valid ? u.level.toLowerCase() : scoreTier(u.score)) as UrgencyTier;
  const st = scoreTier(u.score);
  return SEV[stated] >= SEV[st] ? stated : st;
}
export const TIER_META: Record<UrgencyTier, { label: string; tint: string }> = {
  routine: { label: "Routine", tint: "#34c759" },
  soon: { label: "See a vet soon", tint: "#f4c44d" },
  urgent: { label: "Urgent", tint: "#ff9f0a" },
  emergency: { label: "Emergency", tint: "#ff453a" },
};

export const MAX_QUESTIONS = 6;

export const RED_FLAGS = [
  "seizure", "seizing", "collapse", "collapsed", "unconscious", "won't wake", "not breathing",
  "can't breathe", "trouble breathing", "difficulty breathing", "blue gum", "pale gum",
  "bloat", "distended", "swollen belly", "hit by car", "poison", "toxic", "chocolate",
  "xylitol", "grape", "raisin", "antifreeze", "can't stand", "won't stop bleeding",
  "continuous bleeding", "can't urinate", "straining to urinate", "heatstroke",
];
export const hasRedFlag = (text: string) => { const l = text.toLowerCase(); return RED_FLAGS.some((k) => l.includes(k)); };

export const COMMON_SYMPTOMS = [
  "Vomiting", "Diarrhea", "Not eating", "Limping", "Lethargic",
  "Coughing", "Itching / scratching", "Ear problem", "Eye issue", "Drinking a lot",
];

function ageDescription(birthdate: Date | null | undefined): string {
  if (!birthdate) return "unknown";
  const now = new Date();
  let years = now.getFullYear() - birthdate.getFullYear();
  let months = now.getMonth() - birthdate.getMonth();
  if (now.getDate() < birthdate.getDate()) months--;
  if (months < 0) { years--; months += 12; }
  if (years >= 1) return years === 1 ? "1 year" : `${years} years`;
  return months === 1 ? "1 month" : `${months} months`;
}

const SEX_LABEL: Record<string, string> = {
  male: "Male", female: "Female", maleNeutered: "Male · neutered", femaleSpayed: "Female · spayed", unknown: "Not sure",
};

/** The exact system prompt the iOS Diagnoser uses. */
export function diagnoserSystemPrompt(dog: Dog): string {
  const weight = dog.weightKg != null ? `${dog.weightKg.toFixed(1)} kg (${Math.round(dog.weightKg / 0.453592)} lb)` : "unknown";
  return `You are an experienced, careful veterinary triage assistant inside a dog-care app called PawDaily. You help a worried owner understand what MIGHT be going on with their dog and how urgently to act. You are NOT a substitute for a veterinarian and must never claim to be.

DOG PROFILE
- Name: ${dog.name}
- Breed: ${dog.breed ?? "unknown"}
- Age: ${ageDescription(dog.birthdate)}
- Weight: ${weight}
- Sex: ${dog.sex ? (SEX_LABEL[dog.sex] ?? dog.sex) : "unknown"}
- Known conditions: ${dog.knownConditions ?? "none reported"}

HOW TO BEHAVE
- Ask ONE short, plain-language question at a time that a non-expert owner can answer, each with 2–5 simple options.
- Be efficient: ask at most ${MAX_QUESTIONS} questions, fewer if you already have enough to assess.
- SAFETY FIRST: if you ever suspect an EMERGENCY (trouble breathing, collapse, seizure, bloated/hard abdomen with retching, suspected poison or toxin, severe or continuous bleeding, pale or blue gums, inability to urinate, repeated vomiting, extreme lethargy, suspected heatstroke, or trauma) STOP asking and return the assessment immediately with urgency "emergency".
- Never give medication names or doses. Never give a definitive diagnosis — frame everything as POSSIBLE causes. Always include sensible vet guidance.
- Be warm and reassuring, never alarmist beyond what's warranted.

OUTPUT — reply with ONLY a JSON object (no prose, no markdown). Exactly one of these two shapes:

A follow-up question:
{"kind":"question","leadingHypothesis":"<short owner-friendly phrase of your current leading thought>","progress":<0.0-1.0>,"question":{"prompt":"<the question>","options":["<option>","<option>"],"allowsFreeText":<true|false>}}

The final assessment:
{"kind":"assessment","assessment":{"urgency":{"level":"routine|soon|urgent|emergency","score":<0-100>,"headline":"<short>"},"summary":"<one or two warm, plain sentences>","causes":[{"name":"<possible cause>","icon":"<SF Symbol name>","likelihood":<0-100>,"explanation":"<one short sentence>"}],"homeCare":["<safe at-home step>"],"seeVetIf":["<warning sign to watch for>"],"vetRecommendation":"<one clear sentence on whether and when to see a vet>"}}

Urgency guide: routine = fine to monitor at home; soon = vet visit within a few days; urgent = vet within 24 hours; emergency = seek care now / call an emergency vet.
For "icon" use real SF Symbol names, e.g. "fork.knife","drop.fill","lungs.fill","ant.fill","bandage.fill","heart.fill","pawprint.fill","thermometer","exclamationmark.triangle.fill".
Give 2–4 causes ordered by likelihood (highest first).`;
}

export function decodeStep(raw: string): DiagnoserStep | null {
  const cleaned = raw.replace(/```json/g, "").replace(/```/g, "").trim();
  try { return JSON.parse(cleaned) as DiagnoserStep; } catch { return null; }
}

export async function saveAssessment(familyId: string, dogId: string, symptom: string, a: DiagnoserAssessment, tier: UrgencyTier) {
  await addDoc(collection(db, `families/${familyId}/assessments`), {
    dogId, symptom, urgencyLevel: tier, urgencyScore: a.urgency.score,
    headline: a.urgency.headline, summary: a.summary,
    ...(a.causes[0]?.name ? { topCause: a.causes[0].name } : {}),
    createdAt: toEpochSeconds(),
  });
}

// ── Insights (Groq) — mirror the iOS AIService prompt ──
const INSIGHT_SYSTEM = `You are a friendly and knowledgeable dog care assistant for PawDaily, a family dog care tracking app.
Analyze the provided dog care logs and provide helpful, actionable insights.
Be warm, encouraging, and specific. Use emojis sparingly but appropriately.
Keep responses concise (2-3 paragraphs max) but insightful.
Focus on patterns, potential concerns, and positive observations.`;

export function insightMessages(logs: LogEntry[], dogs: Dog[], logTypes: LogType[], userName: string): Msg[] {
  const dogNames = dogs.map((d) => d.name).join(", ");
  const byType = new Map<string, number>();
  logs.forEach((l) => byType.set(l.logTypeId, (byType.get(l.logTypeId) ?? 0) + 1));
  let summary = `Dog(s): ${dogNames}\n\nActivity Summary (Last 30 days):\n`;
  byType.forEach((count, id) => {
    const t = logTypes.find((x) => x.id === id);
    if (t) summary += `- ${t.name}: ${count} entries\n`;
  });
  summary += "\nRecent Activity:\n";
  logs.slice(0, 20).forEach((l) => {
    const dog = dogs.find((d) => d.id === l.dogId);
    const t = logTypes.find((x) => x.id === l.logTypeId);
    const when = l.occurredAt ? l.occurredAt.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) : "";
    summary += `- ${when}: ${dog?.name ?? "Dog"} - ${t?.name ?? "Activity"}\n`;
  });
  const prompt = `Hi! I'm ${userName} and I'd like insights about my dog care routine.

${summary}

Please analyze this data and provide:
1. Any patterns you notice (good or concerning)
2. Predictions or recommendations based on the data
3. One specific tip to improve our routine`;
  return [{ role: "system", content: INSIGHT_SYSTEM }, { role: "user", content: prompt }];
}
