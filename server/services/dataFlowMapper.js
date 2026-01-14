/**
 * Data Flow Mapper
 * Analyzes where user data flows during a page load
 */

const trackerDatabase = require('./trackerDatabase');

class DataFlowMapper {
  constructor() {
    this.knownDataCollectors = {
      analytics: ['google-analytics.com', 'amplitude.com', 'mixpanel.com', 'segment.io', 'hotjar.com'],
      advertising: ['doubleclick.net', 'facebook.com', 'googlesyndication.com', 'criteo.com'],
      social: ['facebook.com', 'twitter.com', 'linkedin.com', 'pinterest.com'],
      cdns: ['cloudflare.com', 'akamai.com', 'fastly.net', 'cloudfront.net'],
      payments: ['stripe.com', 'paypal.com', 'braintree.com', 'square.com'],
    };
  }

  /**
   * Map data flows from scan data
   * @param {Object} scanData - Scan data including pages, scripts, cookies
   * @returns {Object} Data flow analysis
   */
  analyze(scanData) {
    const report = {
      firstParty: {
        domain: this.extractDomain(scanData.url),
        dataPoints: [],
      },
      thirdParty: {
        domains: [],
        byCategory: {},
        total: 0,
      },
      formDataFlows: [],
      scriptFlows: [],
      cookieFlows: [],
      riskAssessment: null,
    };

    // Analyze forms for data collection
    report.formDataFlows = this.analyzeFormFlows(scanData);

    // Analyze script origins
    report.scriptFlows = this.analyzeScriptFlows(scanData);

    // Analyze cookie flows
    report.cookieFlows = this.analyzeCookieFlows(scanData);

    // Compile third-party domains
    report.thirdParty = this.compileThirdPartyDomains(report, scanData.url);

    // Assess risk
    report.riskAssessment = this.assessDataFlowRisk(report);

    // Generate summary
    report.summary = this.generateSummary(report);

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
   * Analyze form submission destinations
   */
  analyzeFormFlows(scanData) {
    const flows = [];
    const siteDomain = this.extractDomain(scanData.url);

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const forms = page.forms || [];

      for (const form of forms) {
        const action = form.action || '';
        let destination = siteDomain;
        let isThirdParty = false;

        if (action && action.startsWith('http')) {
          try {
            destination = new URL(action).hostname;
            isThirdParty = !this.isSameDomain(destination, siteDomain);
          } catch {
            // Invalid URL, assume first-party
          }
        }

        // Identify what data the form collects
        const dataCollected = this.identifyFormDataTypes(form.inputs);

        flows.push({
          pageUrl,
          destination,
          isThirdParty,
          method: form.method?.toUpperCase() || 'GET',
          dataCollected,
          inputCount: form.inputs?.length || 0,
          sensitiveData: this.containsSensitiveFields(form.inputs),
        });
      }
    }

    return flows;
  }

  /**
   * Identify what types of data a form collects
   */
  identifyFormDataTypes(inputs) {
    const dataTypes = new Set();
    const sensitiveTypes = ['password', 'email', 'tel', 'ssn', 'credit', 'card', 'cvv', 'dob', 'birth'];

    for (const input of inputs || []) {
      const type = (input.type || '').toLowerCase();
      const name = (input.name || '').toLowerCase();
      const id = (input.id || '').toLowerCase();
      const label = (input.label || '').toLowerCase();

      // Map common field types
      if (type === 'email' || name.includes('email') || label.includes('email')) {
        dataTypes.add('email');
      }
      if (type === 'password' || name.includes('password')) {
        dataTypes.add('password');
      }
      if (type === 'tel' || name.includes('phone') || name.includes('tel')) {
        dataTypes.add('phone');
      }
      if (name.includes('name') || label.includes('name')) {
        dataTypes.add('name');
      }
      if (name.includes('address') || label.includes('address')) {
        dataTypes.add('address');
      }
      if (name.includes('card') || name.includes('credit') || name.includes('cvv')) {
        dataTypes.add('payment');
      }
      if (name.includes('ssn') || name.includes('social')) {
        dataTypes.add('ssn');
      }
      if (name.includes('dob') || name.includes('birth') || type === 'date') {
        dataTypes.add('birthdate');
      }
    }

    return Array.from(dataTypes);
  }

