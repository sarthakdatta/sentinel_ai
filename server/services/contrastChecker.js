/**
 * Contrast Checker
 * Provides detailed color contrast analysis beyond axe-core
 */

class ContrastChecker {
  /**
   * Calculate contrast ratio between two colors
   * @param {string} foreground - Foreground color (hex, rgb, or named)
   * @param {string} background - Background color (hex, rgb, or named)
   * @returns {number} Contrast ratio
   */
  calculateContrastRatio(foreground, background) {
    const fgLuminance = this.getRelativeLuminance(this.parseColor(foreground));
    const bgLuminance = this.getRelativeLuminance(this.parseColor(background));
    
    const lighter = Math.max(fgLuminance, bgLuminance);
    const darker = Math.min(fgLuminance, bgLuminance);
    
    return (lighter + 0.05) / (darker + 0.05);
  }

  /**
   * Parse color string to RGB values
   */
  parseColor(color) {
    if (!color) return { r: 0, g: 0, b: 0 };
    
    // Handle hex colors
    if (color.startsWith('#')) {
      return this.hexToRgb(color);
    }
    
    // Handle rgb/rgba colors
    const rgbMatch = color.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgbMatch) {
      return {
        r: parseInt(rgbMatch[1], 10),
        g: parseInt(rgbMatch[2], 10),
        b: parseInt(rgbMatch[3], 10),
      };
    }
    
    // Handle named colors
    const namedColors = {
      white: { r: 255, g: 255, b: 255 },
      black: { r: 0, g: 0, b: 0 },
      red: { r: 255, g: 0, b: 0 },
      green: { r: 0, g: 128, b: 0 },
      blue: { r: 0, g: 0, b: 255 },
      // Add more as needed
    };
    
    return namedColors[color.toLowerCase()] || { r: 0, g: 0, b: 0 };
  }

  /**
   * Convert hex color to RGB
   */
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) {
      // Handle shorthand hex
      const shorthand = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(hex);
      if (shorthand) {
        return {
          r: parseInt(shorthand[1] + shorthand[1], 16),
          g: parseInt(shorthand[2] + shorthand[2], 16),
          b: parseInt(shorthand[3] + shorthand[3], 16),
        };
      }
      return { r: 0, g: 0, b: 0 };
    }
    
    return {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16),
    };
  }

  /**
   * Calculate relative luminance per WCAG 2.1
   */
  getRelativeLuminance({ r, g, b }) {
    const sRGB = [r, g, b].map(val => {
      val = val / 255;
      return val <= 0.03928
        ? val / 12.92
        : Math.pow((val + 0.055) / 1.055, 2.4);
    });
    
    return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
  }

  /**
   * Check if contrast meets WCAG requirements
   */
  meetsWcagRequirements(ratio, options = {}) {
    const { level = 'AA', isLargeText = false } = options;
    
    const requirements = {
      AA: { normal: 4.5, large: 3 },
      AAA: { normal: 7, large: 4.5 },
    };
    
    const required = requirements[level][isLargeText ? 'large' : 'normal'];
    return {
      passes: ratio >= required,
      ratio: Math.round(ratio * 100) / 100,
      required,
      level,
      isLargeText,
    };
  }

  /**
   * Determine if text is considered "large" by WCAG standards
   * Large text: 18pt (24px) or 14pt (18.67px) bold
   */
  isLargeText(fontSize, fontWeight) {
    const size = parseFloat(fontSize);
    const isBold = fontWeight >= 700 || fontWeight === 'bold';
    
    // Convert px to pt (1pt = 1.333px)
    if (fontSize.includes('px')) {
      const pt = size / 1.333;
      return pt >= 18 || (pt >= 14 && isBold);
    }
    
    // Already in pt
    if (fontSize.includes('pt')) {
      return size >= 18 || (size >= 14 && isBold);
    }
    
    // Default: assume not large
    return false;
  }

  /**
   * Generate contrast report for a color pair
   */
  generateReport(foreground, background, options = {}) {
    const ratio = this.calculateContrastRatio(foreground, background);
    const aaResult = this.meetsWcagRequirements(ratio, { level: 'AA', ...options });
    const aaaResult = this.meetsWcagRequirements(ratio, { level: 'AAA', ...options });
    
    return {
      foreground,
      background,
      ratio: Math.round(ratio * 100) / 100,
      ratioString: `${Math.round(ratio * 100) / 100}:1`,
      wcagAA: aaResult,
      wcagAAA: aaaResult,
      recommendation: this.getRecommendation(ratio, aaResult, aaaResult),
    };
  }

  /**
   * Get human-readable recommendation
   */
  getRecommendation(ratio, aa, aaa) {
    if (aaa.passes) {
      return 'Excellent contrast - meets WCAG AAA standards';
    }
    if (aa.passes) {
      return 'Good contrast - meets WCAG AA standards';
    }
    if (ratio >= 3) {
      return `Insufficient contrast (${ratio.toFixed(2)}:1). Increase to at least ${aa.required}:1 for WCAG AA compliance.`;
    }
    return `Poor contrast (${ratio.toFixed(2)}:1). Significant improvement needed. Target at least ${aa.required}:1.`;
  }

  /**
   * Extract computed styles from a page element
   * Use this with Playwright to get actual colors
   */
  async getElementColors(page, selector) {
    try {
      return await page.evaluate((sel) => {
        const element = document.querySelector(sel);
        if (!element) return null;
        
        const styles = window.getComputedStyle(element);
        return {
          color: styles.color,
          backgroundColor: styles.backgroundColor,
          fontSize: styles.fontSize,
          fontWeight: styles.fontWeight,
        };
      }, selector);
    } catch (error) {
      return null;
    }
  }

  /**
   * Analyze all text elements on a page for contrast issues
   */
  async analyzePageContrast(page) {
    try {
      return await page.evaluate(() => {
        const issues = [];
        const textElements = document.querySelectorAll('p, span, a, h1, h2, h3, h4, h5, h6, li, td, th, label, button');
        
        textElements.forEach((el, index) => {
          const styles = window.getComputedStyle(el);
          const color = styles.color;
          const bgColor = styles.backgroundColor;
          
          // Skip if transparent background (would need to check parent)
          if (bgColor === 'rgba(0, 0, 0, 0)' || bgColor === 'transparent') {
            return;
          }
          
          issues.push({
            selector: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ''),
            text: el.textContent?.substring(0, 50) || '',
            color,
            backgroundColor: bgColor,
            fontSize: styles.fontSize,
            fontWeight: styles.fontWeight,
          });
        });
        
        return issues.slice(0, 100); // Limit to 100 elements
      });
    } catch (error) {
      console.error('Page contrast analysis failed:', error.message);
      return [];
    }
  }
}

module.exports = ContrastChecker;





