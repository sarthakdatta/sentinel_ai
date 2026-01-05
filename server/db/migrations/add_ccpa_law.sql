-- Migration: Add CCPA Law and Rules
-- California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA)

-- Add CCPA law entry
INSERT INTO laws (code, name, jurisdiction, category, description)
VALUES (
  'CCPA',
  'California Consumer Privacy Act',
  'California, United States',
  'privacy',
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
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ccpa_law_id,
    'CCPA_DO_NOT_SELL',
    'Do Not Sell My Personal Information Link',
    'Checks for the presence of a "Do Not Sell My Personal Information" link required by CCPA Section 1798.120 for businesses that sell personal information.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

  -- Privacy Rights Disclosure Rule
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ccpa_law_id,
    'CCPA_PRIVACY_RIGHTS',
    'CCPA Privacy Rights Disclosures',
    'Checks that the privacy policy contains required CCPA disclosures about California consumer rights including right to know, right to delete, and right to opt-out.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

END $$;

