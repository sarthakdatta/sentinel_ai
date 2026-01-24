const express = require('express');
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const riskScorer = require('../services/riskScorer');
const pdfGenerator = require('../services/pdfGenerator');
const emailService = require('../services/emailService');

const router = express.Router();

// Get report for a scan
router.get('/:scanId', authenticateToken, async (req, res) => {
  try {
    const { scanId } = req.params;

    // Get scan
    const scanResult = await pool.query(
      `SELECT s.*, w.url, w.domain, w.company_location
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.id = $1 AND s.user_id = $2`,
      [scanId, req.user.id]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];

    if (scan.status !== 'completed') {
      return res.status(400).json({ error: 'Scan not completed yet' });
    }

    // Get findings grouped by law with page URLs
    const findingsResult = await pool.query(
      `SELECT f.*, r.code as rule_code, r.requirement_description, 
              l.code as law_code, l.name as law_name, l.jurisdiction
       FROM findings f
       JOIN rules r ON f.rule_id = r.id
       JOIN laws l ON f.law_id = l.id
       WHERE f.scan_id = $1
       ORDER BY 
         CASE f.severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
         l.code,
         f.page_url,
         f.created_at DESC`,
      [scanId]
    );

    const findings = findingsResult.rows;

    // Get applicable laws
    const lawsResult = await pool.query(
      `SELECT DISTINCT l.*
       FROM findings f
       JOIN laws l ON f.law_id = l.id
       WHERE f.scan_id = $1
       ORDER BY l.jurisdiction, l.name`,
      [scanId]
    );

    // Group findings by law
    const findingsByLaw = {};
    for (const finding of findings) {
      if (!findingsByLaw[finding.law_code]) {
        findingsByLaw[finding.law_code] = [];
      }
      findingsByLaw[finding.law_code].push(finding);
    }

    // Group findings by type
    const privacyFindings = findings.filter(f => f.finding_type === 'privacy');
    const accessibilityFindings = findings.filter(f => f.finding_type === 'accessibility');

    // Get risk summary
    const riskSummary = riskScorer.getRiskSummary(findings);

    // Extract pages_scanned from scan_data if available
    let pagesScanned = 1; // Default fallback
    if (scan.scan_data) {
      try {
        const scanData = typeof scan.scan_data === 'string' ? JSON.parse(scan.scan_data) : scan.scan_data;
        if (scanData.pages && typeof scanData.pages === 'object') {
          pagesScanned = Object.keys(scanData.pages).length;
        } else if (scanData.crawlStats && scanData.crawlStats.pagesScanned) {
          pagesScanned = scanData.crawlStats.pagesScanned;
        }
      } catch (e) {
        console.error('Error parsing scan_data for pages_scanned:', e);
      }
    }

    // Get all applicable laws (from scan record, not just ones with findings)
    let allApplicableLaws = lawsResult.rows;
    if (scan.applicable_laws) {
      try {
        const applicableLawsCodes = typeof scan.applicable_laws === 'string' 
          ? JSON.parse(scan.applicable_laws) 
          : scan.applicable_laws;
        
        if (Array.isArray(applicableLawsCodes) && applicableLawsCodes.length > 0) {
          const allLawsResult = await pool.query(
            `SELECT * FROM laws WHERE code = ANY($1) ORDER BY jurisdiction, name`,
            [applicableLawsCodes]
          );
          allApplicableLaws = allLawsResult.rows;
        }
      } catch (e) {
        console.error('Error parsing applicable_laws from scan:', e);
      }
    }

    // Build report
    const report = {
      executive_summary: {
        risk_score: scan.risk_score,
        risk_level: scan.risk_level,
        total_findings: findings.length,
        applicable_laws: allApplicableLaws.length,
        pages_scanned: pagesScanned,
        scan_date: scan.completed_at,
      },
      applicable_laws: allApplicableLaws,
      privacy_risk_indicators: {
        total: privacyFindings.length,
        findings: privacyFindings,
      },
      accessibility_risk_indicators: {
        total: accessibilityFindings.length,
        findings: accessibilityFindings,
      },
      detailed_findings: findingsByLaw,
      remediation_checklist: findings.map(f => ({
        severity: f.severity,
        law: f.law_name,
        requirement: f.requirement_description,
        remediation: f.remediation,
      })),
      risk_summary: riskSummary,
      disclaimer: 'Sentinel.ai provides automated risk indicators for informational purposes only and does not constitute legal advice or a guarantee of compliance.',
    };

    res.json({ report });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Generate PDF report
router.get('/:scanId/pdf', authenticateToken, async (req, res) => {
  try {
    const { scanId } = req.params;

    // Verify scan belongs to user and check status
    const scanResult = await pool.query(
      `SELECT s.id, s.status FROM scans s WHERE s.id = $1 AND s.user_id = $2`,
      [scanId, req.user.id]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];

    if (scan.status !== 'completed') {
      return res.status(400).json({ error: 'Scan not completed yet' });
    }

    // Generate PDF
    const doc = await pdfGenerator.generateReport(scanId, req.user.id);

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sentinel-report-${scanId}.pdf"`);

    // Stream PDF to response
    doc.pipe(res);
    doc.end();

  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF report' });
  }
});

// Email report
router.post('/:scanId/email', authenticateToken, async (req, res) => {
  try {
    const { scanId } = req.params;
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email address is required' });
    }

    // Verify scan belongs to user
    const scanResult = await pool.query(
      `SELECT s.id, s.status FROM scans s WHERE s.id = $1 AND s.user_id = $2`,
      [scanId, req.user.id]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];

    if (scan.status !== 'completed') {
      return res.status(400).json({ error: 'Scan not completed yet' });
    }

    // Send email
    await emailService.sendReportEmail(scanId, req.user.id, email);

    res.json({ 
      success: true,
      message: 'Report sent successfully',
    });

  } catch (error) {
    console.error('Email report error:', error);
    res.status(500).json({ error: 'Failed to send email report' });
  }
});

module.exports = router;

