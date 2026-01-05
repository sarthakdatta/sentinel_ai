-- Migration: Add CCPA Law and Rules
-- California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA)

-- Add CCPA law entry
INSERT INTO laws (code, name, jurisdiction, description)
VALUES (
  'CCPA',
  'California Consumer Privacy Act',
  'California, United States',
  'California state law that gives California residents rights over their personal information and imposes obligations on businesses that collect, use, or sell personal information.'
)
ON CONFLICT (code) DO NOTHING;

-- Get the CCPA law ID and add rules
DO $$
DECLARE
  ccpa_law_id UUID;
BEGIN
  SELECT id INTO ccpa_law_id FROM laws WHERE code = 'CCPA';

  -- Do Not Sell Link Rule
  INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
  VALUES (
    ccpa_law_id,
    'CCPA_DO_NOT_SELL',
    'Website must provide a Do Not Sell My Personal Information link',
    'Check for presence of Do Not Sell link on homepage',
    'high',
    'CCPA Section 1798.120 requires businesses that sell personal information to provide a clear and conspicuous Do Not Sell My Personal Information link.',
    'Add a clearly visible Do Not Sell My Personal Information link to your homepage footer and implement an opt-out mechanism.'
  )
  ON CONFLICT (code) DO NOTHING;

  -- Privacy Rights Disclosure Rule
  INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
  VALUES (
    ccpa_law_id,
    'CCPA_PRIVACY_RIGHTS',
    'Privacy policy must contain CCPA-required disclosures',
    'Check privacy policy for CCPA consumer rights disclosures',
    'high',
    'CCPA requires privacy policies to disclose California consumer rights including right to know, delete, and opt-out.',
    'Update your privacy policy to include required CCPA disclosures about consumer rights and data collection practices.'
  )
  ON CONFLICT (code) DO NOTHING;

END $$;
