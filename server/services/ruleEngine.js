const pool = require('../db/connection');
const trackerDatabase = require('./trackerDatabase');
const CookieClassifier = require('./cookieClassifier');
const ConsentValidator = require('./consentValidator');

class RuleEngine {
  constructor() {
    this.cookieClassifier = new CookieClassifier();
    this.consentValidator = new ConsentValidator();
  }
  async evaluateRules(scanData, applicableLaws) {
    const findings = [];
    const lawCodes = applicableLaws.map(law => law.code);

    // Get all rules for applicable laws
    const rulesResult = await pool.query(
      `SELECT r.*, l.code as law_code, l.name as law_name 
       FROM rules r 
       JOIN laws l ON r.law_id = l.id 
       WHERE l.code = ANY($1)`,
      [lawCodes]
    );

    const rules = rulesResult.rows;

    for (const rule of rules) {
      const ruleFindings = await this.evaluateRule(rule, scanData);
      if (ruleFindings && ruleFindings.length > 0) {
        findings.push(...ruleFindings);
      } else if (ruleFindings && !Array.isArray(ruleFindings)) {
        // Backward compatibility: single finding
        findings.push(ruleFindings);
      }
    }

    return findings;
  }

  async evaluateRule(rule, scanData) {
    switch (rule.code) {
      // GDPR Rules
      case 'GDPR_COOKIE_CONSENT':
        return this.checkCookieConsentWithPages(rule, scanData);

      case 'GDPR_PRIVACY_POLICY':
        return this.checkPrivacyPolicyWithPages(rule, scanData);

      case 'GDPR_DATA_RIGHTS':
        return this.checkDataRightsWithPages(rule, scanData);

      // ePrivacy Rules
      case 'EPRIVACY_COOKIE_BANNER':
        return this.checkCookieBannerWithPages(rule, scanData);

      // ADA Rules
      case 'ADA_ALT_TEXT':
        return this.checkAltTextWithPages(rule, scanData);

      case 'ADA_FORM_LABELS':
        return this.checkFormLabelsWithPages(rule, scanData);

      case 'ADA_HEADING_STRUCTURE':
        return this.checkHeadingStructureWithPages(rule, scanData);

      case 'ADA_KEYBOARD_NAVIGATION':
        return this.checkKeyboardNavigationWithPages(rule, scanData);

      case 'ADA_COLOR_CONTRAST':
        return this.checkColorContrastWithPages(rule, scanData);

      case 'ADA_LINK_TEXT':
        return this.checkLinkTextWithPages(rule, scanData);

      case 'ADA_LANG_ATTRIBUTE':
        return this.checkLangAttributeWithPages(rule, scanData);

      case 'ADA_LANDMARKS':
        return this.checkLandmarksWithPages(rule, scanData);

      case 'ADA_FOCUS_VISIBLE':
        return this.checkFocusVisibleWithPages(rule, scanData);

      case 'ADA_SKIP_NAV':
        return this.checkSkipNavWithPages(rule, scanData);

      // New Enhanced ADA Rules (using axe-core data)
      case 'ADA_MEDIA_CAPTIONS':
        return this.checkMediaCaptionsWithPages(rule, scanData);

      case 'ADA_TOUCH_TARGETS':
        return this.checkTouchTargetsWithPages(rule, scanData);

      case 'ADA_ARIA_VALID':
        return this.checkAriaValidWithPages(rule, scanData);

      case 'ADA_FOCUS_ORDER':
        return this.checkFocusOrderWithPages(rule, scanData);

      case 'ADA_COLOR_CONTRAST_ACTUAL':
        return this.checkColorContrastActualWithPages(rule, scanData);

      // CalOPPA Rules
      case 'CALOPPA_PRIVACY_POLICY':
        return this.checkCalOPPAPrivacyPolicyWithPages(rule, scanData);

      case 'CALOPPA_POLICY_CONTENT':
        return this.checkCalOPPAContentWithPages(rule, scanData);

      // COPPA Rules
      case 'COPPA_AGE_VERIFICATION':
        return this.checkCOPPAAgeVerificationWithPages(rule, scanData);

      // CCPA Rules
      case 'CCPA_DO_NOT_SELL':
        return this.checkCCPADoNotSellWithPages(rule, scanData);

      case 'CCPA_PRIVACY_RIGHTS':
        return this.checkCCPAPrivacyRightsWithPages(rule, scanData);

      default:
        return null;
    }
  }

  // GDPR Checks with page tracking - ENHANCED with proper tracker detection
  checkCookieConsentWithPages(rule, scanData) {
    const findings = [];
    const trackingScripts = this.findTrackingScriptsByPage(scanData);
    const nonEssentialCookies = this.getNonEssentialCookies(scanData);
    const allTrackers = this.findTrackingScripts(scanData);
    
    // Use detected trackers from network requests for most accurate detection
    const networkTrackers = scanData.trackers || [];
    const hasAnyTracking = networkTrackers.length > 0 || allTrackers.length > 0 || nonEssentialCookies.length > 0;
    
    // Check if there's a proper consent banner that blocks trackers
    const hasCompliantConsentBanner = this.hasCompliantConsentBanner(scanData);

    // If we found trackers loaded before consent (which is the default state we scan), create findings
    if (hasAnyTracking && !hasCompliantConsentBanner) {
      const homepage = this.findHomepage(scanData);
      
      // Create detailed tracker list
      const trackerDetails = [];
      
      // Add network-detected trackers (most accurate)
      for (const tracker of networkTrackers) {
        trackerDetails.push({
          name: tracker.name || tracker.domain,
          category: tracker.category,
          url: tracker.url,
        });
      }
      
      // Add script-detected trackers
      for (const tracker of allTrackers) {
        const exists = trackerDetails.some(t => t.name === tracker.name || t.url === tracker.src);
        if (!exists) {
          trackerDetails.push({
            name: tracker.name,
            category: tracker.category,
            url: tracker.src,
          });
        }
      }
      
      // Group trackers by category for clear reporting
      const trackersByCategory = {};
      for (const tracker of trackerDetails) {
        const cat = tracker.category || 'Unknown';
        if (!trackersByCategory[cat]) trackersByCategory[cat] = [];
        trackersByCategory[cat].push(tracker.name);
      }
      
      const trackerSummary = Object.entries(trackersByCategory)
        .map(([cat, names]) => `${cat}: ${names.join(', ')}`)
        .join('; ');
      
      // Advertising trackers get high severity, analytics get medium
      const hasAdvertising = trackersByCategory['Advertising'] && trackersByCategory['Advertising'].length > 0;
      const effectiveSeverity = hasAdvertising ? 'high' : rule.severity;
      
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: effectiveSeverity,
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `GDPR Cookie Consent Violation: This website loads ${trackerDetails.length} tracking script(s) and sets ${nonEssentialCookies.length} non-essential cookie(s) before obtaining user consent. Detected: ${trackerSummary}. Under GDPR Article 7 and ePrivacy Directive, explicit consent must be obtained BEFORE any non-essential tracking technologies are deployed. This creates significant legal exposure for users from the EU/EEA.`,
        evidence: {
          page_url: homepage?.url || scanData.url,
          total_trackers: trackerDetails.length,
          trackers_by_category: trackersByCategory,
          tracker_details: trackerDetails.slice(0, 10), // Top 10 for evidence
          non_essential_cookies: nonEssentialCookies.length,
          cookie_categories: scanData.cookieAnalysis?.summary || {},
          has_consent_banner: false,
          third_party_domains: (scanData.thirdPartyDomains || []).length,
        },
        remediation: `URGENT: Implement a compliant cookie consent mechanism immediately. Steps: (1) Install a consent management platform (CMP) like Cookiebot, OneTrust, or Osano. (2) Configure all tracking scripts to load ONLY after consent is given. (3) Use Google Consent Mode for Google services. (4) Ensure the banner has equal-prominence Accept and Reject buttons. (5) Provide granular category controls (Analytics, Marketing, Functional). (6) Block all non-essential cookies until explicit consent. (7) Keep consent records for auditing.`,
      });
      
