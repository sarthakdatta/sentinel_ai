/**
 * Accessibility Engine
 * Wraps axe-core for comprehensive WCAG 2.1 AA accessibility testing
 */

const AxeBuilder = require('@axe-core/playwright').default;

class AccessibilityEngine {
  /**
   * Run comprehensive accessibility analysis on a page
   * @param {import('playwright').Page} page - Playwright page instance
   * @param {Object} options - Analysis options
   * @returns {Object} Accessibility analysis results
   */
  async analyze(page, options = {}) {
    const {
      runOnly = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'],
      includeInapplicable = false,
      includePasses = false,
    } = options;

    try {
      const axeBuilder = new AxeBuilder({ page })
        .withTags(runOnly);

      const results = await axeBuilder.analyze();

      // Transform violations into our finding format
      const findings = this.transformViolations(results.violations);
      
      // Get incomplete checks (needs manual review)
      const incomplete = this.transformIncomplete(results.incomplete);

      return {
        findings,
        incomplete,
        summary: {
          violations: results.violations.length,
          violationNodes: findings.length,
          passes: results.passes.length,
          incomplete: results.incomplete.length,
          inapplicable: results.inapplicable.length,
        },
        raw: includeInapplicable ? results : undefined,
      };
    } catch (error) {
      console.error('axe-core analysis failed:', error.message);
      return {
        findings: [],
        incomplete: [],
        summary: { violations: 0, passes: 0, incomplete: 0, inapplicable: 0 },
        error: error.message,
      };
    }
  }

  /**
   * Transform axe-core violations into Sentinel finding format
   */
  transformViolations(violations) {
    const findings = [];

    for (const violation of violations) {
      // Each violation can have multiple nodes (instances on the page)
      for (const node of violation.nodes) {
        findings.push({
          axe_rule_id: violation.id,
          wcag_tags: violation.tags.filter(t => t.startsWith('wcag')),
          severity: this.mapImpactToSeverity(violation.impact),
          finding_type: 'accessibility',
          description: this.buildDescription(violation, node),
          evidence: {
            html: node.html,
            target: node.target,
            failure_summary: node.failureSummary,
            impact: violation.impact,
            wcag_criteria: this.extractWcagCriteria(violation.tags),
          },
          remediation: this.buildRemediation(violation, node),
          help_url: violation.helpUrl,
        });
      }
    }

    return findings;
  }

  /**
   * Transform incomplete checks (needs manual review)
   */
  transformIncomplete(incomplete) {
    const items = [];

    for (const check of incomplete) {
      for (const node of check.nodes) {
        items.push({
          axe_rule_id: check.id,
          description: check.description,
          target: node.target,
          html: node.html,
          message: node.any?.[0]?.message || check.help,
        });
      }
    }

    return items;
  }

  /**
   * Map axe-core impact to Sentinel severity
   */
  mapImpactToSeverity(impact) {
    const mapping = {
      critical: 'high',
      serious: 'high',
      moderate: 'medium',
      minor: 'low',
    };
    return mapping[impact] || 'medium';
  }

  /**
   * Extract WCAG success criteria from tags
   */
  extractWcagCriteria(tags) {
    const wcagPattern = /wcag(\d)(\d)(\d)/;
    const criteria = [];

    for (const tag of tags) {
      const match = tag.match(wcagPattern);
      if (match) {
        criteria.push(`${match[1]}.${match[2]}.${match[3]}`);
      }
    }

    return criteria;
  }

  /**
   * Build human-readable description
   */
  buildDescription(violation, node) {
    const wcagCriteria = this.extractWcagCriteria(violation.tags);
    const wcagRef = wcagCriteria.length > 0 
      ? ` (WCAG ${wcagCriteria.join(', ')})` 
      : '';
    
    let description = `ADA/WCAG Accessibility Issue${wcagRef}: ${violation.description}`;
    
    if (node.failureSummary) {
      description += ` ${node.failureSummary}`;
    }

    return description;
  }

  /**
   * Build remediation guidance
   */
  buildRemediation(violation, node) {
    let remediation = violation.help;

    // Add specific fix suggestions from axe
    if (node.any && node.any.length > 0) {
      const fixes = node.any.map(fix => fix.message).filter(Boolean);
      if (fixes.length > 0) {
        remediation += ` Suggested fixes: ${fixes.join(' OR ')}`;
      }
    }

    if (node.all && node.all.length > 0) {
      const required = node.all.map(fix => fix.message).filter(Boolean);
      if (required.length > 0) {
        remediation += ` Required: ${required.join(' AND ')}`;
      }
    }

    remediation += ` Learn more: ${violation.helpUrl}`;

    return remediation;
  }

  /**
   * Get specific rule results (for focused testing)
   */
  async checkSpecificRules(page, ruleIds) {
    try {
      const axeBuilder = new AxeBuilder({ page })
        .withRules(ruleIds);

      const results = await axeBuilder.analyze();
      return this.transformViolations(results.violations);
    } catch (error) {
      console.error('Specific rule check failed:', error.message);
      return [];
    }
  }

  /**
   * Rules covered by axe-core (for reference)
   */
  static getCoveredRules() {
    return {
      // These map to our existing rule codes
      'ADA_ALT_TEXT': ['image-alt', 'input-image-alt', 'area-alt'],
      'ADA_FORM_LABELS': ['label', 'label-title-only', 'select-name', 'input-button-name'],
      'ADA_HEADING_STRUCTURE': ['heading-order', 'empty-heading', 'page-has-heading-one'],
      'ADA_KEYBOARD_NAVIGATION': ['focus-order-semantics', 'tabindex', 'scrollable-region-focusable'],
      'ADA_COLOR_CONTRAST': ['color-contrast', 'color-contrast-enhanced'],
      'ADA_LINK_TEXT': ['link-name', 'link-in-text-block'],
      'ADA_LANG_ATTRIBUTE': ['html-has-lang', 'html-lang-valid', 'valid-lang'],
      'ADA_LANDMARKS': ['landmark-one-main', 'region', 'landmark-banner-is-top-level'],
      'ADA_FOCUS_VISIBLE': ['focus-visible', 'focus-order-semantics'],
      'ADA_SKIP_NAV': ['bypass', 'skip-link'],
      // New rules from axe-core
      'ADA_ARIA_VALID': ['aria-valid-attr', 'aria-valid-attr-value', 'aria-allowed-attr', 'aria-required-attr'],
      'ADA_MEDIA_CAPTIONS': ['video-caption', 'audio-caption'],
      'ADA_TOUCH_TARGETS': ['target-size'],
    };
  }
}

module.exports = AccessibilityEngine;