  /**
   * Check if form contains sensitive fields
   */
  containsSensitiveFields(inputs) {
    const sensitivePatterns = ['password', 'ssn', 'social', 'credit', 'card', 'cvv', 'dob', 'birth', 'health', 'medical'];
    
    for (const input of inputs || []) {
      const combined = `${input.type} ${input.name} ${input.id} ${input.label}`.toLowerCase();
      if (sensitivePatterns.some(p => combined.includes(p))) {
        return true;
      }
    }
    return false;
  }

  /**
   * Analyze script data flows
   */
  analyzeScriptFlows(scanData) {
    const flows = [];
    const siteDomain = this.extractDomain(scanData.url);
    const seenDomains = new Set();

    for (const pageUrl in scanData.pages) {
      const page = scanData.pages[pageUrl];
      const scripts = page.scripts || [];

      for (const script of scripts) {
        const src = script.src || '';
        if (!src) continue;

        try {
          const scriptDomain = new URL(src).hostname;
          
          if (seenDomains.has(scriptDomain)) continue;
          seenDomains.add(scriptDomain);

          const isThirdParty = !this.isSameDomain(scriptDomain, siteDomain);
          const trackerMatch = trackerDatabase.matchDomain(scriptDomain);
          
          flows.push({
            domain: scriptDomain,
            url: src,
            isThirdParty,
            isTracker: trackerMatch?.matched || false,
            category: trackerMatch?.category || 'Unknown',
            purpose: this.inferScriptPurpose(src, trackerMatch),
          });
        } catch {
          // Invalid URL
        }
      }
    }

    return flows;
  }

  /**
   * Infer the purpose of a script
   */
  inferScriptPurpose(url, trackerMatch) {
    if (trackerMatch?.matched) {
      return trackerMatch.description || trackerMatch.category;
    }

    const urlLower = url.toLowerCase();
    
    if (urlLower.includes('analytics') || urlLower.includes('ga.js') || urlLower.includes('gtag')) {
      return 'Analytics - User behavior tracking';
    }
    if (urlLower.includes('pixel') || urlLower.includes('fbevents') || urlLower.includes('ads')) {
      return 'Advertising - Conversion tracking';
    }
    if (urlLower.includes('chat') || urlLower.includes('intercom') || urlLower.includes('zendesk')) {
      return 'Customer Support - Chat widget';
    }
    if (urlLower.includes('stripe') || urlLower.includes('paypal') || urlLower.includes('braintree')) {
      return 'Payments - Payment processing';
    }
    if (urlLower.includes('cdn') || urlLower.includes('cloudflare') || urlLower.includes('fastly')) {
      return 'CDN - Content delivery';
    }
    if (urlLower.includes('recaptcha') || urlLower.includes('hcaptcha')) {
      return 'Security - Bot protection';
    }

    return 'Unknown purpose';
  }

  /**
   * Analyze cookie data flows
   */
  analyzeCookieFlows(scanData) {
    const flows = [];
    const siteDomain = this.extractDomain(scanData.url);
    const cookies = scanData.cookies || [];

    for (const cookie of cookies) {
      const cookieDomain = (cookie.domain || '').replace(/^\./, '');
      const isThirdParty = !this.isSameDomain(cookieDomain, siteDomain);
      const trackerMatch = trackerDatabase.matchDomain(cookieDomain);

      flows.push({
        name: cookie.name,
        domain: cookieDomain,
        isThirdParty,
        isTracker: trackerMatch?.matched || false,
        category: trackerMatch?.category || this.inferCookieCategory(cookie.name),
        expires: cookie.expires,
        httpOnly: cookie.httpOnly,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
      });
    }

    return flows;
  }

  /**
   * Infer cookie category from name
   */
  inferCookieCategory(name) {
    const nameLower = name.toLowerCase();
    
    if (nameLower.includes('_ga') || nameLower.includes('amplitude') || nameLower.includes('mixpanel')) {
      return 'Analytics';
    }
    if (nameLower.includes('_fb') || nameLower.includes('doubleclick') || nameLower.includes('ads')) {
      return 'Advertising';
    }
    if (nameLower.includes('session') || nameLower.includes('auth') || nameLower.includes('csrf')) {
      return 'Essential';
    }
    if (nameLower.includes('pref') || nameLower.includes('theme') || nameLower.includes('locale')) {
      return 'Functional';
    }

    return 'Unknown';
  }

