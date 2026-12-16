import { QUESTIONS } from "../data/questions";
import { isAnswer, type Answers } from "./report";

export const STORAGE_KEY = "cyber-essentials-readiness:v1";

interface Saved {
  answers: Answers;
  organisation: string;
}

/** Reads saved answers from this browser. Returns empty values if nothing is saved or storage is unavailable. */
export function loadSaved(storage: Pick<Storage, "getItem"> | undefined): Saved {
  const empty = { answers: {}, organisation: "" };
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw) as Partial<Saved>;
    const answers: Answers = {};
    const known = new Set(QUESTIONS.map((q) => q.id));
    for (const [id, value] of Object.entries(data.answers ?? {})) {
      if (known.has(id) && isAnswer(value)) answers[id] = value;
    }
    return { answers, organisation: typeof data.organisation === "string" ? data.organisation.slice(0, 100) : "" };
  } catch {
    return empty;
  }
}

export function saveAnswers(storage: Pick<Storage, "setItem"> | undefined, answers: Answers, organisation: string): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ answers, organisation }));
  } catch {
    // Storage can be unavailable (private mode, blocked). The app still works without saving.
  }
}

export function clearSaved(storage: Pick<Storage, "removeItem"> | undefined): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
