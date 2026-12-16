import { CONTROLS, QUESTIONS, REQUIREMENTS_LABEL, REQUIREMENTS_URL, OVERVIEW_URL, type Control, type Question } from "../data/questions";

export type Answer = "yes" | "partly" | "no" | "unsure" | "na";

export type Answers = Record<string, Answer | undefined>;

export const ANSWER_LABELS: Record<Answer, string> = {
  yes: "Yes",
  partly: "Partly",
  no: "No",
  unsure: "Not sure",
  na: "Not applicable",
};

export const ANSWERS: Answer[] = ["yes", "partly", "no", "unsure", "na"];

export function isAnswer(value: unknown): value is Answer {
  return typeof value === "string" && (ANSWERS as string[]).includes(value);
}

/** Questions that still need an answer. */
export function unanswered(answers: Answers, questions: Question[] = QUESTIONS): Question[] {
  return questions.filter((q) => !isAnswer(answers[q.id]));
}

export type Priority = "high" | "medium" | "low";

export const PRIORITY_LABELS: Record<Priority, string> = { high: "High", medium: "Medium", low: "Low" };

/**
 * High: a "must" requirement answered No.
 * Medium: a "must" answered Partly or Not sure, or a recommended measure answered No.
 * Low: a recommended measure answered Partly or Not sure.
 */
export function gapPriority(question: Question, answer: Answer): Priority | null {
  if (answer === "yes" || answer === "na") return null;
  if (question.level === "must") return answer === "no" ? "high" : "medium";
  return answer === "no" ? "medium" : "low";
}

export interface Gap {
  question: Question;
  control: Control;
  answer: Answer;
  priority: Priority;
}

export interface ControlResult {
  control: Control;
  applicable: number;
  met: number;
  partly: number;
  notMet: number;
  unsure: number;
  notApplicable: number;
  /** Percentage of applicable points met, or null when every question is not applicable. */
  score: number | null;
  gaps: number;
}

export interface Report {
  controls: ControlResult[];
  gaps: Gap[];
  counts: Record<Priority, number>;
  applicable: number;
  score: number | null;
  readiness: string;
  allMet: boolean;
}

const POINTS: Record<Answer, number> = { yes: 1, partly: 0.5, no: 0, unsure: 0, na: 0 };
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };


export function readinessLabel(score: number | null, highGaps: number): string {
  if (score === null) return "No applicable answers";
  if (score === 100) return "No gaps found in your answers";
  if (highGaps > 0) return "Gaps to fix before an assessment";
  if (score >= 80) return "Close, with some gaps to check";
  return "Several gaps to check";
}

function percent(points: number, applicable: number): number | null {
  return applicable === 0 ? null : Math.round((points / applicable) * 100);
}

export function buildReport(answers: Answers, questions: Question[] = QUESTIONS): Report {
  const gaps: Gap[] = [];
  const controls: ControlResult[] = CONTROLS.map((control) => {
    const qs = questions.filter((q) => q.control === control.id);
    const r: ControlResult = { control, applicable: 0, met: 0, partly: 0, notMet: 0, unsure: 0, notApplicable: 0, score: null, gaps: 0 };
    let points = 0;
    for (const q of qs) {
      const a = answers[q.id];
      if (!isAnswer(a)) continue;
      if (a === "na") {
        r.notApplicable++;
        continue;
      }
      r.applicable++;
      points += POINTS[a];
      if (a === "yes") r.met++;
      else if (a === "partly") r.partly++;
      else if (a === "no") r.notMet++;
      else r.unsure++;
      const priority = gapPriority(q, a);
      if (priority) {
        gaps.push({ question: q, control, answer: a, priority });
        r.gaps++;
      }
    }
    r.score = percent(points, r.applicable);
    return r;
  });

  const order = new Map(questions.map((q, i) => [q.id, i]));
  gaps.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || (order.get(a.question.id) ?? 0) - (order.get(b.question.id) ?? 0));

  const applicable = controls.reduce((s, c) => s + c.applicable, 0);
  const points = questions.reduce((s, q) => {
    const a = answers[q.id];
    return isAnswer(a) && a !== "na" ? s + POINTS[a] : s;
  }, 0);
  const counts = { high: 0, medium: 0, low: 0 };
  for (const g of gaps) counts[g.priority]++;
  const score = percent(points, applicable);
  return {
    controls,
    gaps,
    counts,
    applicable,
    score,
    readiness: readinessLabel(score, counts.high),
    allMet: gaps.length === 0 && applicable > 0,
  };
}

export function formatScore(score: number | null): string {
  return score === null ? "Not applicable" : `${score}%`;
}

function quote(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** The gap report as Markdown. `date` is shown as given. */
export function toMarkdown(report: Report, date: string, organisation?: string): string {
  const lines: string[] = [];
  lines.push("# Cyber Essentials readiness: gap report", "");
  if (organisation?.trim()) lines.push(`Organisation: ${organisation.trim()}`, "");
  lines.push(`Date: ${date}`, "");
  lines.push(`Overall: ${formatScore(report.score)} of applicable requirements met. ${report.readiness}.`, "");
  lines.push(`Gaps: ${report.counts.high} high, ${report.counts.medium} medium, ${report.counts.low} low.`, "");
  lines.push("## Results by control", "");
  lines.push("| Control | Met | Applicable | Score | Gaps |", "| --- | ---: | ---: | ---: | ---: |");
  for (const c of report.controls) {
    lines.push(`| ${c.control.number}. ${c.control.name} | ${c.met} | ${c.applicable} | ${formatScore(c.score)} | ${c.gaps} |`);
  }
  lines.push("");
  if (report.gaps.length === 0) {
    lines.push("## Gaps", "", "No gaps were found in your answers.", "");
  } else {
    lines.push("## Gaps, highest priority first", "");
    report.gaps.forEach((g, i) => {
      lines.push(`### ${i + 1}. [${PRIORITY_LABELS[g.priority]}] ${g.control.name}: ${g.question.question}`, "");
      lines.push(`- Your answer: ${ANSWER_LABELS[g.answer]}`);
      lines.push(`- Requirement (${g.question.level === "must" ? "must" : "recommended"}): "${quote(g.question.requirement)}"`);
      lines.push(`- What to do: ${g.question.fix}`, "");
    });
  }
  lines.push("## About this report", "");
  lines.push(`Based on [${REQUIREMENTS_LABEL}](${REQUIREMENTS_URL}), linked from the [NCSC Cyber Essentials overview](${OVERVIEW_URL}). Requirements are quoted from that document.`);
  lines.push("");
  lines.push("This is a self-check to help prepare. It is not an official assessment and does not mean you will pass Cyber Essentials certification.");
  lines.push("");
  return lines.join("\n");
}

export function markdownFilename(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `cyber-essentials-gap-report-${y}-${m}-${d}.md`;
}
