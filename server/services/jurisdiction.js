const pool = require('../db/connection');

class JurisdictionService {
  async determineJurisdictions(websiteData, userCompanyLocation) {
    const jurisdictions = [];
    const confidence = {};

    // Start with user-selected company location
    if (userCompanyLocation) {
      const userJurisdictions = this.getJurisdictionsFromLocation(userCompanyLocation);
      userJurisdictions.forEach(j => {
        if (!jurisdictions.includes(j)) {
          jurisdictions.push(j);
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

    // Language-based detection
    if (language.startsWith('en')) {
      // Could be US or UK, but we'll rely on other signals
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

    // Default: if no clear signals, assume US if company is in US
    if (jurisdictions.length === 0 && userCompanyLocation) {
      const location = userCompanyLocation.toLowerCase();
      if (location.includes('united states') || location.includes('usa') || location.includes('us')) {
        jurisdictions.push('US');
        confidence['US'] = 'medium';
      }
    }

    // Always include US if company is in US (for CalOPPA, ADA)
    if (userCompanyLocation) {
      const location = userCompanyLocation.toLowerCase();
      if (location.includes('united states') || location.includes('usa') || location.includes('us') || location.includes('california')) {
        if (!jurisdictions.includes('US')) {
          jurisdictions.push('US');
          confidence['US'] = 'high';
        }
      }
    }

    return {
      jurisdictions: [...new Set(jurisdictions)],
      confidence,
    };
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
    
    for (const jurisdiction of jurisdictions) {
      if (jurisdiction === 'EU') {
        laws.push('GDPR', 'EPRIVACY');
      } else if (jurisdiction === 'US') {
        laws.push('ADA', 'CALOPPA');
        // COPPA is conditional, will be checked separately
      }
    }

    // Get law details from database
    const result = await pool.query(
      'SELECT * FROM laws WHERE code = ANY($1)',
      [laws]
    );

    return result.rows;
  }
}

module.exports = new JurisdictionService();






