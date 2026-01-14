/**
 * Tracker Database
 * Matches scripts and domains against known trackers
 */

const fs = require('fs');
const path = require('path');

class TrackerDatabase {
  constructor() {
    this.trackers = null;
    this.domainIndex = {};
    this.scriptPatterns = [];
    this.loaded = false;
  }

  /**
   * Load tracker database from JSON file
   */
  load() {
    if (this.loaded) return;

    try {
      const dataPath = path.join(__dirname, '../data/trackers.json');
      const data = fs.readFileSync(dataPath, 'utf8');
      this.trackers = JSON.parse(data);
      
      // Build domain index for fast lookups
      this.buildDomainIndex();
      
      // Build script pattern list
      this.buildScriptPatterns();
      
      this.loaded = true;
      console.log(`Tracker database loaded: ${Object.keys(this.domainIndex).length} domains, ${this.scriptPatterns.length} script patterns`);
    } catch (error) {
      console.error('Failed to load tracker database:', error.message);
      this.trackers = { categories: {}, scripts: {} };
      this.loaded = true;
    }
  }

  /**
   * Build index of domains to categories for fast lookup
   */
  buildDomainIndex() {
    for (const [category, data] of Object.entries(this.trackers.categories)) {
      for (const domain of data.domains) {
        this.domainIndex[domain.toLowerCase()] = {
          category,
          description: data.description,
        };
      }
    }
  }

