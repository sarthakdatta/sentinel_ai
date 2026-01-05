-- Migration: Add Enhanced ADA Rules
-- These rules leverage axe-core for more accurate accessibility testing

-- Get the ADA law ID for the rules
DO $$
DECLARE
  ada_law_id UUID;
BEGIN
  SELECT id INTO ada_law_id FROM laws WHERE code = 'ADA';

  -- Only proceed if ADA law exists
  IF ada_law_id IS NOT NULL THEN

    -- Enhanced Color Contrast Rule (actual ratio calculation via axe-core)
    INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
    VALUES (
      ada_law_id,
      'ADA_COLOR_CONTRAST_ACTUAL',
      'Text must have sufficient color contrast ratio',
      'Check actual computed color contrast ratios using axe-core',
      'high',
      'WCAG 2.1 requires a minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text to ensure readability.',
      'Increase the contrast between text and background colors to meet WCAG AA requirements.'
    )
    ON CONFLICT (code) DO NOTHING;

    -- Media Captions Rule
    INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
    VALUES (
      ada_law_id,
      'ADA_MEDIA_CAPTIONS',
      'Video and audio content must have captions or transcripts',
      'Check for captions on video elements and transcripts for audio',
      'high',
      'WCAG 1.2.2 requires captions for all prerecorded audio content in synchronized media.',
      'Add captions to videos using the track element and provide transcripts for audio content.'
    )
    ON CONFLICT (code) DO NOTHING;

    -- Touch Target Size Rule
    INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
    VALUES (
      ada_law_id,
      'ADA_TOUCH_TARGETS',
      'Interactive elements must be large enough for touch input',
      'Check that touch targets are at least 44x44 CSS pixels',
      'medium',
      'WCAG 2.5.5 requires touch targets to be at least 44x44 CSS pixels for accessibility on touch devices.',
      'Increase the size of buttons, links, and other interactive elements to at least 44x44 pixels.'
    )
    ON CONFLICT (code) DO NOTHING;

    -- ARIA Validation Rule
    INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
    VALUES (
      ada_law_id,
      'ADA_ARIA_VALID',
      'ARIA attributes must be valid and correctly applied',
      'Validate ARIA attribute usage and values',
      'high',
      'WCAG 4.1.2 requires that ARIA attributes are valid and correctly applied for assistive technologies.',
      'Ensure ARIA attributes have valid values and are used according to ARIA specifications.'
    )
    ON CONFLICT (code) DO NOTHING;

    -- Focus Order Rule
    INSERT INTO rules (law_id, code, requirement_description, observable_condition, severity, explanation, remediation)
    VALUES (
      ada_law_id,
      'ADA_FOCUS_ORDER',
      'Focus order must be logical and keyboard navigation functional',
      'Check focus order and tabindex usage',
      'high',
      'WCAG 2.4.3 requires meaningful focus order for keyboard navigation.',
      'Ensure the tab order follows a logical sequence and avoid positive tabindex values.'
    )
    ON CONFLICT (code) DO NOTHING;

  END IF;
END $$;
