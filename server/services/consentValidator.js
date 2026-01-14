/**
 * Consent Validator
 * Two-phase scanning to validate cookie consent mechanisms
 */

const CookieClassifier = require('./cookieClassifier');
const trackerDatabase = require('./trackerDatabase');

class ConsentValidator {
  constructor() {
    this.cookieClassifier = new CookieClassifier();
  }

  /**
   * Perform two-phase consent validation
   * Phase 1: Scan page before any consent action
   * Phase 2: Look for consent banner and validate blocking
   * 
   * @param {Object} scanData - Data from the initial scan
   * @param {Object} context - Browser context for additional checks
   * @returns {Object} Consent validation report
   */
  async validate(scanData, context = null) {
    const report = {
      hasConsentBanner: false,
      consentBannerDetails: null,
      preConsentCookies: {
        total: 0,
        nonEssential: 0,
        details: [],
      },
      preConsentTrackers: {
        total: 0,
        details: [],
      },
      violations: [],
      recommendations: [],
      complianceScore: 100,
    };

    // Analyze cookies set before consent
    const cookies = scanData.cookies || [];
    const siteDomain = this.extractDomain(scanData.url);
    const cookieReport = this.cookieClassifier.classifyAll(cookies, siteDomain);
    
    report.preConsentCookies = {
      total: cookieReport.total,
      nonEssential: cookieReport.consentRequired,
      details: cookieReport.byCategory,
      summary: cookieReport.summary,
    };

    // Analyze scripts/trackers loaded before consent
    const allScripts = this.collectAllScripts(scanData);
    const trackerReport = trackerDatabase.analyzeScripts(allScripts);
    
    report.preConsentTrackers = {
      total: trackerReport.trackers.length,
      details: trackerReport.trackers,
      byCategory: trackerReport.summary,
    };

    // Check for consent banner
    const bannerCheck = this.detectConsentBanner(scanData);
    report.hasConsentBanner = bannerCheck.found;
    report.consentBannerDetails = bannerCheck.details;

    // Evaluate violations
    report.violations = this.evaluateViolations(report, bannerCheck);
    
    // Calculate compliance score
    report.complianceScore = this.calculateComplianceScore(report);
    
    // Generate recommendations
    report.recommendations = this.generateRecommendations(report);

    return report;
  }

  /**
   * Extract domain from URL
   */
  extractDomain(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  /**
   * Collect all scripts from all pages
   */
  collectAllScripts(scanData) {
    const scripts = [];
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      if (page.scripts) {
        scripts.push(...page.scripts);
      }
    }
    return scripts;
  }

  /**
   * Detect consent banner in scan data
   */
  detectConsentBanner(scanData) {
    const result = {
      found: false,
      details: {
        type: null,
        provider: null,
        hasRejectOption: false,
        hasGranularControls: false,
        isCompliant: false,
      },
    };

    // Known consent management platforms
    const cmpPatterns = {
      'OneTrust': /onetrust|optanon/i,
      'Cookiebot': /cookiebot|cybot/i,
      'TrustArc': /truste|trustarc|consent\.trustarc/i,
      'CookieYes': /cookieyes|cookie-law-info/i,
      'Osano': /osano/i,
      'Quantcast': /quantcast|__cmp/i,
      'Didomi': /didomi/i,
      'Usercentrics': /usercentrics/i,
      'CookieConsent': /cookie-?consent/i,
      'GDPR Cookie Compliance': /gdpr-?cookie/i,
      'Complianz': /complianz|cmplz/i,
    };

    // Check all pages for consent mechanisms
    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const html = (page.html || '').toLowerCase();
      const scripts = page.scripts || [];

      // Check for CMP scripts
      for (const script of scripts) {
        const src = (script.src || '').toLowerCase();
        for (const [provider, pattern] of Object.entries(cmpPatterns)) {
          if (pattern.test(src)) {
            result.found = true;
            result.details.provider = provider;
            result.details.type = 'CMP';
            break;
          }
        }
      }

      // Check HTML for consent banner elements
      const bannerIndicators = [
        'cookie-consent', 'cookie-banner', 'cookie-notice',
        'consent-banner', 'consent-modal', 'consent-popup',
        'gdpr-consent', 'privacy-consent', 'cookie-policy-banner',
        'cookieconsent', 'cc-banner', 'cc-window',
        'cky-consent', 'cky-banner',
      ];

      for (const indicator of bannerIndicators) {
        if (html.includes(indicator)) {
          result.found = true;
          if (!result.details.type) {
            result.details.type = 'Custom';
          }
          break;
        }
      }

      // Check for reject/decline option
      const rejectPatterns = [
        'reject', 'decline', 'refuse', 'deny',
        'reject all', 'decline all', 'refuse all',
        'only necessary', 'only essential', 'necessary only',
        'manage preferences', 'cookie settings', 'customize',
      ];
      
      for (const pattern of rejectPatterns) {
        if (html.includes(pattern)) {
          result.details.hasRejectOption = true;
          break;
        }
      }

      // Check for granular controls
      const granularPatterns = [
        'analytics cookies', 'marketing cookies', 'advertising cookies',
        'functional cookies', 'performance cookies', 'targeting cookies',
        'cookie preferences', 'cookie categories', 'manage cookies',
        'toggle', 'switch', 'checkbox',
      ];
      
      for (const pattern of granularPatterns) {
        if (html.includes(pattern)) {
          result.details.hasGranularControls = true;
          break;
        }
      }
    }

