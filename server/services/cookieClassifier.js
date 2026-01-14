/**
 * Cookie Classifier
 * Categorizes cookies by purpose for GDPR/privacy compliance analysis
 */

class CookieClassifier {
  constructor() {
    // Known cookie patterns by category
    this.patterns = {
      strictly_necessary: {
        patterns: [
          /^session/i, /^sess_/i, /^auth/i, /^csrf/i, /^xsrf/i,
          /^token/i, /^jwt/i, /^login/i, /^cart/i, /^checkout/i,
          /^cookie_?consent/i, /^gdpr/i, /^cc_cookie/i,
          /^asp\.net_sessionid$/i, /^jsessionid$/i, /^phpsessid$/i,
          /^laravel_session$/i, /^connect\.sid$/i,
          /^__stripe/i, /^__paypal/i,
        ],
        description: 'Essential for website functionality',
      },
      analytics: {
        patterns: [
          /^_ga/i, /^_gid$/i, /^_gat/i, /^_gcl/i, /^__utm/i,
          /^_hjid/i, /^_hjSession/i, /^_hjAbsoluteSession/i, // Hotjar
          /^amplitude/i, /^mp_/i, // Mixpanel
          /^_pk_/i, // Matomo/Piwik
          /^ajs_/i, // Segment
          /^_clck/i, /^_clsk/i, // Clarity
          /^_hj/i, // Hotjar
          /^fs_uid/i, // FullStory
          /^__hssc/i, /^__hssrc/i, /^__hstc/i, /^hubspotutk/i, // HubSpot
          /^_vis_opt/i, /^_vwo/i, // VWO
          /^optimizely/i,
          /^heap/i,
          /^plausible/i,
        ],
        description: 'Used to collect analytics data',
      },
      marketing: {
        patterns: [
          /^_fbp/i, /^_fbc/i, /^fr$/i, // Facebook
          /^_gcl_/i, /^gclid/i, // Google Ads
          /^IDE$/i, /^DSID$/i, /^test_cookie$/i, // DoubleClick
          /^_pin_unauth/i, // Pinterest
          /^_tt_/i, // TikTok
          /^__gads/i, /^__gpi/i, // Google Ads
          /^li_/i, /^bcookie/i, /^bscookie/i, // LinkedIn
          /^_uetsid/i, /^_uetvid/i, // Bing
          /^_rdt_/i, // Reddit
          /^_twclid/i, // Twitter
          /^taboola/i, /^outbrain/i,
          /^criteo/i,
          /^MUID$/i, // Microsoft
          /^personalization_id$/i, // Twitter
          /^1P_JAR$/i, /^CONSENT$/i, /^NID$/i, // Google
          /^_kuid_/i, // Krux
          /^anj$/i, /^uuid2$/i, // AppNexus
        ],
        description: 'Used for advertising and tracking across sites',
      },
      functional: {
        patterns: [
          /^locale/i, /^lang/i, /^language/i,
          /^timezone/i, /^tz$/i,
          /^theme/i, /^dark_?mode/i,
          /^pref/i, /^preferences/i,
          /^font_?size/i,
          /^sidebar/i, /^collapsed/i,
          /^remember/i,
          /^recently_?viewed/i,
        ],
        description: 'Remembers user preferences',
      },
      social: {
        patterns: [
          /^__fb/i, // Facebook
          /^guest_id/i, // Twitter
          /^twid$/i, /^twtr/i,
          /^lidc$/i, // LinkedIn
          /^datr$/i, /^sb$/i, // Facebook
        ],
        description: 'Social media integration cookies',
      },
      fingerprinting: {
        patterns: [
          /^_cf_bm$/i, /^cf_clearance$/i, // Cloudflare
          /^__cf_bm$/i,
          /^ak_bmsc$/i, /^bm_sv$/i, /^bm_sz$/i, // Akamai
          /^_px/i, // PerimeterX
          /^datadome/i,
          /^incap_ses/i, /^visid_incap/i, // Imperva
          /^_abck$/i,
        ],
        description: 'Browser fingerprinting and bot detection',
      },
    };

    // Known third-party cookie domains
    this.thirdPartyDomains = {
      analytics: [
        'google-analytics.com', 'analytics.google.com', 'googletagmanager.com',
        'hotjar.com', 'amplitude.com', 'mixpanel.com', 'segment.com',
        'heapanalytics.com', 'fullstory.com', 'clarity.ms',
        'plausible.io', 'matomo.cloud',
      ],
      marketing: [
        'doubleclick.net', 'googlesyndication.com', 'googleadservices.com',
        'facebook.com', 'facebook.net', 'connect.facebook.net',
        'ads.linkedin.com', 'linkedin.com', 'snap.licdn.com',
        'ads.twitter.com', 'twitter.com', 'analytics.twitter.com',
        'tiktok.com', 'analytics.tiktok.com',
        'criteo.com', 'criteo.net',
        'taboola.com', 'outbrain.com',
        'bing.com', 'bat.bing.com',
        'pinterest.com', 'ct.pinterest.com',
      ],
      social: [
        'facebook.com', 'twitter.com', 'linkedin.com', 'instagram.com',
        'pinterest.com', 'reddit.com', 'tumblr.com',
      ],
    };
  }

