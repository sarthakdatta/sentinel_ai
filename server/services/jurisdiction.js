const pool = require('../db/connection');

class JurisdictionService {
  async determineJurisdictions(websiteData, userCompanyLocation) {
    const jurisdictions = [];
    const confidence = {};

    // ALWAYS include US jurisdiction for ADA accessibility checks
    // Accessibility is critical for all websites and should always be evaluated
    jurisdictions.push('US');
    confidence['US'] = 'baseline';

    // Start with user-selected company location
    if (userCompanyLocation) {
      const userJurisdictions = this.getJurisdictionsFromLocation(userCompanyLocation);
      userJurisdictions.forEach(j => {
        if (!jurisdictions.includes(j)) {
          jurisdictions.push(j);
          confidence[j] = 'high';
        } else {
          // Upgrade confidence if user explicitly selected this location
          confidence[j] = 'high';
        }
      });
    }

    // Analyze website signals
    const url = websiteData.url || '';
    const tld = this.extractTLD(url);
    const language = websiteData.metadata?.language || '';
    const pages = websiteData.pages || {};

    // TLD-based detection
    if (tld === '.eu') {
      if (!jurisdictions.includes('EU')) {
        jurisdictions.push('EU');
        confidence['EU'] = 'high';
      }
    } else if (['.uk', '.co.uk'].includes(tld)) {
      if (!jurisdictions.includes('UK')) {
        jurisdictions.push('UK');
        confidence['UK'] = 'medium';
      }
      // UK still subject to GDPR-like requirements
      if (!jurisdictions.includes('EU')) {
        jurisdictions.push('EU');
        confidence['EU'] = 'medium';
      }
    }
    
    // Common US TLDs
    if (['.com', '.net', '.org', '.io', '.co'].includes(tld)) {
      // These are commonly used by US companies
      if (!jurisdictions.includes('US')) {
        jurisdictions.push('US');
      }
      confidence['US'] = confidence['US'] === 'baseline' ? 'medium' : confidence['US'];
    }

    // Language-based detection
    if (language.startsWith('en')) {
      // English could be US, UK, or other - check for specific indicators
      // Default to including both US and potentially EU for global reach
      if (!jurisdictions.includes('US')) {
        jurisdictions.push('US');
      }
    } else if (['de', 'fr', 'es', 'it', 'nl', 'pl'].includes(language.substring(0, 2))) {
      if (!jurisdictions.includes('EU')) {
        jurisdictions.push('EU');
        confidence['EU'] = 'medium';
      }
    }

    // Content-based detection (check for GDPR mentions, EU addresses, etc.)
    const allText = this.extractTextFromPages(pages);
    if (this.containsEUIndicators(allText)) {
      if (!jurisdictions.includes('EU')) {
        jurisdictions.push('EU');
        confidence['EU'] = confidence['EU'] || 'low';
      }
    }
    
    // Check for California/CCPA indicators
    if (this.containsCCPAIndicators(allText) || this.hasTrackingTechnologies(websiteData)) {
      // If site has tracking technologies, CCPA may apply if they have CA users
      // This is a signal that privacy compliance is relevant
      if (!jurisdictions.includes('US')) {
        jurisdictions.push('US');
      }
      confidence['US'] = confidence['US'] === 'baseline' ? 'medium' : confidence['US'];
    }

    // Always include US if company is in US (for CalOPPA, ADA)
    if (userCompanyLocation) {
      const location = userCompanyLocation.toLowerCase();
      if (location.includes('united states') || location.includes('usa') || location.includes('us') || location.includes('california')) {
        if (!jurisdictions.includes('US')) {
          jurisdictions.push('US');
        }
        confidence['US'] = 'high';
      }
    }
    
    // If we have trackers/cookies, also apply EU regulations as they have global reach
    if (this.hasTrackingTechnologies(websiteData)) {
      if (!jurisdictions.includes('EU')) {
        jurisdictions.push('EU');
        confidence['EU'] = confidence['EU'] || 'medium';
      }
    }

    return {
      jurisdictions: [...new Set(jurisdictions)],
      confidence,
    };
  }
  
  // Check for CCPA-related content
  containsCCPAIndicators(text) {
    const indicators = [
      'california',
      'ccpa',
      'cpra',
      'do not sell',
      'california consumer privacy',
      'california resident',
    ];
    return indicators.some(indicator => text.includes(indicator.toLowerCase()));
  }
  