    // Determine if banner is GDPR-compliant
    result.details.isCompliant = result.found && 
      result.details.hasRejectOption && 
      result.details.hasGranularControls;

    return result;
  }

  /**
   * Evaluate consent violations
   */
  evaluateViolations(report, bannerCheck) {
    const violations = [];

    // Violation: Non-essential cookies set before consent
    if (report.preConsentCookies.nonEssential > 0 && !bannerCheck.found) {
      violations.push({
        type: 'cookies_before_consent',
        severity: 'high',
        description: `${report.preConsentCookies.nonEssential} non-essential cookie(s) are set before any consent is obtained.`,
        cookies: {
          analytics: report.preConsentCookies.summary.analytics || 0,
          marketing: report.preConsentCookies.summary.marketing || 0,
          social: report.preConsentCookies.summary.social || 0,
        },
        law: 'GDPR Article 7, ePrivacy Directive',
        remediation: 'Implement a cookie consent banner that blocks non-essential cookies until explicit consent is obtained.',
      });
    }

    // Violation: Trackers loaded before consent
    if (report.preConsentTrackers.total > 0) {
      const adTrackers = report.preConsentTrackers.byCategory.Advertising || 0;
      const analyticsTrackers = report.preConsentTrackers.byCategory.Analytics || 0;
      
      if (adTrackers > 0) {
        violations.push({
          type: 'ad_trackers_before_consent',
          severity: 'high',
          description: `${adTrackers} advertising tracker(s) are loaded before user consent is obtained.`,
          trackers: report.preConsentTrackers.details.filter(t => t.category === 'Advertising'),
          law: 'GDPR Article 7, ePrivacy Directive',
          remediation: 'Block advertising scripts until explicit consent is given. Use consent mode or conditional loading.',
        });
      }

      if (analyticsTrackers > 0 && !bannerCheck.found) {
        violations.push({
          type: 'analytics_before_consent',
          severity: 'medium',
          description: `${analyticsTrackers} analytics script(s) are loaded before consent banner appears.`,
          trackers: report.preConsentTrackers.details.filter(t => t.category === 'Analytics'),
          law: 'GDPR Article 7',
          remediation: 'Configure analytics to run only after consent, or use privacy-focused alternatives like Plausible.',
        });
      }
    }

    // Violation: No consent banner despite tracking
    if (!bannerCheck.found && (report.preConsentCookies.nonEssential > 0 || report.preConsentTrackers.total > 0)) {
      violations.push({
        type: 'missing_consent_banner',
        severity: 'high',
        description: 'No cookie consent banner detected despite use of tracking technologies.',
        law: 'GDPR Article 7, ePrivacy Directive Article 5(3)',
        remediation: 'Implement a GDPR-compliant consent management platform (CMP) such as Cookiebot, OneTrust, or Osano.',
      });
    }

    // Violation: Consent banner without reject option
    if (bannerCheck.found && !bannerCheck.details.hasRejectOption) {
      violations.push({
        type: 'no_reject_option',
        severity: 'medium',
        description: 'Consent banner does not offer an easy way to reject non-essential cookies.',
        law: 'GDPR Article 7(3)',
        remediation: 'Add a clearly visible "Reject All" or "Only Essential" button alongside the accept option.',
      });
    }

    // Violation: No granular controls
    if (bannerCheck.found && !bannerCheck.details.hasGranularControls) {
      violations.push({
        type: 'no_granular_controls',
        severity: 'low',
        description: 'Consent banner does not provide granular cookie category controls.',
        law: 'GDPR Best Practice',
        remediation: 'Provide options to accept/reject different cookie categories (Analytics, Marketing, Functional).',
      });
    }

    return violations;
  }

  /**
   * Calculate compliance score (0-100)
   */
  calculateComplianceScore(report) {
    let score = 100;
    
    for (const violation of report.violations) {
      switch (violation.severity) {
        case 'high':
          score -= 25;
          break;
        case 'medium':
          score -= 15;
          break;
        case 'low':
          score -= 5;
          break;
      }
    }
    
    return Math.max(0, score);
  }

  /**
   * Generate recommendations
   */
  generateRecommendations(report) {
    const recommendations = [];

    if (!report.hasConsentBanner) {
      recommendations.push({
        priority: 'high',
        title: 'Implement Cookie Consent Banner',
        description: 'Install a GDPR-compliant consent management platform (CMP) to obtain user consent before setting cookies.',
        tools: ['Cookiebot', 'OneTrust', 'Osano', 'CookieYes'],
      });
    }

    if (report.preConsentTrackers.byCategory.Advertising > 0) {
      recommendations.push({
        priority: 'high',
        title: 'Block Ad Trackers Until Consent',
        description: 'Configure advertising scripts to load only after explicit user consent.',
        implementation: 'Use Google Consent Mode or load scripts dynamically after consent is given.',
      });
    }

    if (report.preConsentCookies.summary.analytics > 0) {
      recommendations.push({
        priority: 'medium',
        title: 'Configure Analytics Consent',
        description: 'Set up analytics to respect user consent choices.',
        tools: ['Google Analytics Consent Mode', 'Plausible (cookieless)', 'Fathom (cookieless)'],
      });
    }

    if (report.hasConsentBanner && !report.consentBannerDetails.hasRejectOption) {
      recommendations.push({
        priority: 'medium',
        title: 'Add Reject All Option',
        description: 'Ensure users can easily reject all non-essential cookies with equal prominence to the accept button.',
      });
    }

    return recommendations;
  }
}

module.exports = ConsentValidator;





