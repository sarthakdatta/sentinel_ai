-- Migration: Add Enhanced ADA Rules
-- These rules leverage axe-core for more accurate accessibility testing

-- First, ensure we have the ADA law entry
INSERT INTO laws (code, name, jurisdiction, category, description)
VALUES (
  'ADA',
  'Americans with Disabilities Act',
  'United States',
  'accessibility',
  'Federal civil rights law that prohibits discrimination against individuals with disabilities in all areas of public life.'
)
ON CONFLICT (code) DO NOTHING;

-- Get the ADA law ID for the rules
DO $$
DECLARE
  ada_law_id UUID;
BEGIN
  SELECT id INTO ada_law_id FROM laws WHERE code = 'ADA';

  -- Enhanced Color Contrast Rule (actual ratio calculation via axe-core)
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ada_law_id,
    'ADA_COLOR_CONTRAST_ACTUAL',
    'Color Contrast (Actual Ratio)',
    'Checks actual color contrast ratios using axe-core. WCAG 2.1 requires a minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

  -- Media Captions Rule
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ada_law_id,
    'ADA_MEDIA_CAPTIONS',
    'Video and Audio Captions',
    'Checks for captions on video content and transcripts for audio content. WCAG 1.2.2 requires captions for all prerecorded audio content in synchronized media.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

  -- Touch Target Size Rule
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ada_law_id,
    'ADA_TOUCH_TARGETS',
    'Touch Target Size',
    'Checks that interactive elements are large enough for touch input. WCAG 2.5.5 requires touch targets to be at least 44x44 CSS pixels.',
    'medium',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

  -- ARIA Validation Rule
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ada_law_id,
    'ADA_ARIA_VALID',
    'ARIA Attribute Validation',
    'Validates proper use of ARIA attributes. WCAG 4.1.2 requires that ARIA attributes be valid and correctly applied.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

  -- Focus Order Rule
  INSERT INTO rules (law_id, code, name, description, severity, check_type, enabled)
  VALUES (
    ada_law_id,
    'ADA_FOCUS_ORDER',
    'Focus Order and Management',
    'Checks that focus order is logical and keyboard navigation is functional. WCAG 2.4.3 requires meaningful focus order.',
    'high',
    'automated',
    true
  )
  ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;
END $$;

