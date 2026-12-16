// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../src/App";
import { QUESTIONS } from "../src/data/questions";
import { STORAGE_KEY } from "../src/lib/storage";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = "en";
});

afterEach(() => {
  cleanup();
});

async function answerAll(label: string, skip: string[] = []) {
  const user = userEvent.setup();
  for (const q of QUESTIONS) {
    if (skip.includes(q.id)) continue;
    const group = document.querySelector(`[data-question="${q.id}"]`) as HTMLElement;
    await user.click(within(group).getByLabelText(label));
  }
  return user;
}

async function answerOne(id: string, label: string | RegExp) {
  const user = userEvent.setup();
  const group = document.querySelector(`[data-question="${id}"]`) as HTMLElement;
  await user.click(within(group).getByLabelText(label));
  return user;
}

describe("questionnaire", () => {
  it("shows the five controls and all questions", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Cyber Essentials readiness checker");
    for (const name of ["1. Firewalls", "2. Secure configuration", "3. Security update management", "4. User access control", "5. Malware protection"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeTruthy();
    }
    expect(document.querySelectorAll("[data-question]")).toHaveLength(QUESTIONS.length);
    expect(screen.getByTestId("progress").textContent).toBe(`0 of ${QUESTIONS.length} questions answered`);
  });

  it("links the requirements document", () => {
    render(<App />);
    const links = screen.getAllByRole("link", { name: /Requirements for IT Infrastructure v3.3/ });
    expect(links[0].getAttribute("href")).toBe("https://www.ncsc.gov.uk/sites/default/files/2026-11/Cyber-Essentials-Requirements-for-IT-Infrastructure-v3-3.pdf");
  });

  it("updates the progress as answers are given", async () => {
    render(<App />);
    await answerOne("fw-protected", "Yes");
    expect(screen.getByTestId("progress").textContent).toBe(`1 of ${QUESTIONS.length} questions answered`);
  });

  it("shows an error summary for unanswered questions and moves focus to it", async () => {
    render(<App />);
    const user = await answerAll("Yes", ["ac-mfa", "mp-active"]);
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    const summary = screen.getByTestId("error-summary");
    expect(within(summary).getAllByRole("link")).toHaveLength(2);
    expect(document.activeElement).toBe(summary);
    expect(document.title.startsWith("Error:")).toBe(true);
    expect(screen.queryByTestId("result")).toBeNull();
  });

  it("moves focus to the unanswered question from the error summary", async () => {
    render(<App />);
    const user = await answerAll("Yes", ["ac-mfa"]);
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    await user.click(within(screen.getByTestId("error-summary")).getByRole("link"));
    expect(document.activeElement?.id).toBe("ac-mfa-yes");
  });

  it("removes a question from the errors once it is answered", async () => {
    render(<App />);
    const user = await answerAll("Yes", ["ac-mfa", "mp-active"]);
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    await answerOne("ac-mfa", "No");
    expect(within(screen.getByTestId("error-summary")).getAllByRole("link")).toHaveLength(1);
  });
});

describe("gap report", () => {
  it("shows 100% and no gaps when every answer is Yes", async () => {
    render(<App />);
    const user = await answerAll("Yes");
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    expect(screen.getByTestId("overall").textContent).toBe("100%");
    expect(screen.getByTestId("no-gaps")).toBeTruthy();
    expect(document.activeElement?.id).toBe("result-heading");
  });

  it("lists gaps by priority with the quoted requirement", async () => {
    render(<App />);
    await answerAll("Yes");
    await answerOne("mp-active", "No");
    await answerOne("fw-protected", "Partly");
    await answerOne("su-all-updates", "Partly");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    const gaps = screen.getAllByTestId("gap");
    expect(gaps).toHaveLength(3);
    expect(gaps[0].textContent).toContain("High priority");
    expect(gaps[0].textContent).toContain("Malware protection");
    expect(gaps[1].textContent).toContain("Medium priority");
    expect(gaps[2].textContent).toContain("Low priority");
    expect(gaps[0].textContent).toContain("a malware protection mechanism is active on all devices in scope");
    expect(screen.getByTestId("gap-counts").textContent).toContain("1 high priority, 1 medium priority, 1 low priority");
  });

  it("includes the Markdown export", async () => {
    render(<App />);
    await answerAll("Yes");
    await answerOne("ac-mfa", "No");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Organisation name (optional)"), "Example Ltd");
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    const md = screen.getByTestId("markdown").textContent ?? "";
    expect(md).toContain("# Cyber Essentials readiness: gap report");
    expect(md).toContain("Organisation: Example Ltd");
    expect(md).toContain("1. [High] User access control");
    expect(screen.getByRole("button", { name: "Download as Markdown" })).toBeTruthy();
  });

  it("leaves not applicable answers out of the score", async () => {
    render(<App />);
    await answerAll("Yes");
    await answerOne("mp-allow-list", /Not applicable/);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    expect(screen.getByTestId("overall").textContent).toBe("100%");
    const row = screen.getByRole("row", { name: /5\. Malware protection/ });
    expect(row.textContent).toContain("2");
  });

  it("returns to the questionnaire with answers kept", async () => {
    render(<App />);
    await answerAll("Yes");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    await user.click(screen.getByRole("button", { name: "Change answers" }));
    expect(screen.queryByTestId("result")).toBeNull();
    expect(screen.getByTestId("progress").textContent).toBe(`${QUESTIONS.length} of ${QUESTIONS.length} questions answered`);
  });

  it("clears all answers", async () => {
    render(<App />);
    await answerAll("Yes");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    await user.click(screen.getByRole("button", { name: "Clear all answers" }));
    expect(screen.getByTestId("progress").textContent).toBe(`0 of ${QUESTIONS.length} questions answered`);
    expect(screen.getByText("Your answers have been cleared.")).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY) ?? "").not.toContain("yes");
  });

  it("restores saved answers from this browser", async () => {
    render(<App />);
    await answerOne("fw-protected", "No");
    cleanup();
    render(<App />);
    const group = document.querySelector('[data-question="fw-protected"]') as HTMLElement;
    expect((within(group).getByLabelText("No") as HTMLInputElement).checked).toBe(true);
  });
});

async function violations(): Promise<string[]> {
  const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } });
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

describe("accessibility (axe-core in jsdom)", () => {
  it("empty questionnaire", async () => {
    render(<App />);
    expect(await violations()).toEqual([]);
  });

  it("error summary", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    expect(await violations()).toEqual([]);
  });

  it("report with gaps", async () => {
    render(<App />);
    await answerAll("Partly");
    await answerOne("ac-mfa", "No");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    expect(await violations()).toEqual([]);
  });

  it("report with no gaps", async () => {
    render(<App />);
    await answerAll("Yes");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "See my gap report" }));
    expect(await violations()).toEqual([]);
  });
});