  /**
   * Classify a single cookie
   * @param {Object} cookie - Cookie object with name, domain, etc.
   * @returns {Object} Classification result
   */
  classifyCookie(cookie) {
    const name = cookie.name || '';
    const domain = cookie.domain || '';
    
    // Check against patterns
    for (const [category, config] of Object.entries(this.patterns)) {
      for (const pattern of config.patterns) {
        if (pattern.test(name)) {
          return {
            category,
            description: config.description,
            confidence: 'high',
            isThirdParty: this.isThirdPartyCookie(domain, cookie.siteDomain),
          };
        }
      }
    }

    // Check domain-based classification
    const domainCategory = this.classifyByDomain(domain);
    if (domainCategory) {
      return {
        category: domainCategory,
        description: this.patterns[domainCategory]?.description || 'Third-party cookie',
        confidence: 'medium',
        isThirdParty: true,
      };
    }

    // Unknown cookie
    return {
      category: 'unknown',
      description: 'Purpose could not be automatically determined',
      confidence: 'low',
      isThirdParty: this.isThirdPartyCookie(domain, cookie.siteDomain),
    };
  }

  /**
   * Classify by domain
   */
  classifyByDomain(domain) {
    const normalizedDomain = domain.replace(/^\./, '').toLowerCase();
    
    for (const [category, domains] of Object.entries(this.thirdPartyDomains)) {
      if (domains.some(d => normalizedDomain.includes(d) || normalizedDomain.endsWith(d))) {
        return category;
      }
    }
    
    return null;
  }

  /**
   * Check if cookie is third-party
   */
  isThirdPartyCookie(cookieDomain, siteDomain) {
    if (!cookieDomain || !siteDomain) return true;
    
    const normalizedCookie = cookieDomain.replace(/^\./, '').toLowerCase();
    const normalizedSite = siteDomain.replace(/^\./, '').toLowerCase();
    
    // Same domain or subdomain
    if (normalizedCookie === normalizedSite || 
        normalizedSite.endsWith('.' + normalizedCookie) ||
        normalizedCookie.endsWith('.' + normalizedSite)) {
      return false;
    }
    
    return true;
  }

  /**
   * Classify all cookies from a scan
   * @param {Array} cookies - Array of cookie objects
   * @param {string} siteDomain - The domain being scanned
   * @returns {Object} Classification report
   */
  classifyAll(cookies, siteDomain) {
    const report = {
      total: cookies.length,
      byCategory: {
        strictly_necessary: [],
        analytics: [],
        marketing: [],
        functional: [],
        social: [],
        fingerprinting: [],
        unknown: [],
      },
      summary: {
        strictly_necessary: 0,
        analytics: 0,
        marketing: 0,
        functional: 0,
        social: 0,
        fingerprinting: 0,
        unknown: 0,
      },
      thirdPartyCount: 0,
      consentRequired: 0,
    };

    for (const cookie of cookies) {
      const classification = this.classifyCookie({ ...cookie, siteDomain });
      
      report.byCategory[classification.category].push({
        name: cookie.name,
        domain: cookie.domain,
        ...classification,
        expires: cookie.expires,
        httpOnly: cookie.httpOnly,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
      });
      
      report.summary[classification.category]++;
      
      if (classification.isThirdParty) {
        report.thirdPartyCount++;
      }
      
      // Consent required for non-essential cookies
      if (!['strictly_necessary'].includes(classification.category)) {
        report.consentRequired++;
      }
    }

    return report;
  }

  /**
   * Check if cookies are set before consent
   * @param {Object} report - Cookie classification report
   * @returns {Object} Consent violation findings
   */
  checkConsentViolations(report) {
    const violations = {
      hasViolation: false,
      nonEssentialBeforeConsent: 0,
      details: [],
    };

    const nonEssentialCategories = ['analytics', 'marketing', 'social', 'fingerprinting'];
    
    for (const category of nonEssentialCategories) {
      const cookies = report.byCategory[category];
      if (cookies.length > 0) {
        violations.hasViolation = true;
        violations.nonEssentialBeforeConsent += cookies.length;
        violations.details.push({
          category,
          count: cookies.length,
          cookies: cookies.map(c => c.name),
        });
      }
    }

    return violations;
  }

  /**
   * Generate human-readable summary
   */
  generateSummary(report) {
    const lines = [];
    
    lines.push(`Total cookies found: ${report.total}`);
    lines.push(`Third-party cookies: ${report.thirdPartyCount}`);
    lines.push(`Consent required for: ${report.consentRequired} cookies`);
    lines.push('');
    lines.push('Breakdown by category:');
    
    for (const [category, count] of Object.entries(report.summary)) {
      if (count > 0) {
        const label = category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        lines.push(`  - ${label}: ${count}`);
      }
    }

    return lines.join('\n');
  }
}

module.exports = CookieClassifier;





