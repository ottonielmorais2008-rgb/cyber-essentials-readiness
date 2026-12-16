# Cyber Essentials readiness checker

**Live site:** https://cyber-essentials-readiness.vercel.app

Answer 32 questions on the five NCSC Cyber Essentials controls and get a gap report ordered by priority, in plain English, which you can download as Markdown.

Built with React, TypeScript and [GOV.UK Frontend](https://frontend.design-system.service.gov.uk/) styles. It is an independent project, not an official assessment, and not affiliated with the NCSC, IASME or GOV.UK.

## Source

The questions are based on [Cyber Essentials: Requirements for IT Infrastructure v3.3 (April 2026)](https://www.ncsc.gov.uk/sites/default/files/2026-11/Cyber-Essentials-Requirements-for-IT-Infrastructure-v3-3.pdf), which is linked from the [NCSC Cyber Essentials overview](https://www.ncsc.gov.uk/cyberessentials/overview).

- Each question is a plain-English rewording of one requirement.
- The requirement itself is quoted from the document and shown with each gap, on the page and in the Markdown export. Where a list is shortened, the omitted text is marked `[...]`. List bullet markers are not included.
- Requirements the document says you **must** meet are treated as requirements. Four measures the document says you **should** follow, or calls not mandatory, are marked "recommended, not mandatory" and weigh less in the priority.

| Control | Questions |
| --- | ---: |
| 1. Firewalls | 7 |
| 2. Secure configuration | 8 |
| 3. Security update management | 5 |
| 4. User access control | 9 |
| 5. Malware protection | 3 |

## How it works

- Each question is answered **Yes**, **Partly**, **No**, **Not sure** or **Not applicable**. Every question must be answered before the report is shown.
- **Score**: each applicable question scores 1 for Yes, half for Partly and 0 for No or Not sure. The score is the percentage of points met, overall and for each control. Not applicable answers are left out.
- **Priority of gaps**:
  - High: a "must" requirement answered No.
  - Medium: a "must" requirement answered Partly or Not sure, or a recommended measure answered No.
  - Low: a recommended measure answered Partly or Not sure.
  - Within each priority, gaps follow the order of the controls in the requirements document.
- Each gap shows your answer, what to do, and the quoted requirement with a link to the document.
- **Export**: download the report as a Markdown file, copy it, or open it on the page.
- **Privacy**: the app runs fully in the browser and makes no requests to other sites. Answers are saved in the browser's local storage so you can come back later, and **Clear all answers** removes them.

## Accessibility

- Skip link, landmarks, one `h1`, and a `fieldset` with a `legend` for each question.
- GOV.UK error summary that takes focus when questions are unanswered, with links that move focus to the question. Each unanswered question shows "Select an answer". The page title starts with "Error:" when there are errors.
- After the report is shown, focus moves to the report heading. Progress is announced as questions are answered.
- Priorities use a text label ("High priority", "Medium priority", "Low priority"), not colour alone.
- On small screens the results table fits the screen width.

## Tech

React 19, TypeScript (strict), Vite 8, Vitest, Testing Library, axe-core, jsdom, ESLint 9, GitHub Actions CI (lint, typecheck, tests, build). GDS Transport is licensed for GOV.UK only, so the Arial fallback is used.

- `src/data/questions.ts`: the controls, questions, quoted requirements and fixes.
- `src/lib/report.ts`: scoring, priorities, the gap report and the Markdown export.
- `src/lib/storage.ts`: saving answers in the browser.
- `src/App.tsx`: the questionnaire and the report.

## Run it locally

Node 20.9 or newer.

```bash
git clone https://github.com/ottonielmorais2008-rgb/cyber-essentials-readiness.git
cd cyber-essentials-readiness
npm install
npm run dev
```

Scripts: `npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run typecheck`, `npm run lint`.

## Tests

`npm test` runs **45 tests** in 2 files, all passing when this README was written.

| File | Tests | Covers |
| --- | ---: | --- |
| `tests/report.test.ts` | 28 | The question data, priorities, scores, not applicable answers, gap order, per-control results, readiness text, the Markdown export and saving answers in the browser |
| `tests/app.test.tsx` | 17 | The page in jsdom: controls and questions, source link, progress, error summary and focus, the report and its order, Markdown export, not applicable, change and clear answers, saved answers, plus 4 axe-core checks (empty questionnaire, error summary, report with gaps, report with no gaps) |

Also run and passing: `tsc --noEmit`, `eslint .` and `vite build`.

### Live accessibility check

On 16 December 2026, axe-core 4.14.1 was run in headless Chrome against the deployed site, with the WCAG 2.0 and 2.1 A and AA rules and best-practice rules. **10 states, 0 violations and 0 items needing review:**

1. empty questionnaire
2. error summary, nothing answered
3. error summary, some questions unanswered
4. report, all Yes (no gaps)
5. report with high, medium and low gaps, all details open
6. report, all No
7. questionnaire after **Change answers**
8. cleared answers message
9. 375 px mobile screen, questionnaire
10. 375 px mobile screen, report with gaps and details open

The page made no requests to other sites during this run.

### Not yet tested

- Manual testing with a screen reader.
- Real phones and tablets, and browsers other than Chrome.
- Zoom, text spacing and forced-colours mode.
- Colour contrast in the unit tests (jsdom has no layout).
- The downloaded Markdown file opening correctly in Markdown editors.
- Whether the questions cover every requirement an assessor checks, including scope rules.
- Usability testing with real users.

## Licence

Source code: [MIT](LICENSE). Requirement text is quoted from the NCSC document, © Crown copyright. Styles follow GOV.UK Frontend (MIT).