  // Check if website has tracking technologies (cookies, third-party scripts)
  hasTrackingTechnologies(websiteData) {
    // Check for trackers detected by scanner
    if (websiteData.trackers && websiteData.trackers.length > 0) {
      return true;
    }
    
    // Check for third-party domains
    if (websiteData.thirdPartyDomains && websiteData.thirdPartyDomains.length > 3) {
      return true;
    }
    
    // Check for non-essential cookies
    if (websiteData.cookieAnalysis) {
      const analysis = websiteData.cookieAnalysis;
      const nonEssential = (analysis.summary?.analytics || 0) + 
                          (analysis.summary?.marketing || 0) +
                          (analysis.summary?.social || 0);
      if (nonEssential > 0) {
        return true;
      }
    }
    
    // Check cookies directly
    if (websiteData.cookies && websiteData.cookies.length > 0) {
      // Check for known tracking cookie patterns
      const trackingPatterns = ['_ga', '_gid', '_fb', 'amplitude', 'mixpanel', 'segment', 'hubspot'];
      for (const cookie of websiteData.cookies) {
        if (trackingPatterns.some(p => cookie.name.toLowerCase().includes(p))) {
          return true;
        }
      }
    }
    
    return false;
  }

  getJurisdictionsFromLocation(location) {
    const loc = location.toLowerCase();
    const jurisdictions = [];

    if (loc.includes('united states') || loc.includes('usa') || loc.includes('us')) {
      jurisdictions.push('US');
    }
    if (loc.includes('california') || loc.includes('ca')) {
      jurisdictions.push('US'); // CalOPPA applies
    }
    if (loc.includes('europe') || loc.includes('eu') || this.isEUCountry(loc)) {
      jurisdictions.push('EU');
    }

    return jurisdictions;
  }

  isEUCountry(location) {
    const euCountries = [
      'austria', 'belgium', 'bulgaria', 'croatia', 'cyprus', 'czech', 'denmark',
      'estonia', 'finland', 'france', 'germany', 'greece', 'hungary', 'ireland',
      'italy', 'latvia', 'lithuania', 'luxembourg', 'malta', 'netherlands',
      'poland', 'portugal', 'romania', 'slovakia', 'slovenia', 'spain', 'sweden'
    ];
    return euCountries.some(country => location.includes(country));
  }

  extractTLD(url) {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      const parts = hostname.split('.');
      if (parts.length >= 2) {
        return '.' + parts.slice(-2).join('.');
      }
      return '.' + parts[parts.length - 1];
    } catch {
      return '';
    }
  }

  extractTextFromPages(pages) {
    let text = '';
    for (const pageKey in pages) {
      const page = pages[pageKey];
      if (page.html) {
        text += page.html.toLowerCase();
      }
    }
    return text;
  }

  containsEUIndicators(text) {
    const indicators = [
      'gdpr',
      'general data protection regulation',
      'european union',
      'eu',
      '€',
      'euro',
      'vat number',
      'registered in',
    ];
    return indicators.some(indicator => text.includes(indicator.toLowerCase()));
  }

  async getApplicableLaws(jurisdictions) {
    const laws = [];
    
    // ALWAYS include ADA for accessibility - this is fundamental
    laws.push('ADA');
    
    for (const jurisdiction of jurisdictions) {
      if (jurisdiction === 'EU') {
        if (!laws.includes('GDPR')) laws.push('GDPR');
        if (!laws.includes('EPRIVACY')) laws.push('EPRIVACY');
      } else if (jurisdiction === 'US') {
        if (!laws.includes('ADA')) laws.push('ADA');
        if (!laws.includes('CALOPPA')) laws.push('CALOPPA');
        // CCPA applies to businesses that meet certain thresholds or sell data
        if (!laws.includes('CCPA')) laws.push('CCPA');
        // COPPA is conditional, will be checked separately
      }
    }
    
    // Remove duplicates
    const uniqueLaws = [...new Set(laws)];

    // Get law details from database
    const result = await pool.query(
      'SELECT * FROM laws WHERE code = ANY($1)',
      [uniqueLaws]
    );

    return result.rows;
  }
}

module.exports = new JurisdictionService();






