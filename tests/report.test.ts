import { describe, expect, it } from "vitest";
import { CONTROLS, QUESTIONS } from "../src/data/questions";
import {
  buildReport,
  gapPriority,
  isAnswer,
  markdownFilename,
  toMarkdown,
  unanswered,
  type Answer,
  type Answers,
} from "../src/lib/report";
import { STORAGE_KEY, clearSaved, loadSaved, saveAnswers } from "../src/lib/storage";

function all(answer: Answer): Answers {
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, answer]));
}

const q = (id: string) => QUESTIONS.find((x) => x.id === id)!;

describe("questions", () => {
  it("covers the five controls", () => {
    expect(CONTROLS.map((c) => c.name)).toEqual(["Firewalls", "Secure configuration", "Security update management", "User access control", "Malware protection"]);
    for (const c of CONTROLS) expect(QUESTIONS.some((x) => x.control === c.id)).toBe(true);
  });

  it("has unique ids and a quoted requirement and a fix for every question", () => {
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
    for (const x of QUESTIONS) {
      expect(x.requirement.length).toBeGreaterThan(10);
      expect(x.fix.length).toBeGreaterThan(10);
    }
  });

  it("marks the recommended measures as recommended", () => {
    expect(QUESTIONS.filter((x) => x.level === "recommended").map((x) => x.id)).toEqual(["su-all-updates", "ac-brute-force", "ac-password-quality", "ac-password-support"]);
  });
});

describe("answers", () => {
  it("accepts only known answers", () => {
    expect(isAnswer("yes")).toBe(true);
    expect(isAnswer("na")).toBe(true);
    expect(isAnswer("maybe")).toBe(false);
    expect(isAnswer(undefined)).toBe(false);
  });

  it("lists unanswered questions, including invalid values", () => {
    const a: Answers = { ...all("yes"), "fw-protected": undefined };
    expect(unanswered(a).map((x) => x.id)).toEqual(["fw-protected"]);
    expect(unanswered({})).toHaveLength(QUESTIONS.length);
  });
});

describe("gapPriority", () => {
  it("gives no priority to Yes and Not applicable", () => {
    expect(gapPriority(q("fw-protected"), "yes")).toBeNull();
    expect(gapPriority(q("fw-protected"), "na")).toBeNull();
    expect(gapPriority(q("su-all-updates"), "na")).toBeNull();
  });

  it("rates a must answered No as high", () => {
    expect(gapPriority(q("ac-mfa"), "no")).toBe("high");
  });

  it("rates a must answered Partly or Not sure as medium", () => {
    expect(gapPriority(q("ac-mfa"), "partly")).toBe("medium");
    expect(gapPriority(q("ac-mfa"), "unsure")).toBe("medium");
  });

  it("rates a recommended measure as medium for No and low otherwise", () => {
    expect(gapPriority(q("su-all-updates"), "no")).toBe("medium");
    expect(gapPriority(q("su-all-updates"), "partly")).toBe("low");
    expect(gapPriority(q("ac-password-quality"), "unsure")).toBe("low");
  });
});

describe("buildReport", () => {
  it("scores all Yes as 100% with no gaps", () => {
    const r = buildReport(all("yes"));
    expect(r.score).toBe(100);
    expect(r.gaps).toHaveLength(0);
    expect(r.allMet).toBe(true);
    expect(r.readiness).toBe("No gaps found in your answers");
    expect(r.controls).toHaveLength(5);
  });

  it("scores all No as 0% and lists every question as a gap", () => {
    const r = buildReport(all("no"));
    expect(r.score).toBe(0);
    expect(r.gaps).toHaveLength(QUESTIONS.length);
    expect(r.counts.high).toBe(QUESTIONS.filter((x) => x.level === "must").length);
    expect(r.counts.medium).toBe(4);
    expect(r.readiness).toBe("Gaps to fix before an assessment");
  });

  it("counts Partly as half and Not sure as zero", () => {
    expect(buildReport(all("partly")).score).toBe(50);
    expect(buildReport(all("unsure")).score).toBe(0);
  });

  it("leaves Not applicable answers out of the score", () => {
    const a = all("yes");
    a["fw-untrusted-networks"] = "na";
    a["mp-allow-list"] = "no";
    const r = buildReport(a);
    expect(r.applicable).toBe(QUESTIONS.length - 1);
    const fw = r.controls[0];
    expect(fw.notApplicable).toBe(1);
    expect(fw.applicable).toBe(QUESTIONS.filter((x) => x.control === "firewalls").length - 1);
  });

  it("returns no score when every answer is Not applicable", () => {
    const r = buildReport(all("na"));
    expect(r.score).toBeNull();
    expect(r.readiness).toBe("No applicable answers");
    expect(r.allMet).toBe(false);
  });

  it("orders gaps by priority, then by the order of the controls", () => {
    const a = all("yes");
    a["mp-active"] = "no"; // must, No -> high, control 5
    a["fw-default-password"] = "partly"; // must, Partly -> medium, control 1
    a["su-all-updates"] = "partly"; // recommended -> low
    a["ac-brute-force"] = "no"; // recommended, No -> medium, control 4
    a["sc-accounts"] = "no"; // must, No -> high, control 2
    const r = buildReport(a);
    expect(r.gaps.map((g) => [g.question.id, g.priority])).toEqual([
      ["sc-accounts", "high"],
      ["mp-active", "high"],
      ["fw-default-password", "medium"],
      ["ac-brute-force", "medium"],
      ["su-all-updates", "low"],
    ]);
    expect(r.counts).toEqual({ high: 2, medium: 2, low: 1 });
  });

  it("reports per-control counts", () => {
    const a = all("yes");
    a["fw-protected"] = "no";
    a["fw-block-inbound"] = "partly";
    a["fw-remove-rules"] = "unsure";
    const fw = buildReport(a).controls[0];
    expect(fw.notMet).toBe(1);
    expect(fw.partly).toBe(1);
    expect(fw.unsure).toBe(1);
    expect(fw.gaps).toBe(3);
    const n = QUESTIONS.filter((x) => x.control === "firewalls").length;
    expect(fw.met).toBe(n - 3);
    expect(fw.score).toBe(Math.round(((n - 3 + 0.5) / n) * 100));
  });

  it("says close when the score is high and there are no high gaps", () => {
    const a = all("yes");
    a["fw-protected"] = "partly";
    const r = buildReport(a);
    expect(r.counts.high).toBe(0);
    expect(r.readiness).toBe("Close, with some gaps to check");
  });

  it("says several gaps when the score is lower and there are no high gaps", () => {
    const r = buildReport(all("partly"));
    expect(r.counts.high).toBe(0);
    expect(r.readiness).toBe("Several gaps to check");
  });

  it("ignores unanswered questions", () => {
    const r = buildReport({ "fw-protected": "yes" });
    expect(r.applicable).toBe(1);
    expect(r.score).toBe(100);
  });
});

