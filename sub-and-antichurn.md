# SubAndAntiChurn.md
## Sentinel.ai — Subscriptions, Alerts, and Anti-Churn System

---

## 1. Subscription Plans

### Basic — $29.99 / month
**Target:** Small sites, early SaaS, e-commerce starters

**Features**
- ADA risk scans only
- Critical pages only (homepage, top traffic pages, forms)
- Max 50 pages per scan
- 2 scans per month
- No privacy risk detection
- No alerts
- No exports

**Intent**
- Entry-level risk visibility
- Designed to upsell to Pro

---

### Pro — $79.99 / month (Default / Highlighted)
**Target:** Revenue-generating SaaS and businesses

**Features**
- ADA + Privacy risk scans
- Critical + high-target pages
- Max 200 pages per scan
- 4 scans per month (weekly)
- Jurisdiction-based law mapping
- Risk score trends over time
- Exportable compliance reports (PDF)
- Email alerts on new risks

**Intent**
- Core plan
- Lowest churn
- “Set and forget” compliance monitoring

---

### Agency — $199 / month
**Target:** Agencies, consultants, dev shops

**Features**
- ADA + Privacy risk scans
- Up to 10 websites
- Max 500 pages per scan (per site)
- 10 scans per month
- Advanced dashboard
- More detailed, client-ready reports
- Team access
- Email alerts

**Intent**
- Workflow lock-in
- Multi-tenant usage
- Very low churn

---

### Enterprise — Custom Pricing
**Target:** Funded startups, regulated companies

**Features**
- Unlimited pages
- Continuous scheduled monitoring
- API access
- Audit logs
- SLA & priority support
- Optional integrations (CI/CD, webhooks)

---

## 2. Stripe & Billing Logic

### Billing Rules
- Default checkout = **Annual**
- Monthly available but de-emphasized
- Annual plans get 2 months free
- Plan limits enforced server-side (pages, scans)

### Free Scan (Pre-Paywall)
- 1 free scan per site
- Shows:
  - Overall compliance risk score
  - Applicable laws
- Blurs:
  - Exact violations
  - Page-level details
  - Fix instructions
- Clicking any detail → paywall

---

## 3. Scanning Model (IMPORTANT)

### No 24/7 Scanning
Sentinel **does not** scan continuously.

Instead:
- Scheduled rescans + change detection
- Cost-efficient and scalable

---

### Scan Cadence by Plan
- Basic → 2x per month
- Pro → Weekly
- Agency → 2–3x per week
- Enterprise → Custom

---

## 4. Baseline + Change Detection

### Baseline Scan (First Scan)
Store:
- URL list
- HTML/DOM hashes
- Detected scripts
- Forms & inputs
- Cookie behavior
- Risk findings

This becomes the comparison baseline.

---

### Change Detection (Lightweight)
On each scheduled scan:
- Compare:
  - Page hashes
  - Script diffs
  - New URLs
  - Form structure changes

If no meaningful change:
- Skip deep analysis
- No alert
- Low compute cost

If change detected:
- Run full ADA / privacy checks
- Update risk score
- Trigger alerts if thresholds crossed

---

## 5. Alerts System

### Alert Types

**ADA Alerts**
- New page missing alt text
- New form without labels
- Navigation structure regression
- Contrast issues introduced

**Privacy Alerts**
- New third-party script detected
- Cookies loading before consent
- New form collecting personal data
- Privacy policy text changed

---

### Alert Rules
- Alerts only sent when:
  - Risk score increases
  - New violation introduced
- No alerts for unchanged scans

---

### Delivery
- Email (initial MVP)
- In-dashboard notifications
- Frequency capped to avoid spam

---

## 6. Risk Score & Trends (Anti-Churn Core)

### Risk Score
- Single numeric score (0–100)
- Weighted by severity and law exposure

### Trends
- Track score over time
- Show:
  - Improvements
  - Regressions
  - “Days since last high-risk issue”

### Purpose
- Turns compliance into an ongoing metric
- Creates psychological lock-in

---

## 7. Anti-Churn Mechanics

### Key Strategies
1. Annual plans pushed by default
2. Alerts create passive value
3. Risk score trends discourage cancellation
4. Reports become shareable artifacts (investors, clients)
5. Messaging emphasizes ongoing risk, not one-time scans

---

## 8. Messaging Principles (Important)

Never say:
> “We monitor your site 24/7”

Always say:
> “Sentinel automatically rescans your site and alerts you when new compliance risks appear.”

---

## 9. Cancellation Friction (Soft, Ethical)

Before cancel:
- Show:
  - Current risk score
  - Last detected issues
  - Warning: “You’ll stop receiving alerts if you cancel”
- Offer:
  - Pause plan
  - Downgrade instead of cancel

---

## 10. Summary

Sentinel.ai subscriptions are designed to:
- Scale economically
- Encourage upgrades naturally
- Reduce churn via ongoing perceived risk
- Deliver value without constant user engagement

Compliance is positioned as **insurance**, not a checklist.

End of file.
