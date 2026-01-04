const pool = require('./connection');

async function seed() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Insert Laws
    const laws = [
      { code: 'GDPR', name: 'General Data Protection Regulation', jurisdiction: 'EU', description: 'EU regulation on data protection and privacy' },
      { code: 'EPRIVACY', name: 'ePrivacy Directive', jurisdiction: 'EU', description: 'EU directive on privacy in electronic communications' },
      { code: 'ADA', name: 'Americans with Disabilities Act', jurisdiction: 'US', description: 'US law requiring accessible websites' },
      { code: 'CALOPPA', name: 'California Online Privacy Protection Act', jurisdiction: 'US', description: 'California law requiring privacy policies' },
      { code: 'COPPA', name: 'Children\'s Online Privacy Protection Act', jurisdiction: 'US', description: 'US law protecting children\'s privacy' },
    ];
    
    for (const law of laws) {
      await client.query(
        'INSERT INTO laws (code, name, jurisdiction, description) VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING',
        [law.code, law.name, law.jurisdiction, law.description]
      );
    }
    
    // Get law IDs for rules
    const lawResults = await client.query('SELECT id, code FROM laws');
    const lawMap = {};
    lawResults.rows.forEach(row => {
      lawMap[row.code] = row.id;
    });
    
    // Insert Rules
    const rules = [
      // GDPR Rules
      {
        law_code: 'GDPR',
        code: 'GDPR_COOKIE_CONSENT',
        requirement: 'Obtain consent before setting non-essential cookies',
        condition: 'Tracking scripts or cookies are set before user consent',
        severity: 'high',
        explanation: 'GDPR requires explicit consent before processing personal data through cookies or tracking scripts.',
        remediation: 'Implement a cookie consent banner that blocks non-essential cookies until user provides consent.'
      },
      {
        law_code: 'GDPR',
        code: 'GDPR_PRIVACY_POLICY',
        requirement: 'Display a comprehensive privacy policy',
        condition: 'Privacy policy page is missing or incomplete',
        severity: 'high',
        explanation: 'GDPR requires websites to provide clear information about data processing activities.',
        remediation: 'Create a privacy policy that explains what data you collect, how you use it, and user rights under GDPR.'
      },
      {
        law_code: 'GDPR',
        code: 'GDPR_DATA_RIGHTS',
        requirement: 'Provide information about data subject rights',
        condition: 'Privacy policy does not mention GDPR rights (access, deletion, portability, etc.)',
        severity: 'medium',
        explanation: 'GDPR grants users specific rights regarding their personal data that must be communicated.',
        remediation: 'Add a section to your privacy policy explaining GDPR rights and how users can exercise them.'
      },
      
      // ePrivacy Rules
      {
        law_code: 'EPRIVACY',
        code: 'EPRIVACY_COOKIE_BANNER',
        requirement: 'Show cookie consent banner for EU visitors',
        condition: 'No cookie consent mechanism detected',
        severity: 'high',
        explanation: 'The ePrivacy Directive requires explicit consent for non-essential cookies.',
        remediation: 'Implement a cookie consent banner that appears for EU visitors and blocks cookies until consent is given.'
      },
      
      // ADA Rules
      {
        law_code: 'ADA',
        code: 'ADA_ALT_TEXT',
        requirement: 'Provide alt text for images',
        condition: 'Images missing alt attributes',
        severity: 'medium',
        explanation: 'Screen readers require alt text to describe images to visually impaired users.',
        remediation: 'Add descriptive alt attributes to all images. Use empty alt="" for decorative images.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_FORM_LABELS',
        requirement: 'Label all form inputs',
        condition: 'Form inputs missing associated labels',
        severity: 'high',
        explanation: 'Form inputs must be properly labeled for screen readers and keyboard navigation.',
        remediation: 'Associate labels with all form inputs using <label> elements or aria-label attributes.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_HEADING_STRUCTURE',
        requirement: 'Use proper heading hierarchy',
        condition: 'Heading structure is incorrect (skipping levels, missing h1)',
        severity: 'medium',
        explanation: 'Proper heading hierarchy helps screen reader users navigate page content.',
        remediation: 'Ensure headings follow a logical hierarchy (h1 → h2 → h3) without skipping levels.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_KEYBOARD_NAVIGATION',
        requirement: 'Ensure keyboard accessibility',
        condition: 'Interactive elements not keyboard accessible',
        severity: 'high',
        explanation: 'All interactive elements must be accessible via keyboard navigation.',
        remediation: 'Test keyboard navigation and ensure all buttons, links, and forms are keyboard accessible.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_COLOR_CONTRAST',
        requirement: 'Meet WCAG color contrast requirements',
        condition: 'Text does not meet minimum contrast ratios',
        severity: 'medium',
        explanation: 'Low color contrast makes text difficult to read for users with visual impairments.',
        remediation: 'Ensure text meets WCAG AA contrast ratios (4.5:1 for normal text, 3:1 for large text).'
      },
      
      // CalOPPA Rules
      {
        law_code: 'CALOPPA',
        code: 'CALOPPA_PRIVACY_POLICY',
        requirement: 'Display a privacy policy link on homepage',
        condition: 'Privacy policy link not found on homepage',
        severity: 'high',
        explanation: 'CalOPPA requires websites to conspicuously post a privacy policy.',
        remediation: 'Add a clear link to your privacy policy in the footer or header of your homepage.'
      },
      {
        law_code: 'CALOPPA',
        code: 'CALOPPA_POLICY_CONTENT',
        requirement: 'Privacy policy must include required disclosures',
        condition: 'Privacy policy missing required CalOPPA disclosures',
        severity: 'medium',
        explanation: 'CalOPPA requires specific information about data collection and sharing practices.',
        remediation: 'Ensure your privacy policy includes information about what data you collect, how you use it, and with whom you share it.'
      },
      
      // COPPA Rules (conditional - only if site targets children)
      {
        law_code: 'COPPA',
        code: 'COPPA_AGE_VERIFICATION',
        requirement: 'Verify user age if collecting data from children',
        condition: 'Site appears to target children but lacks age verification',
        severity: 'high',
        explanation: 'COPPA requires age verification before collecting personal information from children under 13.',
        remediation: 'Implement age verification and obtain parental consent before collecting data from children.'
      },
    ];
    
    for (const rule of rules) {
      const lawId = lawMap[rule.law_code];
      if (lawId) {
        await client.query(
          `INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (code) DO NOTHING`,
          [lawId, rule.code, rule.requirement, rule.condition, rule.severity, rule.explanation, rule.remediation]
        );
      }
    }
    
    await client.query('COMMIT');
    console.log('✅ Database seeded successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seed().catch(console.error);
}

module.exports = seed;

