# Sentinel.ai — Product Requirements Document (PRD)

## 1. Product Overview

**Product Name:** Sentinel.ai
**Tagline:** Automated Legal & Accessibility Risk Intelligence for Websites

**One‑line Description:**
Sentinel.ai scans websites and compares observable technical signals against applicable privacy and accessibility laws to surface *potential legal risk indicators* and remediation steps.

**Positioning:**
Sentinel.ai is **not a law firm** and does **not provide legal advice**. It is a **risk‑intelligence and compliance‑monitoring SaaS** designed for founders, SMBs, agencies, and startups who want early visibility into legal exposure.

---

## 2. Target Users & Customers

### Primary Users

* SMB founders
* Startup founders
* Marketing & web agencies
* Product managers

### Secondary Users

* In‑house ops / compliance managers
* Freelance developers building sites for clients

### User Pain Points

* Fear of lawsuits (ADA, privacy)
* Uncertainty about which laws apply
* No affordable way to monitor compliance continuously
* Lawyers are expensive and slow

---

## 3. Core Value Proposition

Sentinel.ai provides:

* **Jurisdiction‑aware legal risk scanning**
* **Law‑mapped findings (not generic checklists)**
* **Clear, actionable remediation guidance**
* **Ongoing monitoring at a fraction of legal costs**

---

## 4. Legal & Compliance Philosophy (Critical)

### What Sentinel.ai *Does*

* Identifies *potential risk indicators* based on observable signals
* Maps findings to **specific laws and legal frameworks**
* Explains *why* something may be risky

### What Sentinel.ai *Does Not Do*

* Does not declare legal violations
* Does not certify compliance
* Does not replace a licensed attorney

### Mandatory Disclaimer (Global)

> "Sentinel.ai provides automated risk indicators for informational purposes only and does not constitute legal advice or a guarantee of compliance."

---

## 5. Supported Legal Frameworks (V1)

### United States

* CalOPPA (California Online Privacy Protection Act)
* ADA (Americans with Disabilities Act) — WCAG‑based risk indicators
* COPPA (Children’s Online Privacy Protection Act) — conditional

### European Union

* GDPR (General Data Protection Regulation)
* ePrivacy / Cookie Consent Requirements

### Framework Strategy

Each law is broken into **machine‑checkable requirements** mapped to observable website behavior.

---

## 6. Jurisdiction Determination Logic

### Inputs

1. User‑selected company location (required)
2. Website signals:

   * TLD (.eu, .uk, .com)
   * Language detection
   * Address/footer info

### Output

* List of applicable laws
* Confidence level per jurisdiction

User override is always allowed.

---

## 7. Scanning Engine (How It Works)

### Step 1: Crawl

* Homepage
* Privacy policy page
* Terms page
* Contact page
* Forms & key interaction pages

### Step 2: Data Extraction

* DOM structure
* Forms and inputs
* Images, buttons, headings
* Cookies and scripts
* HTTP headers

### Step 3: Rule Matching

* Scan results compared against legal rule definitions
* Findings categorized by law and severity

---

## 8. Rule Engine Design

### Rule Structure (Abstract)

* Law name
* Requirement description
* Observable condition
* Severity (Low / Medium / High)
* Explanation
* Recommended remediation

### Example

**Law:** GDPR
**Requirement:** Consent before non‑essential cookies
**Scan Result:** Tracking scripts fire before consent
**Finding:** Potential GDPR risk indicator

---

## 9. Risk Scoring Model

* Each failed rule adds weighted risk points
* Severity weights:

  * Low = 1
  * Medium = 3
  * High = 5

### Risk Levels

* **Low Risk:** 0–5
* **Moderate Risk:** 6–15
* **High Risk:** 16+

---

## 10. Report Output

### Report Sections

1. Executive Summary
2. Applicable Laws
3. Privacy Risk Indicators
4. Accessibility Risk Indicators
5. Detailed Findings (per law)
6. Remediation Checklist
7. Disclaimer

### Export Options

* Web dashboard
* PDF download
* Email delivery

---

## 11. UI / UX Design

### Design Principles

* Trustworthy
* Minimalist
* Legal‑inspired (without being intimidating)

### Visual Style

* Color palette: Navy, charcoal, off‑white, subtle gold accents
* Typography: Serif headers (legal feel), modern sans‑serif body
* Icons: Checkmarks, warning triangles, document icons

### Key Screens

1. Landing Page
2. Scan Input Page
3. Scanning Progress View
4. Risk Summary Dashboard
5. Detailed Law‑Mapped Report
6. Billing & Account Settings

---

## 12. Authentication & User Accounts

### Auth

* Email + password
* OAuth (Google)

### User Roles (Future)

* Owner
* Team member

---

## 13. Payments & Stripe Integration

### Plans

**Free**

* 1 scan
* Limited findings

**Pro — $49/month**

* Full report
* PDF export
* Monthly scans

**Agency — $149/month**

* Multiple domains
* Client‑branded reports
* Priority scans

### Stripe Features

* Subscriptions
* Webhooks
* Proration
* Customer portal

---

## 14. Backend Architecture

### Frontend

* Next.js
* Tailwind CSS

### Backend

* Node.js
* Playwright (headless browser)
* Cheerio (DOM parsing)
* Rule engine service

### Infrastructure

* Vercel (frontend)
* Fly.io / Railway (scanner)
* Redis (scan queue)
* PostgreSQL (users, scans, findings)

---

## 15. Database Models (High‑Level)

* User
* Subscription
* Website
* Scan
* Finding
* Law
* Rule

---

## 16. Security & Privacy

* HTTPS only
* No storage of sensitive form submissions
* Scans limited to public pages
* GDPR‑compliant data handling

---

## 17. Monitoring & Logging

* Scan success/failure logs
* Stripe webhook logs
* Error monitoring (Sentry)

---

## 18. MVP Scope

### Included

* US + EU laws
* Privacy + accessibility
* PDF reports
* Stripe billing

### Excluded

* Legal consultation
* Manual audits
* Mobile app scanning

---

## 19. Future Roadmap

* Mobile app accessibility scanning
* CCPA/CPRA thresholds
* White‑label for agencies
* Lawyer marketplace referrals
* API access

---

## 20. Success Metrics

* Conversion rate from free → paid
* Monthly active scans
* Churn rate
* Average findings per scan

---

## 21. Final Notes

Sentinel.ai is designed to become **infrastructure for legal risk awareness**, not a compliance checkbox tool. Its strength lies in *clarity, jurisdictional intelligence, and continuous monitoring*.