  /**
   * Build script pattern list
   */
  buildScriptPatterns() {
    for (const [name, config] of Object.entries(this.trackers.scripts)) {
      for (const pattern of config.patterns) {
        this.scriptPatterns.push({
          name,
          pattern: pattern.toLowerCase(),
          regex: new RegExp(pattern.replace(/\./g, '\\.').replace(/\//g, '\\/'), 'i'),
          category: config.category,
          severity: config.severity,
        });
      }
    }
  }

  /**
   * Match a domain against known trackers
   * @param {string} domain - Domain to check
   * @returns {Object|null} Tracker info if matched
   */
  matchDomain(domain) {
    this.load();
    
    const normalizedDomain = domain.replace(/^\./, '').toLowerCase();
    
    // Direct match
    if (this.domainIndex[normalizedDomain]) {
      return {
        matched: true,
        domain: normalizedDomain,
        ...this.domainIndex[normalizedDomain],
      };
    }
    
    // Check if it's a subdomain of a known tracker
    const parts = normalizedDomain.split('.');
    for (let i = 1; i < parts.length; i++) {
      const parentDomain = parts.slice(i).join('.');
      if (this.domainIndex[parentDomain]) {
        return {
          matched: true,
          domain: parentDomain,
          subdomain: normalizedDomain,
          ...this.domainIndex[parentDomain],
        };
      }
    }
    
    return null;
  }

  /**
   * Match a script URL against known trackers
   * @param {string} scriptUrl - Script URL to check
   * @returns {Object|null} Tracker info if matched
   */
  matchScript(scriptUrl) {
    this.load();
    
    const normalizedUrl = scriptUrl.toLowerCase();
    
    for (const pattern of this.scriptPatterns) {
      if (pattern.regex.test(normalizedUrl) || normalizedUrl.includes(pattern.pattern)) {
        return {
          matched: true,
          name: pattern.name,
          category: pattern.category,
          severity: pattern.severity,
          url: scriptUrl,
        };
      }
    }
    
    // Also check domain
    try {
      const url = new URL(scriptUrl);
      return this.matchDomain(url.hostname);
    } catch {
      return null;
    }
  }

  /**
   * Analyze all scripts from a scan
   * @param {Array} scripts - Array of script objects with src
   * @returns {Object} Analysis report
   */
  analyzeScripts(scripts) {
    this.load();
    
    const report = {
      total: scripts.length,
      trackers: [],
      byCategory: {
        Advertising: [],
        Analytics: [],
        Social: [],
        Fingerprinting: [],
        Content: [],
        Unknown: [],
      },
      summary: {
        Advertising: 0,
        Analytics: 0,
        Social: 0,
        Fingerprinting: 0,
        Content: 0,
        Unknown: 0,
      },
    };

    for (const script of scripts) {
      const src = script.src || '';
      if (!src) continue;

      const match = this.matchScript(src);
      
      if (match && match.matched) {
        const tracker = {
          url: src,
          name: match.name || this.extractDomainName(src),
          category: match.category,
          severity: match.severity || this.getSeverityForCategory(match.category),
        };
        
        report.trackers.push(tracker);
        report.byCategory[match.category].push(tracker);
        report.summary[match.category]++;
      }
    }

    return report;
  }

  /**
   * Analyze network requests for trackers
   * @param {Array} requests - Array of request URLs
   * @returns {Object} Analysis report
   */
  analyzeRequests(requests) {
    this.load();
    
    const report = {
      total: requests.length,
      trackers: [],
      byCategory: {},
      domains: new Set(),
    };

    for (const url of requests) {
      try {
        const parsedUrl = new URL(url);
        const match = this.matchDomain(parsedUrl.hostname);
        
        if (match && match.matched) {
          if (!report.domains.has(match.domain)) {
            report.domains.add(match.domain);
            report.trackers.push({
              domain: match.domain,
              category: match.category,
              description: match.description,
            });
            
            if (!report.byCategory[match.category]) {
              report.byCategory[match.category] = [];
            }
            report.byCategory[match.category].push(match.domain);
          }
        }
      } catch {
        // Invalid URL, skip
      }
    }

    report.domains = Array.from(report.domains);
    return report;
  }

  /**
   * Extract domain name from URL for display
   */
  extractDomainName(url) {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.hostname;
    } catch {
      return 'unknown';
    }
  }

  /**
   * Get default severity for a category
   */
  getSeverityForCategory(category) {
    const severities = {
      Advertising: 'high',
      Analytics: 'medium',
      Social: 'medium',
      Fingerprinting: 'high',
      Content: 'low',
    };
    return severities[category] || 'medium';
  }

  /**
   * Get all categories
   */
  getCategories() {
    this.load();
    return Object.keys(this.trackers.categories);
  }

  /**
   * Get all domains for a category
   */
  getDomainsForCategory(category) {
    this.load();
    return this.trackers.categories[category]?.domains || [];
  }

  /**
   * Check if domain is a known tracker
   */
  isTracker(domain) {
    const match = this.matchDomain(domain);
    return match && match.matched;
  }

  /**
   * Generate a privacy risk assessment based on trackers found
   */
  assessPrivacyRisk(scriptReport) {
    const risk = {
      level: 'low',
      score: 0,
      factors: [],
    };

    // Advertising trackers are high risk
    if (scriptReport.summary.Advertising > 0) {
      risk.score += scriptReport.summary.Advertising * 10;
      risk.factors.push(`${scriptReport.summary.Advertising} advertising tracker(s) detected`);
    }

    // Analytics with many providers
    if (scriptReport.summary.Analytics > 2) {
      risk.score += (scriptReport.summary.Analytics - 2) * 5;
      risk.factors.push(`${scriptReport.summary.Analytics} analytics tools (excessive)`);
    } else if (scriptReport.summary.Analytics > 0) {
      risk.score += scriptReport.summary.Analytics * 2;
    }

    // Fingerprinting is high risk
    if (scriptReport.summary.Fingerprinting > 0) {
      risk.score += scriptReport.summary.Fingerprinting * 15;
      risk.factors.push(`${scriptReport.summary.Fingerprinting} fingerprinting script(s) detected`);
    }

    // Social widgets
    if (scriptReport.summary.Social > 0) {
      risk.score += scriptReport.summary.Social * 3;
    }

    // Determine level
    if (risk.score >= 30) {
      risk.level = 'high';
    } else if (risk.score >= 15) {
      risk.level = 'moderate';
    } else {
      risk.level = 'low';
    }

    return risk;
  }
}

module.exports = new TrackerDatabase();





