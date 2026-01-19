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
      { code: 'CCPA', name: 'California Consumer Privacy Act / CPRA', jurisdiction: 'US', description: 'California law giving consumers control over their personal information' },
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
      {
        law_code: 'ADA',
        code: 'ADA_LINK_TEXT',
        requirement: 'Use descriptive link text',
        condition: 'Links use vague or non-descriptive text like "click here" or "read more"',
        severity: 'medium',
        explanation: 'Screen reader users often navigate by links alone. Vague link text like "click here" provides no context about the destination.',
        remediation: 'Replace generic link text with descriptive text that explains where the link goes, e.g., "View our pricing plans" instead of "Click here".'
      },
      {
        law_code: 'ADA',
        code: 'ADA_LANG_ATTRIBUTE',
        requirement: 'Specify page language',
        condition: 'HTML element is missing the lang attribute',
        severity: 'medium',
        explanation: 'Screen readers use the lang attribute to properly pronounce content. Missing language specification can cause incorrect pronunciation.',
        remediation: 'Add the lang attribute to the <html> element, e.g., <html lang="en"> for English content.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_LANDMARKS',
        requirement: 'Use ARIA landmarks for page regions',
        condition: 'Page is missing semantic landmark regions (main, nav, header)',
        severity: 'low',
        explanation: 'ARIA landmarks help screen reader users navigate and understand page structure by identifying regions like navigation, main content, and footer.',
        remediation: 'Use HTML5 semantic elements (main, nav, header, footer) or ARIA landmark roles to identify page regions.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_FOCUS_VISIBLE',
        requirement: 'Ensure focus indicators are visible',
        condition: 'CSS removes or hides focus outlines on interactive elements',
        severity: 'medium',
        explanation: 'Keyboard users rely on visible focus indicators to know which element is currently selected. Removing focus outlines makes navigation impossible for keyboard users.',
        remediation: 'Do not remove focus outlines with CSS (outline: none). If customizing focus styles, ensure they are clearly visible with sufficient contrast.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_SKIP_NAV',
        requirement: 'Provide skip navigation link',
        condition: 'Page lacks a skip-to-content link for keyboard users',
        severity: 'low',
        explanation: 'Skip navigation links allow keyboard users to bypass repetitive navigation and jump directly to main content.',
        remediation: 'Add a "Skip to main content" link as the first focusable element on the page that jumps to the main content area.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_MEDIA_CAPTIONS',
        requirement: 'Provide captions for video/audio content',
        condition: 'Video or audio content lacks captions or transcripts',
        severity: 'high',
        explanation: 'WCAG 1.2.2 requires captions for pre-recorded audio content in synchronized media. Deaf and hard-of-hearing users rely on captions to understand video content.',
        remediation: 'Add synchronized captions to all video content. Provide transcripts for audio-only content. For YouTube/Vimeo embeds, enable captions in the player settings.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_TOUCH_TARGETS',
        requirement: 'Ensure adequate touch target size',
        condition: 'Interactive elements are too small for reliable touch interaction',
        severity: 'medium',
        explanation: 'WCAG 2.5.5 requires touch targets to be at least 44x44 CSS pixels to be easily tappable on mobile devices. Small targets cause difficulty for users with motor impairments.',
        remediation: 'Ensure all buttons, links, and interactive elements are at least 44x44 CSS pixels. Add padding to increase touch area if needed.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_ARIA_VALID',
        requirement: 'Use valid ARIA attributes',
        condition: 'ARIA attributes are invalid, misused, or missing required values',
        severity: 'medium',
        explanation: 'Invalid ARIA usage can actually make accessibility worse by confusing screen readers. ARIA attributes must follow the specification.',
        remediation: 'Review and fix ARIA attributes according to the WAI-ARIA specification. Use native HTML elements when possible instead of ARIA roles.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_FOCUS_ORDER',
        requirement: 'Maintain logical focus order',
        condition: 'Tab order does not follow a logical or visual sequence',
        severity: 'medium',
        explanation: 'WCAG 2.4.3 requires focus order to be meaningful. Illogical tab order confuses keyboard users and makes navigation difficult.',
        remediation: 'Ensure focus order follows the visual layout. Avoid using positive tabindex values. Fix any elements that trap keyboard focus.'
      },
      {
        law_code: 'ADA',
        code: 'ADA_COLOR_CONTRAST_ACTUAL',
        requirement: 'Meet WCAG color contrast standards (measured)',
        condition: 'Text fails to meet WCAG AA contrast ratio requirements',
        severity: 'high',
        explanation: 'WCAG 1.4.3 requires a contrast ratio of at least 4.5:1 for normal text and 3:1 for large text. Low contrast makes content difficult to read.',
        remediation: 'Increase the contrast ratio between text and background colors. Use tools like WebAIM Contrast Checker to verify compliance.'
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
      
      // CCPA/CPRA Rules
      {
        law_code: 'CCPA',
        code: 'CCPA_DO_NOT_SELL',
        requirement: 'Provide "Do Not Sell/Share My Personal Information" link',
        condition: 'Website uses tracking technologies but lacks a Do Not Sell link',
        severity: 'high',
        explanation: 'CCPA requires businesses that sell or share personal information to provide a clear opt-out mechanism for California consumers.',
        remediation: 'Add a "Do Not Sell or Share My Personal Information" link to your homepage footer and implement an opt-out mechanism.'
      },
      {
        law_code: 'CCPA',
        code: 'CCPA_PRIVACY_RIGHTS',
        requirement: 'Disclose CCPA privacy rights in privacy policy',
        condition: 'Privacy policy does not adequately disclose California consumer rights',
        severity: 'medium',
        explanation: 'CCPA requires businesses to inform California consumers of their rights including access, deletion, and opt-out.',
        remediation: 'Update your privacy policy to include CCPA-specific disclosures about consumer rights and how to exercise them.'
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

