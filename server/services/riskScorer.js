class RiskScorer {
  calculateRiskScore(findings) {
    const severityWeights = {
      low: 1,
      medium: 3,
      high: 5,
    };

    let totalScore = 0;
    
    for (const finding of findings) {
      const weight = severityWeights[finding.severity] || 1;
      totalScore += weight;
    }

    return totalScore;
  }

  getRiskLevel(score) {
    if (score <= 5) {
      return 'low';
    } else if (score <= 15) {
      return 'moderate';
    } else {
      return 'high';
    }
  }

  getRiskSummary(findings) {
    const summary = {
      total: findings.length,
      bySeverity: {
        high: 0,
        medium: 0,
        low: 0,
      },
      byType: {
        privacy: 0,
        accessibility: 0,
      },
      byLaw: {},
    };

    for (const finding of findings) {
      summary.bySeverity[finding.severity]++;
      summary.byType[finding.finding_type]++;
      
      if (!summary.byLaw[finding.law_code]) {
        summary.byLaw[finding.law_code] = 0;
      }
      summary.byLaw[finding.law_code]++;
    }

    return summary;
  }
}

module.exports = new RiskScorer();






