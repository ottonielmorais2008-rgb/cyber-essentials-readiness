import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CONTROLS, OVERVIEW_URL, QUESTIONS, REQUIREMENTS_LABEL, REQUIREMENTS_URL } from "./data/questions";
import {
  ANSWER_LABELS,
  buildReport,
  formatScore,
  markdownFilename,
  toMarkdown,
  unanswered,
  type Answer,
  type Answers,
  type Gap,
  type Priority,
  type Report,
} from "./lib/report";
import { clearSaved, loadSaved, saveAnswers } from "./lib/storage";

export const SERVICE = "Cyber Essentials readiness checker";
const REPO_URL = "https://github.com/ottonielmorais2008-rgb/cyber-essentials-readiness";

const OPTIONS: Answer[] = ["yes", "partly", "no", "unsure", "na"];
const PRIORITY_COLOUR: Record<Priority, string> = { high: "red", medium: "yellow", low: "blue" };
const PRIORITY_TEXT: Record<Priority, string> = { high: "High priority", medium: "Medium priority", low: "Low priority" };

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function PriorityTag({ priority }: { priority: Priority }) {
  return <strong className={`govuk-tag govuk-tag--${PRIORITY_COLOUR[priority]}`}>{PRIORITY_TEXT[priority]}</strong>;
}

function GapItem({ gap, index }: { gap: Gap; index: number }) {
  return (
    <li className="gap" data-testid="gap">
      <PriorityTag priority={gap.priority} />
      <h4 className="govuk-heading-s govuk-!-margin-top-2 govuk-!-margin-bottom-1">
        {index}. {gap.control.name}: {gap.question.question}
      </h4>
      <p className="govuk-body govuk-!-margin-bottom-1">
        Your answer: <strong>{ANSWER_LABELS[gap.answer]}</strong>
        {gap.question.level === "recommended" && " (recommended, not mandatory)"}
      </p>
      <p className="govuk-body govuk-!-margin-bottom-1">
        <strong>What to do:</strong> {gap.question.fix}
      </p>
      <details className="govuk-details govuk-!-margin-bottom-0">
        <summary className="govuk-details__summary">
          <span className="govuk-details__summary-text">Requirement text</span>
        </summary>
        <div className="govuk-details__text">
          <blockquote className="requirement">“{gap.question.requirement}”</blockquote>
          <p className="govuk-body-s govuk-!-margin-bottom-0">
            From{" "}
            <a className="govuk-link" href={REQUIREMENTS_URL}>
              {REQUIREMENTS_LABEL}
            </a>
            , section {gap.control.number}. {gap.control.name}.
          </p>
        </div>
      </details>
    </li>
  );
}