describe("toMarkdown", () => {
  it("includes the organisation, date, scores and table", () => {
    const md = toMarkdown(buildReport(all("yes")), "16 December 2026", "Example Ltd");
    expect(md.startsWith("# Cyber Essentials readiness: gap report")).toBe(true);
    expect(md).toContain("Organisation: Example Ltd");
    expect(md).toContain("Date: 16 December 2026");
    expect(md).toContain("Overall: 100% of applicable requirements met.");
    expect(md).toContain("| Control | Met | Applicable | Score | Gaps |");
    expect(md).toContain("| 1. Firewalls |");
    expect(md).toContain("No gaps were found in your answers.");
  });

  it("leaves the organisation out when it is blank", () => {
    expect(toMarkdown(buildReport(all("yes")), "16 December 2026", "  ")).not.toContain("Organisation:");
  });

  it("lists gaps in priority order with the answer, quoted requirement and fix", () => {
    const a = all("yes");
    a["ac-mfa"] = "no";
    a["su-all-updates"] = "unsure";
    const md = toMarkdown(buildReport(a), "16 December 2026");
    const first = md.indexOf("1. [High] User access control");
    const second = md.indexOf("2. [Low] Security update management");
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(md).toContain("- Your answer: No");
    expect(md).toContain('"implement MFA, where available – authentication to cloud services must always use MFA"');
    expect(md).toContain("(recommended)");
    expect(md).toContain("- What to do:");
  });

  it("links the source document and says it is not an official assessment", () => {
    const md = toMarkdown(buildReport(all("no")), "16 December 2026");
    expect(md).toContain("https://www.ncsc.gov.uk/sites/default/files/2026-11/Cyber-Essentials-Requirements-for-IT-Infrastructure-v3-3.pdf");
    expect(md).toContain("not an official assessment");
  });

  it("names the file with the date", () => {
    expect(markdownFilename(new Date(2026, 11, 6))).toBe("cyber-essentials-gap-report-2026-12-06.md");
  });
});

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    map,
  };
}

describe("storage", () => {
  it("saves and loads answers and the organisation name", () => {
    const s = memoryStorage();
    saveAnswers(s, { "fw-protected": "yes" }, "Example Ltd");
    expect(loadSaved(s)).toEqual({ answers: { "fw-protected": "yes" }, organisation: "Example Ltd" });
  });

  it("ignores unknown questions and invalid answers", () => {
    const s = memoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ answers: { "fw-protected": "no", old: "yes", "ac-mfa": "maybe" }, organisation: 5 }));
    expect(loadSaved(s)).toEqual({ answers: { "fw-protected": "no" }, organisation: "" });
  });

  it("returns empty values for broken JSON or no storage", () => {
    const s = memoryStorage();
    s.setItem(STORAGE_KEY, "{broken");
    expect(loadSaved(s)).toEqual({ answers: {}, organisation: "" });
    expect(loadSaved(undefined)).toEqual({ answers: {}, organisation: "" });
  });

  it("clears saved answers and survives storage errors", () => {
    const s = memoryStorage();
    saveAnswers(s, { "fw-protected": "yes" }, "");
    clearSaved(s);
    expect(loadSaved(s).answers).toEqual({});
    const broken = {
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => saveAnswers(broken, {}, "")).not.toThrow();
    expect(() => clearSaved(broken)).not.toThrow();
  });
});