  /**
   * Compile all third-party domains
   */
  compileThirdPartyDomains(report, siteUrl) {
    const siteDomain = this.extractDomain(siteUrl);
    const thirdPartyMap = new Map();

    // From scripts
    for (const flow of report.scriptFlows) {
      if (flow.isThirdParty && !thirdPartyMap.has(flow.domain)) {
        thirdPartyMap.set(flow.domain, {
          domain: flow.domain,
          category: flow.category,
          sources: ['scripts'],
          isTracker: flow.isTracker,
        });
      } else if (flow.isThirdParty) {
        thirdPartyMap.get(flow.domain).sources.push('scripts');
      }
    }

    // From cookies
    for (const flow of report.cookieFlows) {
      if (flow.isThirdParty && !thirdPartyMap.has(flow.domain)) {
        thirdPartyMap.set(flow.domain, {
          domain: flow.domain,
          category: flow.category,
          sources: ['cookies'],
          isTracker: flow.isTracker,
        });
      } else if (flow.isThirdParty) {
        const existing = thirdPartyMap.get(flow.domain);
        if (existing && !existing.sources.includes('cookies')) {
          existing.sources.push('cookies');
        }
      }
    }

    // From form actions
    for (const flow of report.formDataFlows) {
      if (flow.isThirdParty && !thirdPartyMap.has(flow.destination)) {
        thirdPartyMap.set(flow.destination, {
          domain: flow.destination,
          category: 'Form Submission',
          sources: ['forms'],
          dataTypes: flow.dataCollected,
        });
      }
    }

    const domains = Array.from(thirdPartyMap.values());
    const byCategory = {};
    
    for (const domain of domains) {
      if (!byCategory[domain.category]) {
        byCategory[domain.category] = [];
      }
      byCategory[domain.category].push(domain.domain);
    }

    return {
      domains,
      byCategory,
      total: domains.length,
    };
  }

  /**
   * Check if two domains are the same (including subdomains)
   */
  isSameDomain(domain1, domain2) {
    const d1 = domain1.toLowerCase();
    const d2 = domain2.toLowerCase();
    
    return d1 === d2 || 
           d1.endsWith('.' + d2) || 
           d2.endsWith('.' + d1);
  }

  /**
   * Assess overall data flow risk
   */
  assessDataFlowRisk(report) {
    let riskScore = 0;
    const riskFactors = [];

    // Third-party domains
    if (report.thirdParty.total > 10) {
      riskScore += 20;
      riskFactors.push(`High number of third-party connections (${report.thirdParty.total})`);
    } else if (report.thirdParty.total > 5) {
      riskScore += 10;
      riskFactors.push(`Moderate third-party connections (${report.thirdParty.total})`);
    }

    // Advertising trackers
    const adTrackers = report.thirdParty.byCategory['Advertising']?.length || 0;
    if (adTrackers > 0) {
      riskScore += adTrackers * 10;
      riskFactors.push(`${adTrackers} advertising tracker(s)`);
    }

    // Sensitive form data
    const sensitiveFormFlows = report.formDataFlows.filter(f => f.sensitiveData);
    if (sensitiveFormFlows.length > 0) {
      riskScore += 15;
      riskFactors.push(`${sensitiveFormFlows.length} form(s) collecting sensitive data`);
    }

    // Third-party form submissions
    const thirdPartyForms = report.formDataFlows.filter(f => f.isThirdParty);
    if (thirdPartyForms.length > 0) {
      riskScore += thirdPartyForms.length * 10;
      riskFactors.push(`${thirdPartyForms.length} form(s) submit data to third parties`);
    }

    // Third-party cookies
    const thirdPartyCookies = report.cookieFlows.filter(c => c.isThirdParty && c.isTracker);
    if (thirdPartyCookies.length > 5) {
      riskScore += 15;
      riskFactors.push(`${thirdPartyCookies.length} third-party tracking cookies`);
    }

    // Determine level
    let level = 'low';
    if (riskScore >= 50) {
      level = 'high';
    } else if (riskScore >= 25) {
      level = 'moderate';
    }

    return {
      score: riskScore,
      level,
      factors: riskFactors,
    };
  }

  /**
   * Generate human-readable summary
   */
  generateSummary(report) {
    return {
      thirdPartyDomains: report.thirdParty.total,
      formsCollectingData: report.formDataFlows.length,
      sensitiveDataForms: report.formDataFlows.filter(f => f.sensitiveData).length,
      trackingScripts: report.scriptFlows.filter(s => s.isTracker).length,
      thirdPartyCookies: report.cookieFlows.filter(c => c.isThirdParty).length,
      riskLevel: report.riskAssessment.level,
      topCategories: Object.entries(report.thirdParty.byCategory)
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 3)
        .map(([cat, domains]) => `${cat}: ${domains.length}`),
    };
  }
}

module.exports = DataFlowMapper;