function download(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Results({ report, markdown, onEdit, onClear }: { report: Report; markdown: string; onEdit: () => void; onClear: () => void }) {
  const [copied, setCopied] = useState<string>("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied("The Markdown report was copied.");
    } catch {
      setCopied("The report could not be copied. Open “Show the Markdown” and copy it from there.");
    }
  }

  return (
    <section aria-labelledby="result-heading" className="result" data-testid="result">
      <h2 className="govuk-heading-l" id="result-heading" tabIndex={-1} ref={heading}>
        Your gap report
      </h2>

      <div className="score" data-testid="score">
        <p className="govuk-body govuk-!-margin-bottom-1">Requirements met</p>
        <p className="score__grade" data-testid="overall">
          {formatScore(report.score)}
        </p>
        <p className="govuk-body" data-testid="readiness">
          <strong>{report.readiness}.</strong> “Partly” counts as half. Questions marked “Not applicable” are left out.
        </p>
      </div>

      <p className="govuk-body" data-testid="gap-counts">
        Gaps found: <strong>{report.counts.high}</strong> high priority, <strong>{report.counts.medium}</strong> medium priority,{" "}
        <strong>{report.counts.low}</strong> low priority.
      </p>

      <h3 className="govuk-heading-m">Results by control</h3>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Results by control" data-scroll-hint="Scroll sideways to see all columns">
        <table className="govuk-table results-table">
          <thead className="govuk-table__head">
            <tr className="govuk-table__row">
              <th scope="col" className="govuk-table__header">Control</th>
              <th scope="col" className="govuk-table__header govuk-table__header--numeric">Met</th>
              <th scope="col" className="govuk-table__header govuk-table__header--numeric">Applicable</th>
              <th scope="col" className="govuk-table__header govuk-table__header--numeric">Score</th>
              <th scope="col" className="govuk-table__header govuk-table__header--numeric">Gaps</th>
            </tr>
          </thead>
          <tbody className="govuk-table__body">
            {report.controls.map((c) => (
              <tr className="govuk-table__row" key={c.control.id}>
                <th scope="row" className="govuk-table__header">
                  {c.control.number}. {c.control.name}
                </th>
                <td className="govuk-table__cell govuk-table__cell--numeric">{c.met}</td>
                <td className="govuk-table__cell govuk-table__cell--numeric">{c.applicable}</td>
                <td className="govuk-table__cell govuk-table__cell--numeric">{formatScore(c.score)}</td>
                <td className="govuk-table__cell govuk-table__cell--numeric">{c.gaps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="govuk-heading-m">Gaps, highest priority first</h3>
      {report.gaps.length === 0 ? (
        <p className="govuk-body" data-testid="no-gaps">
          No gaps were found in your answers. Keep checking as your systems change.
        </p>
      ) : (
        <ol className="govuk-list gaps">
          {report.gaps.map((g, i) => (
            <GapItem key={g.question.id} gap={g} index={i + 1} />
          ))}
        </ol>
      )}

      <h3 className="govuk-heading-m">Export</h3>
      <div className="govuk-button-group">
        <button type="button" className="govuk-button" onClick={() => download(markdown, markdownFilename(new Date()))}>
          Download as Markdown
        </button>
        <button type="button" className="govuk-button govuk-button--secondary" onClick={copy}>
          Copy Markdown
        </button>
      </div>
      <p className="govuk-body" role="status" aria-live="polite">
        {copied}
      </p>
      <details className="govuk-details">
        <summary className="govuk-details__summary">
          <span className="govuk-details__summary-text">Show the Markdown</span>
        </summary>
        <div className="govuk-details__text">
          <pre className="markdown" data-testid="markdown">{markdown}</pre>
        </div>
      </details>

      <div className="govuk-button-group govuk-!-margin-top-6">
        <button type="button" className="govuk-button govuk-button--secondary" onClick={onEdit}>
          Change answers
        </button>
        <button type="button" className="govuk-button govuk-button--warning" onClick={onClear}>
          Clear all answers
        </button>
      </div>
    </section>
  );
}

export function App() {
  const initial = useMemo(() => loadSaved(browserStorage()), []);
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [organisation, setOrganisation] = useState(initial.organisation);
  const [missing, setMissing] = useState<string[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [cleared, setCleared] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const h1 = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    saveAnswers(browserStorage(), answers, organisation);
  }, [answers, organisation]);

  useEffect(() => {
    if (missing.length > 0) summary.current?.focus();
  }, [missing]);

  const done = QUESTIONS.length - unanswered(answers).length;
  const report = useMemo(() => buildReport(answers), [answers]);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const markdown = useMemo(() => toMarkdown(report, today, organisation), [report, today, organisation]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const left = unanswered(answers).map((q) => q.id);
    setMissing(left);
    setCleared(false);
    if (left.length === 0) setShowReport(true);
  }

  function edit() {
    setShowReport(false);
    setTimeout(() => h1.current?.focus(), 0);
  }

  function clear() {
    setAnswers({});
    setOrganisation("");
    setMissing([]);
    setShowReport(false);
    clearSaved(browserStorage());
    setCleared(true);
    setTimeout(() => h1.current?.focus(), 0);
  }

  const errorTitle = missing.length > 0 && !showReport;

  useEffect(() => {
    document.title = `${errorTitle ? "Error: " : ""}${SERVICE}`;
  }, [errorTitle]);

  return (
    <>
      <a href="#main-content" className="govuk-skip-link" data-module="govuk-skip-link">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="govuk-width-container">
          <a className="site-header__name" href="./">
            {SERVICE}
          </a>
        </div>
      </header>

      <div className="govuk-width-container">
        <main className="govuk-main-wrapper" id="main-content">
          <div className="govuk-phase-banner">
            <p className="govuk-phase-banner__content">
              <strong className="govuk-tag govuk-phase-banner__content__tag">Independent</strong>
              <span className="govuk-phase-banner__text">A self-check to help prepare for Cyber Essentials. Not an official assessment.</span>
            </p>
          </div>

          <div className="govuk-grid-row">
            <div className="govuk-grid-column-two-thirds">
              <h1 className="govuk-heading-xl" tabIndex={-1} ref={h1}>
                {SERVICE}
              </h1>
              <p className="govuk-body">
                Answer {QUESTIONS.length} questions on the five NCSC Cyber Essentials controls: firewalls, secure configuration, security update management,
                user access control and malware protection. You get a gap report ordered by priority, which you can download as Markdown.
              </p>
              <p className="govuk-body">
                The questions are based on{" "}
                <a className="govuk-link" href={REQUIREMENTS_URL}>
                  {REQUIREMENTS_LABEL}
                </a>
                , linked from the{" "}
                <a className="govuk-link" href={OVERVIEW_URL}>
                  NCSC Cyber Essentials overview
                </a>
                . Each requirement is quoted from that document.
              </p>
              <div className="govuk-inset-text">Your answers stay in this browser. Nothing is sent to a server. Answers are saved on this device so you can come back later.</div>

              {cleared && (
                <div className="govuk-notification-banner govuk-notification-banner--success" role="status">
                  <div className="govuk-notification-banner__header">
                    <h2 className="govuk-notification-banner__title">Success</h2>
                  </div>
                  <div className="govuk-notification-banner__content">
                    <p className="govuk-notification-banner__heading">Your answers have been cleared.</p>
                  </div>
                </div>
              )}

              {!showReport && (
                <form onSubmit={submit} noValidate>
                  {missing.length > 0 && (
                    <div className="govuk-error-summary" ref={summary} tabIndex={-1} role="alert" aria-labelledby="error-summary-title" data-testid="error-summary">
                      <h2 className="govuk-error-summary__title" id="error-summary-title">
                        There is a problem
                      </h2>
                      <div className="govuk-error-summary__body">
                        <ul className="govuk-list govuk-error-summary__list">
                          {missing.map((id) => {
                            const q = QUESTIONS.find((x) => x.id === id)!;
                            return (
                              <li key={id}>
                                <a
                                  href={`#${id}-yes`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    document.getElementById(`${id}-yes`)?.focus();
                                  }}
                                >
                                  Answer: {q.question}
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  )}

                  <div className="govuk-form-group">
                    <label className="govuk-label" htmlFor="organisation">
                      Organisation name (optional)
                    </label>
                    <div id="organisation-hint" className="govuk-hint">
                      Added to the top of the exported report.
                    </div>
                    <input
                      className="govuk-input govuk-input--width-20"
                      id="organisation"
                      name="organisation"
                      type="text"
                      maxLength={100}
                      autoComplete="organization"
                      aria-describedby="organisation-hint"
                      value={organisation}
                      onChange={(e) => setOrganisation(e.target.value)}
                    />
                  </div>

                  <p className="govuk-body progress" aria-live="polite" data-testid="progress">
                    {done} of {QUESTIONS.length} questions answered
                  </p>

                  {CONTROLS.map((control) => (
                    <section key={control.id} aria-labelledby={`control-${control.id}`} className="control">
                      <h2 className="govuk-heading-l" id={`control-${control.id}`}>
                        {control.number}. {control.name}
                      </h2>
                      <p className="govuk-body-s control__aim">Aim: {control.aim}</p>
                      {QUESTIONS.filter((q) => q.control === control.id).map((q, qi) => {
                        const isMissing = missing.includes(q.id);
                        const hintId = q.hint ? `${q.id}-hint` : undefined;
                        const errorId = isMissing ? `${q.id}-error` : undefined;
                        const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
                        return (
                          <div key={q.id} className={`govuk-form-group${isMissing ? " govuk-form-group--error" : ""}`} data-question={q.id}>
                            <fieldset className="govuk-fieldset" aria-describedby={describedBy}>
                              <legend className="govuk-fieldset__legend govuk-fieldset__legend--s">
                                {qi + 1}. {q.question}
                                {q.level === "recommended" && <span className="govuk-hint legend-note"> (recommended, not mandatory)</span>}
                              </legend>
                              {q.hint && (
                                <div id={hintId} className="govuk-hint">
                                  {q.hint}
                                </div>
                              )}
                              {isMissing && (
                                <p id={errorId} className="govuk-error-message">
                                  <span className="govuk-visually-hidden">Error:</span> Select an answer
                                </p>
                              )}
                              <div className="govuk-radios govuk-radios--small govuk-radios--inline answer-options">
                                {OPTIONS.map((opt) => (
                                  <div className="govuk-radios__item" key={opt}>
                                    <input
                                      className="govuk-radios__input"
                                      id={opt === "yes" ? `${q.id}-yes` : `${q.id}-${opt}`}
                                      name={q.id}
                                      type="radio"
                                      value={opt}
                                      checked={answers[q.id] === opt}
                                      onChange={() => {
                                        setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                                        setMissing((prev) => prev.filter((id) => id !== q.id));
                                      }}
                                    />
                                    <label className="govuk-label govuk-radios__label" htmlFor={opt === "yes" ? `${q.id}-yes` : `${q.id}-${opt}`}>
                                      {opt === "na" && q.notApplicable ? `Not applicable: ${q.notApplicable.charAt(0).toLowerCase()}${q.notApplicable.slice(1)}` : ANSWER_LABELS[opt]}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </fieldset>
                          </div>
                        );
                      })}
                    </section>
                  ))}

                  <button type="submit" className="govuk-button" data-module="govuk-button">
                    See my gap report
                  </button>
                </form>
              )}

              {showReport && <Results report={report} markdown={markdown} onEdit={edit} onClear={clear} />}

              <details className="govuk-details govuk-!-margin-top-8">
                <summary className="govuk-details__summary">
                  <span className="govuk-details__summary-text">How the report is worked out</span>
                </summary>
                <div className="govuk-details__text">
                  <p className="govuk-body">
                    Each applicable question scores 1 for “Yes”, half for “Partly” and 0 for “No” or “Not sure”. The score is the percentage of points met.
                  </p>
                  <ul className="govuk-list govuk-list--bullet">
                    <li>High priority: a requirement the document says you must meet, answered “No”.</li>
                    <li>Medium priority: a “must” requirement answered “Partly” or “Not sure”, or a recommended measure answered “No”.</li>
                    <li>Low priority: a recommended measure answered “Partly” or “Not sure”.</li>
                  </ul>
                  <p className="govuk-body">Within each priority, gaps follow the order of the controls in the requirements document.</p>
                </div>
              </details>
            </div>
          </div>
        </main>
      </div>

      <footer className="govuk-footer">
        <div className="govuk-width-container">
          <div className="govuk-footer__meta">
            <div className="govuk-footer__meta-item govuk-footer__meta-item--grow">
              <h2 className="govuk-visually-hidden">Support links</h2>
              <ul className="govuk-footer__inline-list">
                <li className="govuk-footer__inline-list-item">
                  <a className="govuk-footer__link" href={REPO_URL}>
                    Source code
                  </a>
                </li>
                <li className="govuk-footer__inline-list-item">
                  <a className="govuk-footer__link" href={REQUIREMENTS_URL}>
                    Requirements document
                  </a>
                </li>
              </ul>
              <p className="govuk-body-s govuk-!-margin-bottom-0">
                Requirements are quoted from {REQUIREMENTS_LABEL}, © Crown copyright. An independent project, not affiliated with the NCSC, IASME or GOV.UK.
                Styled with GOV.UK Frontend (MIT).
              </p>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