      // Add separate findings for each high-severity tracker category
      if (hasAdvertising) {
        const adTrackers = trackersByCategory['Advertising'];
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'high',
          finding_type: 'privacy',
          page_url: homepage?.url || scanData.url,
          description: `GDPR High-Risk: ${adTrackers.length} advertising/retargeting tracker(s) detected loading without consent: ${adTrackers.join(', ')}. Advertising trackers collect personal data for cross-site tracking and behavioral profiling, which is explicitly prohibited without explicit consent under GDPR. This poses the highest GDPR compliance risk.`,
          evidence: {
            advertising_trackers: adTrackers,
            loaded_before_consent: true,
          },
          remediation: `Block advertising trackers until explicit consent: (1) Remove or conditionally load Facebook Pixel, Google Ads, LinkedIn Insight, etc. (2) Use a tag manager with consent mode. (3) Configure "consent denied" as the default state. (4) Only fire ad tags after positive consent action.`,
        });
      }
    }

    // Also check individual pages for page-specific trackers
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const pageScripts = trackingScripts[pageUrl] || [];
      
      // Skip if no trackers on this page or already covered by main finding
      if (pageScripts.length === 0) continue;
      
      const hasConsentBanner = this.hasConsentBannerOnPage(page);
      
      // Only create page-specific finding if this page has unique trackers not on homepage
      if (!hasConsentBanner && pageUrl !== scanData.url) {
        const scriptNames = pageScripts.map(s => s.name || s.src).slice(0, 5).join(', ');
        const categories = [...new Set(pageScripts.map(s => s.category))].filter(Boolean);
        
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: categories.includes('Advertising') ? 'high' : 'medium',
          finding_type: 'privacy',
          page_url: page.url || pageUrl,
          description: `GDPR Cookie Consent Required on Page: This page loads ${pageScripts.length} tracking script(s) (${scriptNames}) without consent. Categories: ${categories.join(', ') || 'Various'}. Each page loading trackers must obtain consent before tracking begins.`,
          evidence: {
            page_url: page.url || pageUrl,
            tracking_scripts: pageScripts.slice(0, 5),
            categories: categories,
            has_consent_banner: false,
          },
          remediation: `Ensure consent banner appears on this page before trackers load. If using a CMP, verify it's active on all pages and blocking scripts until consent is given.`,
        });
      }
    }

    return findings;
  }
  
  // Check for a compliant consent banner (not just any cookie text)
  hasCompliantConsentBanner(scanData) {
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      const scripts = page.scripts || [];
      
      // Check for known CMPs (consent management platforms)
      const cmpPatterns = [
        /onetrust|optanon/i,
        /cookiebot|cybot/i,
        /truste|trustarc/i,
        /cookieyes|cookie-law-info/i,
        /osano/i,
        /quantcast|__cmp/i,
        /didomi/i,
        /usercentrics/i,
        /complianz|cmplz/i,
        /klaro/i,
        /iubenda/i,
      ];
      
      // Check scripts for CMP
      for (const script of scripts) {
        const src = (script.src || '').toLowerCase();
        for (const pattern of cmpPatterns) {
          if (pattern.test(src)) {
            // Found a CMP - but still need to verify it has reject option
            const hasRejectOption = html.includes('reject') || 
                                   html.includes('decline') ||
                                   html.includes('deny') ||
                                   html.includes('refuse') ||
                                   html.includes('necessary only') ||
                                   html.includes('essential only');
            return hasRejectOption;
          }
        }
      }
      
      // Check HTML for CMP indicators
      for (const pattern of cmpPatterns) {
        if (pattern.test(html)) {
          const hasRejectOption = html.includes('reject') || 
                                 html.includes('decline') ||
                                 html.includes('necessary only');
          return hasRejectOption;
        }
      }
    }
    
    return false;
  }

  checkPrivacyPolicyWithPages(rule, scanData) {
    const findings = [];
    const hasPrivacyPage = !!this.findPrivacyPage(scanData);
    const hasPrivacyLink = this.hasPrivacyLink(scanData);

    if (!hasPrivacyPage && !hasPrivacyLink) {
      const homepage = this.findHomepage(scanData);
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: rule.severity,
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `GDPR Privacy Policy Required: No privacy policy page or privacy policy link found on the website. Under GDPR Article 13, websites that collect personal data must provide users with clear information about data processing, including what data is collected, how it's used, who has access, and users' rights. This applies to all pages that collect any personal information, including contact forms, newsletter signups, or account registrations.`,
        evidence: {
          pages_scanned: Object.keys(scanData.pages || {}),
          has_privacy_page: false,
          has_privacy_link: false,
        },
        remediation: `Create a comprehensive privacy policy page that includes: (1) contact information for the data controller, (2) types of personal data collected, (3) legal basis for processing, (4) purpose of data processing, (5) data retention periods, (6) third-party sharing details, (7) user rights (access, rectification, erasure, portability, objection), (8) right to lodge a complaint with a supervisory authority, (9) information about cookies and tracking. Add a clearly visible link to this policy in the footer of every page.`,
      });
    }

    return findings;
  }

  checkDataRightsWithPages(rule, scanData) {
    const findings = [];
    const privacyPage = this.findPrivacyPage(scanData);
    
    if (!privacyPage) {
      return findings; // Already handled by privacy policy check
    }

    const text = (privacyPage.html || '').toLowerCase();
    const requiredTerms = ['right', 'access', 'delete', 'data', 'gdpr', 'erasure', 'rectification', 'portability'];
    const foundTerms = requiredTerms.filter(term => text.includes(term));
    
    if (foundTerms.length < 3) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: rule.severity,
        finding_type: 'privacy',
        page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
        description: `GDPR Data Subject Rights Missing: The privacy policy at ${privacyPage.url || 'privacy page'} does not adequately explain users' data subject rights under GDPR Articles 15-22. Users must be informed about their rights to access, rectification, erasure, data portability, and objection to processing. Missing or incomplete information about these rights creates compliance risk and may result in complaints or regulatory action.`,
        evidence: {
          page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
          required_terms_mentioned: foundTerms,
          missing_terms: requiredTerms.filter(t => !foundTerms.includes(t)),
        },
        remediation: `Update your privacy policy to explicitly detail all GDPR data subject rights: (1) Right of Access (Article 15) - users can request copies of their data, (2) Right to Rectification (Article 16) - users can correct inaccurate data, (3) Right to Erasure (Article 17) - users can request deletion, (4) Right to Restrict Processing (Article 18), (5) Right to Data Portability (Article 20) - users can receive their data in a portable format, (6) Right to Object (Article 21) - users can object to certain types of processing, (7) Rights related to automated decision-making. Include clear instructions on how users can exercise these rights and contact information for data protection requests.`,
      });
    }

    return findings;
  }

  // ePrivacy Checks with page tracking - ENHANCED
  checkCookieBannerWithPages(rule, scanData) {
    const findings = [];
    const allTrackers = this.findTrackingScripts(scanData);
    const nonEssentialCookies = this.getNonEssentialCookies(scanData);
    const hasAnyTracking = allTrackers.length > 0 || nonEssentialCookies.length > 0;
    const hasCompliantBanner = this.hasCompliantConsentBanner(scanData);
    
    // Main ePrivacy violation - tracking without consent
    if (hasAnyTracking && !hasCompliantBanner) {
      const homepage = this.findHomepage(scanData);
      
      // Categorize trackers
      const categories = {};
      for (const tracker of allTrackers) {
        const cat = tracker.category || 'Unknown';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(tracker.name || tracker.src);
      }
      
      const cookieCategories = scanData.cookieAnalysis?.summary || {};
      
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: 'high',
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `ePrivacy Directive Violation (Cookie Law): This website stores ${nonEssentialCookies.length} non-essential cookies and loads ${allTrackers.length} tracking technologies without first obtaining user consent. Under Article 5(3) of the ePrivacy Directive, storing information on a user's device requires prior informed consent, with few exceptions for strictly necessary services. This creates compliance risk across the EU.`,
        evidence: {
          page_url: homepage?.url || scanData.url,
          tracking_technologies: allTrackers.length,
          tracker_categories: categories,
          non_essential_cookies: nonEssentialCookies.length,
          cookie_breakdown: cookieCategories,
          has_compliant_banner: false,
        },
        remediation: `Implement ePrivacy-compliant consent mechanism: (1) Deploy a cookie consent banner BEFORE any non-essential cookies are set. (2) Use opt-in model - do not assume consent from browsing. (3) Do NOT use pre-checked boxes. (4) Provide equally prominent "Accept" and "Reject" buttons. (5) Allow granular control by cookie category. (6) Enable users to withdraw consent easily. (7) Document and store consent records. (8) Use conditional script loading or Google Consent Mode.`,
      });
      
      // Check for fingerprinting (extra serious under ePrivacy)
      if (categories['Fingerprinting'] && categories['Fingerprinting'].length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'high',
          finding_type: 'privacy',
          page_url: homepage?.url || scanData.url,
          description: `ePrivacy: Browser Fingerprinting Detected: ${categories['Fingerprinting'].length} fingerprinting technology/technologies detected (${categories['Fingerprinting'].join(', ')}). Browser fingerprinting collects device characteristics to uniquely identify users without cookies, and is subject to the same consent requirements under ePrivacy. This is particularly invasive as users cannot easily opt out.`,
          evidence: {
            fingerprinting_technologies: categories['Fingerprinting'],
          },
          remediation: `Browser fingerprinting for non-essential purposes requires explicit consent. (1) Disclose fingerprinting in your privacy policy. (2) Include fingerprinting in your consent mechanism. (3) Only enable fingerprinting after consent. (4) Consider alternatives that are less privacy-invasive.`,
        });
      }
    }

    return findings;
  }

  hasConsentBanner(scanData) {
    // Use the comprehensive check
    return this.hasCompliantConsentBanner(scanData) || this.hasAnyConsentBannerAttempt(scanData);
  }
  
  hasAnyConsentBannerAttempt(scanData) {
    // Check for any consent banner attempt (even if not fully compliant)
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      if (this.hasConsentBannerOnPage(page)) {
        return true;
      }
    }
    return false;
  }

  // ADA Checks with page tracking
  checkAltTextWithPages(rule, scanData) {
    const findings = [];
    
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const imagesWithoutAlt = (page.images || []).filter(img => !img.alt || img.alt.trim() === '');
      
      if (imagesWithoutAlt.length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Alt Text: This page (${page.url || pageUrl}) contains ${imagesWithoutAlt.length} image(s) without alternative text descriptions. Under ADA Title III and WCAG 2.1 Level A (Success Criterion 1.1.1), all images must have alt text so screen reader users can understand the content. Images without alt text create accessibility barriers and legal risk, as websites must be accessible to people with disabilities.`,
          evidence: {
            page_url: page.url || pageUrl,
            images_without_alt: imagesWithoutAlt.length,
            image_details: imagesWithoutAlt.map(img => ({
              src: img.src,
              missing_alt: true,
            })),
          },
          remediation: `Add descriptive alt text to all images on this page. Alt text should: (1) be concise (usually under 125 characters), (2) describe the image's purpose and content, (3) not include phrases like "image of" or "picture of", (4) be left empty (alt="") only for purely decorative images. For complex images like charts or graphs, provide a text alternative nearby or use longdesc. Ensure all functional images (links, buttons) have meaningful alt text that describes their function.`,
        });
      }
    }

    return findings;
  }

  checkFormLabelsWithPages(rule, scanData) {
    const findings = [];
    
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const formsWithoutLabels = [];
      
      (page.forms || []).forEach((form, formIndex) => {
        form.inputs.forEach((input, inputIndex) => {
          if (!input.label && input.type !== 'hidden' && input.type !== 'submit' && input.type !== 'button') {
            formsWithoutLabels.push({
              formIndex,
              inputIndex,
              inputType: input.type,
              inputName: input.name || input.id || 'unnamed',
            });
          }
        });
      });
      
      if (formsWithoutLabels.length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Form Labels: This page (${page.url || pageUrl}) contains form input fields without associated labels. Under ADA Title III and WCAG 2.1 Level A (Success Criterion 1.3.1 and 3.3.2), all form inputs must have visible labels so users can understand what information is requested. Inputs without labels are inaccessible to screen reader users and create legal compliance risk.`,
          evidence: {
            page_url: page.url || pageUrl,
            unlabeled_inputs: formsWithoutLabels.length,
            input_details: formsWithoutLabels,
          },
          remediation: `Add proper labels to all form inputs on this page. Use one of these methods: (1) Explicit labels using <label for="inputId">Label Text</label>, (2) Implicit labels wrapping the input, (3) aria-label for inputs where a visible label isn't appropriate, (4) aria-labelledby to reference existing text. Ensure labels are visible, clear, and accurately describe the required input. For required fields, indicate this in the label or with aria-required. Place labels above or to the left of inputs for consistency.`,
        });
      }
    }

    return findings;
  }

  checkHeadingStructureWithPages(rule, scanData) {
    const findings = [];
    
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const headings = page.headings || [];
      
      if (headings.length === 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'low',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Heading Structure: This page (${page.url || pageUrl}) does not use heading elements (h1-h6) to structure content. Headings help screen reader users navigate pages and understand content hierarchy. While not a critical violation, proper heading structure improves accessibility and helps users understand page organization.`,
          evidence: {
            page_url: page.url || pageUrl,
            headings_found: 0,
          },
          remediation: `Add proper heading hierarchy to structure the page content. Use h1 for the main page title (one per page), h2 for major sections, h3 for subsections, and so on. Don't skip heading levels (e.g., don't go from h1 to h3). Headings should be semantic and describe the content they introduce, not used for styling. Use CSS for visual appearance instead of choosing heading levels based on size.`,
        });
        continue;
      }

      // Check for h1
      const hasH1 = headings.some(h => h.level === 1);
      if (!hasH1) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'medium',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing H1 Heading: This page (${page.url || pageUrl}) does not have an h1 heading element. Under WCAG 2.1 best practices, each page should have exactly one h1 that describes the main content or purpose of the page. The h1 helps screen reader users quickly understand the page topic and navigate efficiently.`,
          evidence: {
            page_url: page.url || pageUrl,
            headings_found: headings.length,
            heading_levels: headings.map(h => h.level),
          },
          remediation: `Add a single h1 heading at the top of the main content area that clearly describes the page's purpose or main topic. Ensure the h1 is meaningful and accurately represents the page content. The h1 should typically match or closely relate to the page title for consistency.`,
        });
      }

      // Check for proper hierarchy
      let previousLevel = 0;
      let levelSkipped = false;
      for (const heading of headings.sort((a, b) => {
        // Sort by position in document if available, otherwise by level
        return (a.position || 0) - (b.position || 0);
      })) {
        if (heading.level > previousLevel + 1 && previousLevel > 0) {
          levelSkipped = true;
          break;
        }
        previousLevel = heading.level;
      }

      if (levelSkipped) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'low',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Heading Hierarchy Issue: This page (${page.url || pageUrl}) skips heading levels (e.g., jumps from h2 to h4 without h3). While not a WCAG failure, skipping levels can confuse screen reader users who rely on heading structure to understand content hierarchy and navigate efficiently.`,
          evidence: {
            page_url: page.url || pageUrl,
            heading_levels: headings.map(h => h.level).sort(),
          },
          remediation: `Restructure headings to follow a logical hierarchy without skipping levels. Each heading level should represent a subsection of the previous level. If you need to skip a visual level, use CSS to style headings differently while maintaining semantic structure. For example, if you want h3 to look like h2 visually, keep it as h3 in HTML but style it with CSS.`,
        });
      }
    }

    return findings;
  }

  checkKeyboardNavigationWithPages(rule, scanData) {
    const findings = [];
    // This is a basic check - full keyboard navigation requires manual testing
    // We'll flag pages with interactive elements for manual review
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const forms = page.forms || [];
      const interactiveCount = forms.length + (page.links?.length || 0);
      
      if (interactiveCount > 0) {
        // Just note for manual review - no automatic failure
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'low',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Keyboard Navigation Review Needed: This page (${page.url || pageUrl}) contains interactive elements (${interactiveCount} forms/links). Keyboard navigation should be tested manually to ensure all functionality is accessible via keyboard only, without requiring a mouse. Users who cannot use a mouse rely on keyboard navigation (Tab, Enter, Arrow keys) to interact with websites.`,
          evidence: {
            page_url: page.url || pageUrl,
            interactive_elements: interactiveCount,
            forms: forms.length,
            links: page.links?.length || 0,
          },
          remediation: `Test keyboard navigation on this page: (1) Tab through all interactive elements in logical order, (2) Ensure focus indicators are visible, (3) Verify all actions can be performed with Enter/Space keys, (4) Check that focus doesn't get trapped in modals or widgets, (5) Ensure keyboard shortcuts don't conflict with browser shortcuts, (6) Test dropdown menus and custom controls with keyboard. If issues are found, fix them or provide keyboard alternatives.`,
        });
      }
    }

    return findings;
  }

  checkColorContrastWithPages(rule, scanData) {
    const findings = [];
    // Color contrast requires visual analysis - flag all pages for manual review
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: 'medium',
        finding_type: 'accessibility',
        page_url: page.url || pageUrl,
        description: `ADA/WCAG Color Contrast Review Required: This page (${page.url || pageUrl}) requires manual visual testing to verify color contrast meets WCAG 2.1 standards. Text must have sufficient contrast against backgrounds for users with low vision or color blindness. Normal text requires 4.5:1 contrast ratio (Level AA), large text requires 3:1, and UI components require 3:1.`,
        evidence: {
          page_url: page.url || pageUrl,
          note: 'Color contrast cannot be automatically detected - manual testing required',
        },
        remediation: `Test color contrast using tools like WebAIM Contrast Checker, axe DevTools, or browser extensions. Verify: (1) All body text meets 4.5:1 contrast ratio against background, (2) Large text (18pt+ or 14pt+ bold) meets 3:1 ratio, (3) UI components and their states (hover, focus, disabled) meet 3:1 ratio, (4) Icons and graphical objects meet 3:1 ratio. Fix any failing elements by adjusting colors, adding borders, or changing background colors. Don't rely on color alone to convey information.`,
      });
    }

    return findings;
  }

  // New Enhanced ADA Checks
  checkLinkTextWithPages(rule, scanData) {
    const findings = [];
    const vagueLinkPatterns = [
      'click here',
      'read more',
      'learn more',
      'more',
      'here',
      'link',
      'this link',
      'more info',
      'details',
      'info',
    ];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const links = page.links || [];
      
      const vagueLinks = links.filter(link => {
        const text = (link.text || '').toLowerCase().trim();
        return vagueLinkPatterns.some(pattern => text === pattern || text === pattern + '...');
      });

      if (vagueLinks.length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Non-Descriptive Link Text: This page (${page.url || pageUrl}) contains ${vagueLinks.length} link(s) with vague or non-descriptive text like "click here", "read more", or "learn more". Screen reader users often navigate by links alone, and these generic phrases provide no context about where the link leads.`,
          evidence: {
            page_url: page.url || pageUrl,
            vague_links_count: vagueLinks.length,
            examples: vagueLinks.slice(0, 5).map(l => ({ text: l.text, href: l.href })),
          },
          remediation: `Replace generic link text with descriptive text that explains the link's destination or purpose. For example: instead of "Click here to view our plans", use "View our pricing plans". If using "Read more", add context like "Read more about accessibility compliance". For icon-only links, use aria-label to provide an accessible name.`,
        });
      }
    }

    return findings;
  }

  checkLangAttributeWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = page.html || '';
      
      // Check if lang attribute exists on html element
      const hasLangAttr = /<html[^>]*\slang\s*=\s*["'][^"']+["']/i.test(html);

      if (!hasLangAttr) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Language Attribute: This page (${page.url || pageUrl}) does not specify the page language using the lang attribute on the <html> element. Screen readers use this attribute to pronounce content correctly. Without it, screen readers may use incorrect pronunciation rules, making content difficult to understand.`,
          evidence: {
            page_url: page.url || pageUrl,
            has_lang_attribute: false,
          },
          remediation: `Add the lang attribute to the <html> element with the appropriate language code. For English: <html lang="en">. For other languages, use the correct ISO 639-1 code (e.g., "es" for Spanish, "fr" for French, "de" for German). If the page contains content in multiple languages, use the lang attribute on specific elements to indicate language changes.`,
        });
      }
    }

    return findings;
  }

  checkLandmarksWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      
      // Check for semantic landmarks
      const hasMain = /<main[^>]*>|role\s*=\s*["']main["']/i.test(html);
      const hasNav = /<nav[^>]*>|role\s*=\s*["']navigation["']/i.test(html);
      const hasHeader = /<header[^>]*>|role\s*=\s*["']banner["']/i.test(html);
      const hasFooter = /<footer[^>]*>|role\s*=\s*["']contentinfo["']/i.test(html);

      const missingLandmarks = [];
      if (!hasMain) missingLandmarks.push('main');
      if (!hasNav) missingLandmarks.push('navigation');
      if (!hasHeader) missingLandmarks.push('banner/header');

      if (missingLandmarks.length >= 2) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Landmark Regions: This page (${page.url || pageUrl}) is missing important ARIA landmark regions: ${missingLandmarks.join(', ')}. Landmarks help screen reader users quickly navigate to different sections of the page without having to tab through all content.`,
          evidence: {
            page_url: page.url || pageUrl,
            missing_landmarks: missingLandmarks,
            has_main: hasMain,
            has_nav: hasNav,
            has_header: hasHeader,
            has_footer: hasFooter,
          },
          remediation: `Add HTML5 semantic elements to define page regions: (1) Use <main> for the primary content area, (2) Use <nav> for navigation menus, (3) Use <header> for page headers/banners, (4) Use <footer> for page footer information. Alternatively, use ARIA role attributes (role="main", role="navigation", role="banner", role="contentinfo") on generic elements.`,
        });
      }
    }

    return findings;
  }

  checkFocusVisibleWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = page.html || '';
      
      // Check for CSS that removes focus outlines
      const hasOutlineNone = /outline\s*:\s*none|outline\s*:\s*0(?![.\d])|:focus\s*\{[^}]*outline\s*:\s*none/i.test(html);
      const hasOutlineZero = /:focus\s*\{[^}]*outline-width\s*:\s*0/i.test(html);
      
      // Also check for inline styles
      const inlineOutlineNone = /style\s*=\s*["'][^"']*outline\s*:\s*none/i.test(html);

      if (hasOutlineNone || hasOutlineZero || inlineOutlineNone) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Focus Indicator Removed: This page (${page.url || pageUrl}) contains CSS that removes focus outlines (outline: none or outline: 0). This makes it impossible for keyboard users to see which element is currently focused, severely impacting keyboard navigation accessibility.`,
          evidence: {
            page_url: page.url || pageUrl,
            has_outline_none: hasOutlineNone,
            has_outline_zero: hasOutlineZero,
            has_inline_outline_none: inlineOutlineNone,
          },
          remediation: `Remove CSS rules that hide focus outlines, or replace them with custom visible focus styles. Good practices: (1) Never use "outline: none" without providing an alternative focus indicator, (2) Use :focus-visible for modern browsers to show focus only on keyboard navigation, (3) Custom focus styles should have at least 3:1 contrast ratio, (4) Consider using box-shadow or border as alternative focus indicators.`,
        });
      }
    }

    return findings;
  }

  checkSkipNavWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      const links = page.links || [];
      
      // Check for skip navigation link
      const hasSkipLink = links.some(link => {
        const text = (link.text || '').toLowerCase();
        const href = (link.href || '').toLowerCase();
        return (
          text.includes('skip to') ||
          text.includes('skip nav') ||
          text.includes('skip to content') ||
          text.includes('skip to main') ||
          text.includes('jump to content') ||
          href === '#main' ||
          href === '#main-content' ||
          href === '#content' ||
          href === '#maincontent'
        );
      });

      // Also check HTML directly
      const htmlHasSkipLink = /skip\s*(to\s*)?(main\s*)?content|skip\s*nav/i.test(html);

      if (!hasSkipLink && !htmlHasSkipLink) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Skip Navigation Link: This page (${page.url || pageUrl}) does not appear to have a "skip to main content" link. Keyboard users must tab through all navigation and header links on every page before reaching the main content, which is time-consuming and frustrating.`,
          evidence: {
            page_url: page.url || pageUrl,
            has_skip_link: false,
          },
          remediation: `Add a skip navigation link as the first focusable element on the page. Implementation: (1) Create a link that points to the main content area: <a href="#main-content" class="skip-link">Skip to main content</a>, (2) Add id="main-content" to your main content container, (3) Style the link to be visually hidden until focused: .skip-link { position: absolute; left: -9999px; } .skip-link:focus { left: 10px; top: 10px; }. The link should become visible when focused via keyboard.`,
        });
      }
    }

    return findings;
  }

  // New Enhanced ADA Checks - Media Captions
  checkMediaCaptionsWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const media = page.media || [];
      
      // Check videos without captions
      const videosWithoutCaptions = media.filter(m => 
        (m.type === 'video' || m.type === 'youtube' || m.type === 'vimeo') && 
        !m.hasCaptions
      );

      if (videosWithoutCaptions.length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Missing Video Captions (WCAG 1.2.2): This page (${page.url || pageUrl}) contains ${videosWithoutCaptions.length} video(s) without captions. Captions are essential for deaf and hard-of-hearing users to access video content. All pre-recorded video content with audio must have synchronized captions.`,
          evidence: {
            page_url: page.url || pageUrl,
            videos_without_captions: videosWithoutCaptions.length,
            video_sources: videosWithoutCaptions.map(v => v.src).slice(0, 5),
          },
          remediation: `Add captions to all videos: (1) For HTML5 video, add <track kind="captions" src="captions.vtt" srclang="en" label="English"> inside the video element. (2) For YouTube, enable captions in YouTube Studio or add ?cc_load_policy=1 to the embed URL. (3) For Vimeo, add captions in the Vimeo dashboard. (4) Use professional captioning services for accuracy. Captions should include dialogue, speaker identification, and relevant sound effects.`,
        });
      }

      // Check audio without transcripts
      const audioElements = media.filter(m => m.type === 'audio');
      if (audioElements.length > 0) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'medium',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Audio Transcript Review Needed (WCAG 1.2.1): This page (${page.url || pageUrl}) contains ${audioElements.length} audio element(s). Pre-recorded audio content requires a text transcript. Please verify that transcripts are provided nearby each audio element.`,
          evidence: {
            page_url: page.url || pageUrl,
            audio_elements: audioElements.length,
          },
          remediation: `Provide a text transcript for each audio element: (1) Create a complete text transcript of all spoken content. (2) Include speaker identification where relevant. (3) Place the transcript near the audio player or provide a clearly labeled link to it. (4) Ensure the transcript is accessible and properly formatted.`,
        });
      }
    }

    return findings;
  }

  // Touch Target Size Check
  checkTouchTargetsWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const interactiveElements = page.interactiveElements || [];
      
      // We note that touch target size requires runtime measurement
      // This check flags pages with many small interactive elements for review
      if (interactiveElements.length > 20) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: 'low',
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: `ADA/WCAG Touch Target Review Needed (WCAG 2.5.5): This page (${page.url || pageUrl}) contains ${interactiveElements.length} interactive elements. Per WCAG 2.5.5, touch targets should be at least 44x44 CSS pixels to be easily tappable on touch devices. Manual verification is recommended for mobile accessibility.`,
          evidence: {
            page_url: page.url || pageUrl,
            interactive_element_count: interactiveElements.length,
            element_types: [...new Set(interactiveElements.map(e => e.tag))],
          },
          remediation: `Ensure all clickable/tappable elements meet minimum touch target size: (1) Buttons and links should be at least 44x44 CSS pixels. (2) Add padding to small elements to increase tap area. (3) Provide adequate spacing between touch targets. (4) Test on actual touch devices. (5) Use CSS like: min-height: 44px; min-width: 44px;`,
        });
      }
    }

    return findings;
  }

  // ARIA Validation Check (uses axe-core data)
  checkAriaValidWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const accessibility = page.accessibility;
      
      if (!accessibility || !accessibility.findings) continue;

      // Filter for ARIA-related violations from axe-core
      const ariaViolations = accessibility.findings.filter(f => 
        f.axe_rule_id && (
          f.axe_rule_id.includes('aria') ||
          f.axe_rule_id.includes('role')
        )
      );

      for (const violation of ariaViolations) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: violation.severity || rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: violation.description,
          evidence: {
            page_url: page.url || pageUrl,
            axe_rule: violation.axe_rule_id,
            html: violation.evidence?.html,
            wcag_criteria: violation.evidence?.wcag_criteria,
          },
          remediation: violation.remediation,
        });
      }
    }

    return findings;
  }

  // Focus Order Check (uses axe-core data)
  checkFocusOrderWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const accessibility = page.accessibility;
      
      if (!accessibility || !accessibility.findings) continue;

      // Filter for focus-related violations from axe-core
      const focusViolations = accessibility.findings.filter(f => 
        f.axe_rule_id && (
          f.axe_rule_id.includes('focus') ||
          f.axe_rule_id.includes('tabindex')
        )
      );

      for (const violation of focusViolations) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: violation.severity || rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: violation.description,
          evidence: {
            page_url: page.url || pageUrl,
            axe_rule: violation.axe_rule_id,
            html: violation.evidence?.html,
            wcag_criteria: violation.evidence?.wcag_criteria,
          },
          remediation: violation.remediation,
        });
      }
    }

    return findings;
  }

  // Actual Color Contrast Check (uses axe-core computed ratios)
  checkColorContrastActualWithPages(rule, scanData) {
    const findings = [];

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const accessibility = page.accessibility;
      
      if (!accessibility || !accessibility.findings) continue;

      // Filter for color contrast violations from axe-core
      const contrastViolations = accessibility.findings.filter(f => 
        f.axe_rule_id && f.axe_rule_id.includes('color-contrast')
      );

      for (const violation of contrastViolations) {
        findings.push({
          rule_id: rule.id,
          law_id: rule.law_id,
          law_code: rule.law_code,
          severity: violation.severity || rule.severity,
          finding_type: 'accessibility',
          page_url: page.url || pageUrl,
          description: violation.description,
          evidence: {
            page_url: page.url || pageUrl,
            axe_rule: violation.axe_rule_id,
            html: violation.evidence?.html,
            wcag_criteria: violation.evidence?.wcag_criteria,
            contrast_details: violation.evidence?.failure_summary,
          },
          remediation: violation.remediation,
        });
      }
    }

    return findings;
  }

  // CalOPPA Checks with page tracking
  checkCalOPPAPrivacyPolicyWithPages(rule, scanData) {
    const findings = [];
    const hasPrivacyLink = this.hasPrivacyLink(scanData);
    const homepage = this.findHomepage(scanData);

    if (!hasPrivacyLink && homepage) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: rule.severity,
        finding_type: 'privacy',
        page_url: homepage.url || scanData.url,
        description: `CalOPPA Privacy Policy Link Required: The homepage (${homepage.url || scanData.url}) does not have a clearly visible link to a privacy policy. Under California Online Privacy Protection Act (CalOPPA), websites that collect personally identifiable information from California residents must prominently display a link to their privacy policy on the homepage and any page where information is collected.`,
        evidence: {
          page_url: homepage.url || scanData.url,
          has_privacy_link: false,
          pages_checked: Object.keys(scanData.pages || {}),
        },
        remediation: `Add a clearly visible privacy policy link to your homepage footer and any page that collects personal information. The link should use standard terminology like "Privacy Policy," "Privacy," or "Your Privacy Rights." Ensure the link is easy to find and not hidden in small text. The privacy policy must disclose what information is collected, how it's used, and with whom it's shared.`,
      });
    }

    return findings;
  }

  checkCalOPPAContentWithPages(rule, scanData) {
    const findings = [];
    const privacyPage = this.findPrivacyPage(scanData);
    
    if (!privacyPage) {
      return findings; // Already handled by privacy policy check
    }

    const text = (privacyPage.html || '').toLowerCase();
    const requiredTerms = ['collect', 'information', 'data', 'personal', 'share', 'third party'];
    const foundTerms = requiredTerms.filter(term => text.includes(term));
    
    if (foundTerms.length < 3) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: rule.severity,
        finding_type: 'privacy',
        page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
        description: `CalOPPA Privacy Policy Content Insufficient: The privacy policy at ${privacyPage.url || 'privacy page'} does not contain required disclosures under CalOPPA. California law requires privacy policies to clearly state what personally identifiable information is collected, how it's used, and with whom it's shared. Missing or incomplete disclosures create legal risk for businesses operating in California.`,
        evidence: {
          page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
          required_terms_found: foundTerms.length,
          found_terms: foundTerms,
          missing_terms: requiredTerms.filter(t => !foundTerms.includes(t)),
        },
        remediation: `Update your privacy policy to explicitly state: (1) What types of personally identifiable information you collect (name, email, address, phone, etc.), (2) How you collect this information (forms, cookies, third-party services), (3) How you use the information (marketing, analytics, service delivery), (4) Whether you share information with third parties and who those parties are, (5) How users can review and request changes to their information, (6) Your effective date and how you notify users of changes. Use clear, straightforward language that California consumers can understand.`,
      });
    }

    return findings;
  }

  // COPPA Checks with page tracking
  checkCOPPAAgeVerificationWithPages(rule, scanData) {
    const findings = [];
    const targetsChildren = this.checkIfTargetsChildren(scanData);
    
    if (!targetsChildren) {
      return null; // Rule doesn't apply
    }

    const hasAgeVerification = this.checkAgeVerification(scanData);
    const homepage = this.findHomepage(scanData);

    if (!hasAgeVerification) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: 'high',
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `COPPA Age Verification Required: This website appears to target children under 13 but does not have age verification mechanisms. Under the Children's Online Privacy Protection Act (COPPA), websites directed to children under 13 or that knowingly collect information from children under 13 must: (1) obtain verifiable parental consent before collecting personal information, (2) clearly state their data collection practices, (3) provide parents with access to and control over their child's information. Violations can result in significant FTC penalties.`,
        evidence: {
          page_url: homepage?.url || scanData.url,
          indicators_of_child_targeting: 'Content suggests site is directed to children',
          has_age_verification: false,
        },
        remediation: `If your site targets children under 13, you must comply with COPPA: (1) Implement age verification/screening mechanisms, (2) Obtain verifiable parental consent before collecting any personal information, (3) Provide a clear privacy policy explaining your data practices, (4) Offer parents access to review, delete, or refuse further collection of their child's information, (5) Limit data collection to what's necessary for the activity, (6) Implement reasonable security measures to protect children's data. Consult with a privacy attorney to ensure full COPPA compliance, as penalties can be severe.`,
      });
    }

    return findings;
  }

  // CCPA Checks - ENHANCED with comprehensive tracking detection
  checkCCPADoNotSellWithPages(rule, scanData) {
    const findings = [];
    const homepage = this.findHomepage(scanData);
    
    // Check for "Do Not Sell" link
    const hasDoNotSellLink = this.hasDoNotSellLink(scanData);
    
    // Check for Global Privacy Control support
    const hasGPCSupport = this.checkGPCSupport(scanData);
    
    // Use comprehensive tracker detection
    const allTrackers = this.findTrackingScripts(scanData);
    const hasTrackers = allTrackers.length > 0;
    const nonEssentialCookies = this.getNonEssentialCookies(scanData);
    
    // Under CCPA, sharing personal info with third parties for cross-context behavioral advertising is a "sale"
    const hasAdTrackers = allTrackers.some(t => t.category === 'Advertising');
    const hasAnalyticsSharing = allTrackers.some(t => t.category === 'Analytics');
    
    // Get specific ad tracker names for the finding
    const adTrackerNames = allTrackers.filter(t => t.category === 'Advertising').map(t => t.name || t.src);
    const thirdPartyDomains = scanData.thirdPartyDomains || [];
    
    if (hasTrackers && !hasDoNotSellLink) {
      // Higher severity if advertising trackers are present
      const effectiveSeverity = hasAdTrackers ? 'high' : rule.severity;
      
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: effectiveSeverity,
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `CCPA "Do Not Sell/Share" Link Missing: This website uses ${allTrackers.length} tracking technologies and connects to ${thirdPartyDomains.length} third-party domains, which may constitute a "sale" or "share" of personal information under CCPA/CPRA.${hasAdTrackers ? ` Advertising trackers detected: ${adTrackerNames.slice(0, 5).join(', ')}.` : ''} California Civil Code § 1798.120 requires businesses to provide a clear "Do Not Sell or Share My Personal Information" link allowing California consumers to opt out.`,
        evidence: {
          page_url: homepage?.url || scanData.url,
          has_do_not_sell_link: false,
          has_gpc_support: hasGPCSupport,
          total_trackers: allTrackers.length,
          advertising_trackers: adTrackerNames,
          third_party_domains: thirdPartyDomains.length,
          cookies_shared: nonEssentialCookies.length,
        },
        remediation: `CCPA compliance requires: (1) Add a "Do Not Sell or Share My Personal Information" link prominently in your footer. (2) Create an opt-out mechanism that actually stops data sharing. (3) Honor Global Privacy Control (GPC) signals as valid opt-out requests. (4) Under CPRA, this also applies to "sharing" data for cross-context behavioral advertising. (5) Maintain records of opt-out requests for 24 months. (6) Do not discriminate against users who opt out.`,
      });
    }

    if (hasTrackers && !hasGPCSupport) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: 'medium', // GPC support is increasingly important under CPRA
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `CCPA/CPRA Global Privacy Control (GPC) Not Honored: This website loads tracking technologies but does not appear to honor GPC opt-out signals. Under CPRA regulations (effective 2023), businesses must treat the GPC signal as a valid opt-out request for the sale/sharing of personal information. The California AG has taken enforcement action against companies not honoring GPC.`,
        evidence: {
          page_url: homepage?.url || scanData.url,
          has_gpc_support: false,
          tracking_present: true,
          trackers_that_should_be_blocked: adTrackerNames.slice(0, 5),
        },
        remediation: `Implement Global Privacy Control (GPC) support: (1) Check for the Sec-GPC request header or navigator.globalPrivacyControl in JavaScript. (2) When GPC is set (true/1), treat it as "Do Not Sell/Share" request. (3) Disable all advertising trackers and third-party data sharing for GPC users. (4) Implement "consent denied" as default state when GPC is detected. (5) Document GPC compliance in your privacy policy. Resources: https://globalprivacycontrol.org/`,
      });
    }
    
    // Additional finding for excessive third-party data sharing
    if (thirdPartyDomains.length > 10 && !hasDoNotSellLink) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: 'medium',
        finding_type: 'privacy',
        page_url: homepage?.url || scanData.url,
        description: `CCPA Excessive Third-Party Data Sharing: This website connects to ${thirdPartyDomains.length} third-party domains, indicating extensive data sharing. Each third-party connection potentially shares user data (IP address, browsing behavior, device info). Without a "Do Not Sell" link, California users cannot opt out of this data sharing, which CCPA defines as a "sale" if it provides value to the business.`,
        evidence: {
          third_party_count: thirdPartyDomains.length,
          sample_domains: thirdPartyDomains.slice(0, 10),
        },
        remediation: `Audit your third-party connections: (1) Document all third-party services and what data they receive. (2) Determine if each connection constitutes a "sale" under CCPA. (3) Ensure all can be disabled when user opts out. (4) Consider reducing unnecessary third-party services. (5) Implement a consent management platform that can block third-party scripts.`,
      });
    }

    return findings;
  }

  checkCCPAPrivacyRightsWithPages(rule, scanData) {
    const findings = [];
    const privacyPage = this.findPrivacyPage(scanData);
    
    if (!privacyPage) {
      return findings; // Already handled by privacy policy check
    }

    const text = (privacyPage.html || '').toLowerCase();
    
    // Check for CCPA-specific disclosures
    const ccpaTerms = [
      { term: 'california', required: true },
      { term: 'ccpa', required: false },
      { term: 'cpra', required: false },
      { term: 'consumer privacy act', required: false },
      { term: 'right to know', required: true },
      { term: 'right to delete', required: true },
      { term: 'right to opt-out', required: true },
      { term: 'do not sell', required: false },
      { term: 'categories of personal information', required: true },
    ];

    const foundTerms = ccpaTerms.filter(t => text.includes(t.term));
    const missingRequired = ccpaTerms.filter(t => t.required && !text.includes(t.term));
    
    if (missingRequired.length >= 2) {
      findings.push({
        rule_id: rule.id,
        law_id: rule.law_id,
        law_code: rule.law_code,
        severity: rule.severity,
        finding_type: 'privacy',
        page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
        description: `CCPA Privacy Rights Disclosure Incomplete: The privacy policy does not adequately disclose California consumer rights under CCPA/CPRA. California residents have specific rights including: right to know what personal information is collected, right to delete, right to opt-out of sale, right to non-discrimination, and (under CPRA) right to correct and limit use of sensitive personal information.`,
        evidence: {
          page_url: privacyPage.url || this.findPrivacyPageUrl(scanData),
          found_terms: foundTerms.map(t => t.term),
          missing_required: missingRequired.map(t => t.term),
        },
        remediation: `Update your privacy policy to include CCPA/CPRA disclosures: (1) Categories of personal information collected in the past 12 months, (2) Sources of personal information, (3) Business or commercial purposes for collection, (4) Categories of third parties with whom information is shared, (5) Consumer rights (know, delete, opt-out, non-discrimination, correct, limit), (6) How to submit requests (toll-free number, email, web form), (7) Verification process for requests, (8) Financial incentives disclosure if applicable.`,
      });
    }

    return findings;
  }

  // Helper: Check for Do Not Sell link
  hasDoNotSellLink(scanData) {
    const patterns = [
      'do not sell',
      'do-not-sell',
      'donotsell',
      'opt-out of sale',
      'opt out of sale',
      'your privacy choices',
      'your california privacy rights',
      'ccpa opt-out',
    ];

    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      const links = page.links || [];
      const html = (page.html || '').toLowerCase();

      // Check links
      for (const link of links) {
        const text = (link.text || '').toLowerCase();
        const href = (link.href || '').toLowerCase();
        if (patterns.some(p => text.includes(p) || href.includes(p))) {
          return true;
        }
      }

      // Check HTML for the text
      if (patterns.some(p => html.includes(p))) {
        return true;
      }
    }

    return false;
  }

  // Helper: Check for GPC support
  checkGPCSupport(scanData) {
    // This is a basic check - GPC support is typically in response headers
    // or JavaScript that checks navigator.globalPrivacyControl
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      const html = (page.html || '').toLowerCase();
      
      if (html.includes('globalprivacycontrol') || 
          html.includes('gpc') ||
          html.includes('sec-gpc')) {
        return true;
      }
    }

    // Check headers if available
    if (scanData.headers) {
      const gpcHeader = Object.keys(scanData.headers).find(h => 
        h.toLowerCase().includes('gpc')
      );
      if (gpcHeader) return true;
    }

    return false;
  }

  // Helper methods - COMPREHENSIVE TRACKER DETECTION
  findTrackingScripts(scanData) {
    const scripts = [];
    
    // Use network-detected trackers if available (most accurate)
    if (scanData.trackers && scanData.trackers.length > 0) {
      return scanData.trackers;
    }
    
    // Fall back to script analysis using tracker database
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.scripts) {
        page.scripts.forEach(script => {
          if (!script.src) return;
          
          // Use the comprehensive tracker database
          const trackerMatch = trackerDatabase.matchScript(script.src);
          if (trackerMatch && trackerMatch.matched) {
            scripts.push({
              src: script.src,
              name: trackerMatch.name || trackerMatch.domain,
              category: trackerMatch.category,
              severity: trackerMatch.severity || 'medium',
            });
          }
        });
      }
    }
    
    // Also check third-party domains from network requests
    if (scanData.thirdPartyDomains) {
      for (const domain of scanData.thirdPartyDomains) {
        const trackerMatch = trackerDatabase.matchDomain(domain);
        if (trackerMatch && trackerMatch.matched) {
          // Check if already added
          const exists = scripts.some(s => s.name === trackerMatch.domain || (s.src && s.src.includes(domain)));
          if (!exists) {
            scripts.push({
              src: domain,
              name: trackerMatch.domain,
              category: trackerMatch.category,
              description: trackerMatch.description,
            });
          }
        }
      }
    }
    
    return scripts;
  }

  findTrackingScriptsByPage(scanData) {
    const scriptsByPage = {};
    
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      scriptsByPage[pageKey] = [];
      
      if (page.scripts) {
        page.scripts.forEach(script => {
          if (!script.src) return;
          
          // Use the comprehensive tracker database for each script
          const trackerMatch = trackerDatabase.matchScript(script.src);
          if (trackerMatch && trackerMatch.matched) {
            scriptsByPage[pageKey].push({
              src: script.src,
              name: trackerMatch.name || trackerMatch.domain,
              category: trackerMatch.category,
              severity: trackerMatch.severity || 'medium',
            });
          }
        });
      }
    }
    
    // Add network-detected trackers to homepage
    if (scanData.trackers && scanData.trackers.length > 0) {
      const homepageKey = Object.keys(scanData.pages)[0];
      if (homepageKey && scriptsByPage[homepageKey]) {
        for (const tracker of scanData.trackers) {
          const exists = scriptsByPage[homepageKey].some(s => 
            s.src === tracker.url || s.name === tracker.name
          );
          if (!exists) {
            scriptsByPage[homepageKey].push(tracker);
          }
        }
      }
    }
    
    return scriptsByPage;
  }
  
  // Get non-essential cookies using proper classification
  getNonEssentialCookies(scanData) {
    // Use pre-analyzed cookie data if available
    if (scanData.cookieAnalysis) {
      const nonEssential = [];
      const analysis = scanData.cookieAnalysis;
      
      // Collect all non-essential categories
      if (analysis.byCategory) {
        for (const cat of ['analytics', 'marketing', 'social', 'fingerprinting', 'unknown']) {
          if (analysis.byCategory[cat]) {
            nonEssential.push(...analysis.byCategory[cat]);
          }
        }
      }
      return nonEssential;
    }
    
    // Fall back to manual classification
    const cookies = scanData.cookies || [];
    const siteDomain = this.extractDomain(scanData.url);
    const classified = this.cookieClassifier.classifyAll(cookies, siteDomain);
    
    const nonEssential = [];
    for (const cat of ['analytics', 'marketing', 'social', 'fingerprinting', 'unknown']) {
      if (classified.byCategory[cat]) {
        nonEssential.push(...classified.byCategory[cat]);
      }
    }
    return nonEssential;
  }
  
  extractDomain(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  hasConsentBannerOnPage(page) {
    if (!page.html) return false;
    const html = page.html.toLowerCase();
    
    // Look for ACTUAL consent banner indicators - not just any mention of cookies
    // These are structural indicators of a consent mechanism
    const bannerIndicators = [
      'cookie-consent',
      'cookie-banner', 
      'consent-banner',
      'consent-modal',
      'consent-popup',
      'gdpr-consent',
      'cookieconsent',
      'cc-banner',
      'cc-window',
      'cky-consent',
      'cky-banner',
      'cookie-notice',
      'cookie-law',
      'cc-compliance',
      'cookie-policy-banner',
      'privacy-consent',
      'onetrust',
      'cookiebot',
      'osano',
      'trustarc',
      'quantcast',
      'didomi',
      'usercentrics',
      'complianz',
      'cmplz',
    ];
    
    // Check for banner structure
    for (const indicator of bannerIndicators) {
      if (html.includes(indicator)) {
        // Also verify it has an actionable element (accept/reject button)
        const hasActionButton = html.includes('accept') || 
                               html.includes('agree') ||
                               html.includes('reject') ||
                               html.includes('decline') ||
                               html.includes('allow');
        if (hasActionButton) {
          return true;
        }
      }
    }
    
    // Check for CMP scripts
    const scripts = page.scripts || [];
    const cmpScripts = ['onetrust', 'cookiebot', 'trustarc', 'osano', 'quantcast', 'didomi', 'usercentrics', 'complianz', 'iubenda', 'klaro'];
    
    for (const script of scripts) {
      const src = (script.src || '').toLowerCase();
      if (cmpScripts.some(cmp => src.includes(cmp))) {
        return true;
      }
    }
    
    return false;
  }

  findPrivacyPageUrl(scanData) {
    if (!scanData.pages) return null;
    
    for (const pageKey in scanData.pages) {
      if (pageKey.toLowerCase().includes('privacy')) {
        return pageKey;
      }
    }
    
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.url && page.url.toLowerCase().includes('privacy')) {
        return page.url;
      }
    }
    
    return null;
  }

  hasPrivacyLink(scanData) {
    const homepage = this.findHomepage(scanData);
    if (!homepage) return false;

    const links = homepage.links || [];
    return links.some(link => 
      link.href.toLowerCase().includes('privacy') || 
      link.text.toLowerCase().includes('privacy')
    );
  }

  // Find privacy page by searching through all pages
  findPrivacyPage(scanData) {
    if (!scanData.pages) return null;

    // First, try to find a page with "privacy" in the URL
    for (const pageKey in scanData.pages) {
      if (pageKey.toLowerCase().includes('privacy')) {
        return scanData.pages[pageKey];
      }
    }

    // Also check page URLs in the page data
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.url && page.url.toLowerCase().includes('privacy')) {
        return page;
      }
    }

    return null;
  }

  // Find homepage by matching base URL
  findHomepage(scanData) {
    if (!scanData.pages || !scanData.url) return null;

    try {
      const baseUrl = new URL(scanData.url);
      const baseNormalized = `${baseUrl.protocol}//${baseUrl.hostname}${baseUrl.pathname}`.toLowerCase();

      // Try exact match first
      if (scanData.pages[baseNormalized]) {
        return scanData.pages[baseNormalized];
      }

      // Try to find homepage by checking if URL matches base domain with minimal path
      for (const pageKey in scanData.pages) {
        const page = scanData.pages[pageKey];
        if (page.url) {
          try {
            const pageUrl = new URL(page.url);
            // Homepage typically has minimal path (/, /index.html, etc.)
            const path = pageUrl.pathname.toLowerCase();
            if (pageUrl.hostname === baseUrl.hostname && 
                (path === '/' || path === '/index.html' || path === '/index.htm')) {
              return page;
            }
          } catch {
            continue;
          }
        }
      }

      // Fallback: return first page if we can't find exact match
      const firstPageKey = Object.keys(scanData.pages)[0];
      return firstPageKey ? scanData.pages[firstPageKey] : null;
    } catch {
      // Fallback: return first page
      const firstPageKey = Object.keys(scanData.pages)[0];
      return firstPageKey ? scanData.pages[firstPageKey] : null;
    }
  }

  getAllImages(scanData) {
    const images = [];
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.images) {
        images.push(...page.images);
      }
    }
    return images;
  }

  getImagesWithoutAlt(scanData) {
    return this.getAllImages(scanData).filter(img => !img.alt);
  }

  getAllForms(scanData) {
    const forms = [];
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.forms) {
        forms.push(...page.forms);
      }
    }
    return forms;
  }

  getFormsWithoutLabels(scanData) {
    const forms = this.getAllForms(scanData);
    const issues = [];
    
    forms.forEach((form, formIndex) => {
      form.inputs.forEach((input, inputIndex) => {
        if (!input.label && input.type !== 'hidden' && input.type !== 'submit') {
          issues.push({
            formIndex,
            inputIndex,
            input,
          });
        }
      });
    });
    
    return issues;
  }

  getAllHeadings(scanData) {
    const headings = [];
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.headings) {
        headings.push(...page.headings);
      }
    }
    return headings.sort((a, b) => {
      // Sort by page order, then by heading level
      return a.level - b.level;
    });
  }

  getHeadings(scanData) {
    return this.getAllHeadings(scanData);
  }

  getAllLinks(scanData) {
    const links = [];
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.links) {
        links.push(...page.links);
      }
    }
    return links;
  }

  getInteractiveElements(scanData) {
    return {
      forms: this.getAllForms(scanData).length,
      links: this.getAllLinks(scanData).length,
    };
  }

  extractAllText(scanData) {
    let text = '';
    for (const pageKey in scanData.pages) {
      const page = scanData.pages[pageKey];
      if (page.html) {
        text += page.html;
      }
    }
    return text;
  }

  getFindingType(lawCode) {
    if (['ADA'].includes(lawCode)) {
      return 'accessibility';
    }
    return 'privacy';
  }
  
  // COPPA Helper: Check if website targets children
  checkIfTargetsChildren(scanData) {
    const childIndicators = [
      'kids', 'children', 'child', 'young', 'youth', 'teen', 'tween',
      'school', 'educational', 'learning', 'homework', 'student',
      'cartoon', 'game', 'toy', 'play', 'fun', 'disney', 'nickelodeon',
      'pokemon', 'minecraft', 'roblox', 'fortnite',
      'parent permission', 'parental consent', 'ask your parents',
      'under 13', 'ages 4', 'ages 5', 'ages 6', 'ages 7', 'ages 8',
      'ages 9', 'ages 10', 'ages 11', 'ages 12', 'for kids',
      'kid-friendly', 'child-safe', 'family friendly',
    ];
    
    let indicatorCount = 0;
    
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      const title = (page.title || '').toLowerCase();
      const url = (page.url || pageUrl).toLowerCase();
      
      // Check title and URL (stronger indicators)
      for (const indicator of childIndicators) {
        if (title.includes(indicator) || url.includes(indicator)) {
          indicatorCount += 3;
        }
        if (html.includes(indicator)) {
          indicatorCount += 1;
        }
      }
      
      // Check for colorful/playful CSS class names common in kids' sites
      const kidsClassPatterns = ['colorful', 'playful', 'bright', 'cartoon', 'animated', 'kids-', 'child-'];
      for (const pattern of kidsClassPatterns) {
        if (html.includes(`class="${pattern}`) || html.includes(`class="${pattern}`)) {
          indicatorCount += 1;
        }
      }
    }
    
    // Threshold for determining if site targets children
    return indicatorCount >= 5;
  }
  
  // COPPA Helper: Check if site has age verification
  checkAgeVerification(scanData) {
    const ageVerificationIndicators = [
      'age verification', 'verify age', 'age-gate', 'age gate',
      'how old are you', 'enter your age', 'date of birth', 'birthday',
      'parental consent', 'parent permission', 'ask your parent',
      'must be 13', 'must be 18', '13 or older', '18 or older',
      'coppa', 'childrens online privacy',
      'parent email', 'guardian consent', 'verifiable parental consent',
    ];
    
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      const forms = page.forms || [];
      
      // Check for age verification text/elements
      for (const indicator of ageVerificationIndicators) {
        if (html.includes(indicator)) {
          return true;
        }
      }
      
      // Check forms for age/birthdate fields
      for (const form of forms) {
        for (const input of form.inputs || []) {
          const inputStr = `${input.name} ${input.id} ${input.label}`.toLowerCase();
          if (inputStr.includes('age') || 
              inputStr.includes('birth') || 
              inputStr.includes('dob') ||
              inputStr.includes('year') && inputStr.includes('born')) {
            return true;
          }
        }
      }
    }
    
    return false;
  }
}

module.exports = new RuleEngine();

