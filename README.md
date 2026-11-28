 <div align="center">

# RISK-TRACED CHECKOUT 2.0

### FULL QUALITY ENGINEERING INTELLIGENCE PLATFORM

**From Bug Detection to Release Confidence.**

An integrated platform that connects software risks, requirements, testing evidence, defect intelligence, and release decisions.

<br/>

<a href="#overview"><img src="https://img.shields.io/badge/PROJECT_OVERVIEW-0B251B?style=for-the-badge" /></a>
<a href="#quality-modules"><img src="https://img.shields.io/badge/QUALITY_MODULES-166534?style=for-the-badge" /></a>
<a href="#getting-started"><img src="https://img.shields.io/badge/GET_STARTED-059669?style=for-the-badge" /></a>

<br/><br/>

<img src="https://img.shields.io/badge/React-19-202020?style=flat-square&logo=react" />
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript" />
<img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite" />
<img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest" />
<img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright" />

</div>

---

<a id="overview"></a>

## 01. PROJECT OVERVIEW

Traditional testing focuses on identifying whether an application works. Risk-Traced Checkout 2.0 takes a broader approach by evaluating the quality, reliability, and release readiness of an application through interconnected engineering practices.

The platform transforms a simple e-commerce checkout into a comprehensive Quality Engineering ecosystem.

**Core philosophy**

`Risk Identification → Requirement Traceability → Test Validation → Evidence Analysis → Release Decision`

## 02. PLATFORM METRICS

<div align="center">

| 143 | 53 | 18 | 6/6 |
|:---:|:---:|:---:|:---:|
| Unit Tests | E2E Tests | Visual Baselines | Mutants Killed |

**100% Selected Mutation Score**

</div>

<sub>Recorded verification snapshot. Mutation results apply to six selected mutants.</sub>

## 03. QUALITY MODULES

<a id="quality-modules"></a>

| Module | Description |
|---|---|
| Risk Intelligence | Risk identification, scoring, and prioritization through a 5×5 matrix |
| Requirements Traceability | Requirement-to-risk-to-test-to-evidence mapping |
| Fault Injection | Controlled failure scenarios and validation |
| Mutation Testing | Evaluation of test effectiveness using selected code mutations |
| Accessibility Evaluation | Automated accessibility rule checks |
| Visual Regression | Pixel-level comparison across three viewport sizes |
| Defect Management | Defect lifecycle, retesting, and audit history |
| Quality Analytics | Evidence-backed quality metrics |
| Release Governance | Automated evaluation of 19 release criteria |
| Report Generation | Exportable JSON and standalone HTML reports |

## 04. RELEASE READINESS

<div align="center">

<img src="https://img.shields.io/badge/RELEASE_STATUS-READY_WITH_WARNINGS-D97706?style=for-the-badge" />

<br/><br/>

| Criteria | Result |
|---|---:|
| Total criteria | 19 |
| Passed | 18 |
| Warnings | 1 |
| Blockers | 0 |

</div>

The release gate evaluates test results, critical defects, mutation outcomes, visual baselines, file integrity, and accessibility considerations.

## 05. TECHNOLOGY STACK

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Build Tool | Vite |
| Unit Testing | Vitest |
| Browser Automation | Playwright |
| Styling | Custom CSS |
| Visual Validation | Custom PNG comparison engine |

## 06. PROJECT ARCHITECTURE

```text
src/
 ├── platform/
 │    ├── risk/
 │    ├── traceability/
 │    ├── faultInjection/
 │    ├── mutation/
 │    ├── accessibility/
 │    ├── visualRegression/
 │    ├── defects/
 │    ├── analytics/
 │    ├── releaseGate/
 │    └── reporting/
 │
 ├── App.tsx
 └── styles.css

tests/
 ├── unit/
 └── e2e/

evidence/
 └── baselines/

scripts/
```

## 07. GETTING STARTED

<a id="getting-started"></a>

**Clone the repository**

```bash
git clone <your-repository-url>
cd Risk-Traced-Checkout-2.0
```

**Install dependencies**

```bash
npm install
```

**Start development server**

```bash
npm run dev
```

**Build and verify**

```bash
npm run build
npx vitest run
npx playwright test
```

## 08. ENGINEERING TRANSPARENCY

<details>
<summary><strong>Testing scope and limitations</strong></summary>

- 143 unit tests and 53 end-to-end tests in the recorded verification snapshot.
- Six selected mutants killed, resulting in a 100% score for that selected set.
- 18 visual baselines across desktop, tablet, and mobile.
- Automated accessibility checks do not establish full WCAG certification.
- Some fault and mutation scenarios use isolated simulations.
- No production backend, database, or live payment gateway.
- Historical quality trends are not available from a single active session.

</details>

---

<div align="center">

## ENGINEERED FOR QUALITY. VALIDATED WITH EVIDENCE.

**RISK-TRACED CHECKOUT 2.0**

FyndHacks | SDET Intern Challenge

</div>
