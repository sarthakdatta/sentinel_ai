const PDFDocument = require('pdfkit');
const pool = require('../db/connection');

// Parse scan_data safely (DB may return object or string)
function parseScanData(scan) {
  const raw = scan.scan_data;
  if (!raw) return {};
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {
    console.error('Error parsing scan_data in PDF:', e);
    return {};
  }
}

// Get all applicable laws (from scan record like reports API)
async function getAllApplicableLaws(pool, scan) {
  let codes = [];
  if (scan.applicable_laws) {
    try {
      codes = typeof scan.applicable_laws === 'string'
        ? JSON.parse(scan.applicable_laws)
        : scan.applicable_laws;
    } catch (e) {
      console.error('Error parsing applicable_laws:', e);
    }
  }
  if (!Array.isArray(codes) || codes.length === 0) {
    const fromFindings = await pool.query(
      `SELECT DISTINCT l.code FROM findings f JOIN laws l ON f.law_id = l.id WHERE f.scan_id = $1`,
      [scan.id]
    );
    codes = fromFindings.rows.map(r => r.code);
  }
  if (codes.length === 0) return [];
  const result = await pool.query(
    `SELECT * FROM laws WHERE code = ANY($1) ORDER BY jurisdiction, name`,
    [codes]
  );
  return result.rows;
}

class PDFGenerator {
  async generateReport(scanId, userId) {
    // Get scan data
    const scanResult = await pool.query(
      `SELECT s.*, w.url, w.domain, w.company_location, u.email, u.name
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       JOIN users u ON s.user_id = u.id
       WHERE s.id = $1 AND s.user_id = $2`,
      [scanId, userId]
    );

    if (scanResult.rows.length === 0) {
      throw new Error('Scan not found');
    }

    const scan = scanResult.rows[0];

    // Get findings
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

    // All applicable laws (from scan record to match report API)
    const applicableLaws = await getAllApplicableLaws(pool, scan);

    // Get pages scanned from scan_data (parse safely)
    const scanData = parseScanData(scan);
    const pagesList = scanData.pages && typeof scanData.pages === 'object'
      ? Object.keys(scanData.pages).map(url => {
          const page = scanData.pages[url];
          return {
            url: (page && page.url) || url,
            title: (page && page.title) || 'Untitled Page',
          };
        })
      : [];
    // Fallback: if no pages in scan_data, show the scanned URL as single page
    if (pagesList.length === 0 && scan.url) {
      pagesList.push({ url: scan.url, title: 'Homepage' });
    }

    // Create PDF
    const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
    const totalFindings = findings.length;

    // Add title page (with correct total findings and applicable laws)
    this.addTitlePage(doc, scan, applicableLaws, totalFindings);

    // Executive Summary
    this.addExecutiveSummary(doc, scan, findings);

    // Pages Scanned
    this.addPagesScanned(doc, pagesList);

    // Findings by Type
    const privacyFindings = findings.filter(f => f.finding_type === 'privacy');
    const accessibilityFindings = findings.filter(f => f.finding_type === 'accessibility');

    if (privacyFindings.length > 0) {
      this.addFindingsSection(doc, 'Privacy Risk Indicators', privacyFindings);
    }

    if (accessibilityFindings.length > 0) {
      this.addFindingsSection(doc, 'Accessibility Risk Indicators', accessibilityFindings);
    }

    // Detailed Findings by Law (use applicable laws so section order is consistent)
    this.addDetailedFindings(doc, findings, applicableLaws);

    // Remediation Checklist
    this.addRemediationChecklist(doc, findings);

    // Disclaimer
    this.addDisclaimer(doc);

    return doc;
  }

  addTitlePage(doc, scan, laws, totalFindings) {
    const riskLevelLabel = (scan.risk_level || 'low').toString().toUpperCase();
    const scanDate = scan.completed_at
      ? new Date(scan.completed_at).toLocaleDateString(undefined, { dateStyle: 'long' })
      : 'N/A';

    doc.fontSize(26)
       .font('Helvetica-Bold')
       .fillColor('#0f172a')
       .text('Sentinel', 50, 90, { align: 'center' });

    doc.fontSize(11)
       .font('Helvetica')
       .fillColor('#64748b')
       .text('Legal & accessibility risk assessment', 50, 118, { align: 'center' });

    doc.fontSize(18)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text('Compliance Scan Report', 50, 155, { align: 'center' });

    doc.moveDown(1.5);

    doc.fontSize(11)
       .font('Helvetica')
       .fillColor('#334155');
    doc.text(`Website: ${scan.url || '—'}`, 50, 210);
    doc.text(`Domain: ${scan.domain || '—'}`, 50, 232);
    if (scan.company_location) {
      doc.text(`Company location: ${scan.company_location}`, 50, 254);
    }
    doc.text(`Scan date: ${scanDate}`, 50, scan.company_location ? 276 : 254);
    let y = doc.y + 22;
    doc.fontSize(11)
       .font('Helvetica-Bold')
       .fillColor(this._severityColor(scan.risk_level));
    doc.text(`Risk level: ${riskLevelLabel}`, 50, y);
    y += 20;
    doc.font('Helvetica').fillColor('#334155');
    doc.text(`Risk score: ${Number(scan.risk_score) ?? 0} / 100`, 50, y);
    y += 20;
    doc.text(`Total findings: ${totalFindings}`, 50, y);
    y += 28;

    doc.font('Helvetica-Bold').fillColor('#1e293b');
    doc.text('Applicable laws assessed', 50, y);
    y += 18;
    doc.font('Helvetica').fillColor('#475569').fontSize(10);
    if (laws.length === 0) {
      doc.text('None specified', 60, y);
    } else {
      laws.forEach((law) => {
        doc.text(`• ${law.name} (${law.jurisdiction})`, 60, y);
        y += 16;
      });
    }

    doc.addPage();
  }

  _severityColor(level) {
    const l = (level || '').toLowerCase();
    if (l === 'high') return '#dc2626';
    if (l === 'moderate' || l === 'medium') return '#ea580c';
    return '#16a34a';
  }

  addExecutiveSummary(doc, scan, findings) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text('Executive Summary', 50, 50);

    doc.moveDown(0.8);

    const high = findings.filter(f => f.severity === 'high').length;
    const medium = findings.filter(f => f.severity === 'medium').length;
    const low = findings.filter(f => f.severity === 'low').length;
    const riskLevel = (scan.risk_level || 'low').toString().toUpperCase();

    doc.fontSize(11)
       .font('Helvetica')
       .fillColor('#334155');

    const summary = `This report provides an automated risk assessment for ${scan.domain || 'the scanned website'} based on observable technical signals and compliance requirements. The assessment identified ${findings.length} potential risk indicator(s): ${high} high-severity, ${medium} medium-severity, and ${low} low-severity.

Risk level: ${riskLevel}
Risk score: ${Number(scan.risk_score) ?? 0} / 100

This assessment is based on automated scanning and does not constitute legal advice. Consult a licensed attorney for legal compliance guidance.`;

    doc.text(summary, 50, doc.y, { width: 500, align: 'justify' });

    doc.addPage();
  }

  addPagesScanned(doc, pages) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text('Pages Scanned', 50, 50);

    doc.moveDown(0.8);

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#475569');

    if (pages.length === 0) {
      doc.text('No page list available for this scan.', 50, doc.y);
    } else {
      pages.forEach((page, index) => {
        if (doc.y > 680) {
          doc.addPage();
          doc.y = 50;
        }
        doc.fillColor('#1e293b').text(`${index + 1}. ${page.url}`, 50, doc.y);
        doc.moveDown(0.3);
        if (page.title && page.title !== 'Untitled Page') {
          doc.fontSize(9).fillColor('#64748b').text(`   ${page.title}`, 60, doc.y);
          doc.moveDown(0.4);
        }
        doc.fontSize(10).fillColor('#475569').moveDown(0.2);
      });
    }

    doc.addPage();
  }

  addFindingsSection(doc, title, findings) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text(title, 50, 50);

    doc.moveDown(0.6);

    findings.forEach((finding) => {
      if (doc.y > 650) {
        doc.addPage();
        doc.y = 50;
      }

      const severityColor = this._severityColor(finding.severity);

      doc.fontSize(11)
         .font('Helvetica-Bold')
         .fillColor(severityColor)
         .text(`${(finding.severity || 'low').toString().toUpperCase()}: ${finding.law_name || 'Compliance'}`, 50, doc.y);
      doc.moveDown(0.4);

      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#64748b')
         .text(`Page: ${finding.page_url || 'Multiple pages'}`, 50, doc.y);
      doc.moveDown(0.3);

      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#334155')
         .text(finding.description || '', 50, doc.y, { width: 500, align: 'justify' });

      doc.moveDown(0.8);
    });

    doc.addPage();
  }

  addDetailedFindings(doc, findings, laws) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text('Detailed Findings by Law', 50, 50);

    doc.moveDown(0.6);

    laws.forEach(law => {
      const lawFindings = findings.filter(f => f.law_code === law.code);
      if (lawFindings.length === 0) return;

      if (doc.y > 660) {
        doc.addPage();
        doc.y = 50;
      }

      doc.fontSize(13)
         .font('Helvetica-Bold')
         .fillColor('#1e293b')
         .text(`${law.name} (${law.code})`, 50, doc.y);
      doc.moveDown(0.5);

      lawFindings.forEach(finding => {
        if (doc.y > 680) {
          doc.addPage();
          doc.y = 50;
        }

        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#64748b')
           .text(`Page: ${finding.page_url || 'Multiple pages'}`, 50, doc.y);
        doc.moveDown(0.25);

        const reqDesc = finding.requirement_description || '';
        doc.fontSize(10)
           .font('Helvetica-Bold')
           .fillColor('#334155')
           .text(reqDesc, 50, doc.y, { width: 500 });
        doc.moveDown(0.25);

        doc.fontSize(9)
           .font('Helvetica')
           .fillColor('#64748b')
           .text(finding.description || '', 50, doc.y, { width: 500 });

        doc.moveDown(0.6);
      });

      doc.moveDown(0.4);
    });

    doc.addPage();
  }

  addRemediationChecklist(doc, findings) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1e293b')
       .text('Remediation Checklist', 50, 50);

    doc.moveDown(0.6);

    const bySeverity = {
      high: findings.filter(f => f.severity === 'high'),
      medium: findings.filter(f => f.severity === 'medium'),
      low: findings.filter(f => f.severity === 'low'),
    };

    ['high', 'medium', 'low'].forEach(severity => {
      if (bySeverity[severity].length === 0) return;

      if (doc.y > 660) {
        doc.addPage();
        doc.y = 50;
      }

      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor(this._severityColor(severity))
         .text(`${severity.toString().toUpperCase()} Priority`, 50, doc.y);
      doc.moveDown(0.5);

      bySeverity[severity].forEach((finding) => {
        if (doc.y > 680) {
          doc.addPage();
          doc.y = 50;
        }

        const line = `□ ${finding.law_name || 'Compliance'}: ${(finding.requirement_description || '').slice(0, 120)}${(finding.requirement_description || '').length > 120 ? '…' : ''}`;
        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#334155')
           .text(line, 50, doc.y, { width: 500 });
        doc.moveDown(0.2);

        doc.fontSize(9)
           .fillColor('#64748b')
           .text(`   Page: ${finding.page_url || 'Multiple pages'}`, 60, doc.y);
        doc.moveDown(0.2);

        const remediation = finding.remediation || '';
        const remediationPreview = remediation.length > 280 ? remediation.slice(0, 280) + '…' : remediation;
        if (remediationPreview) {
          doc.fontSize(9)
             .fillColor('#475569')
             .text(`   ${remediationPreview}`, 60, doc.y, { width: 480 });
        }

        doc.moveDown(0.6);
      });

      doc.moveDown(0.3);
    });
  }

  addDisclaimer(doc) {
    doc.addPage();

    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#b91c1c')
       .text('Important Disclaimer', 50, 50, { align: 'center' });

    doc.moveDown(1);

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#475569')
       .text(
         `Sentinel provides automated risk indicators for informational purposes only and does not constitute legal advice or a guarantee of compliance. This report is based on observable technical signals and automated analysis of website content.

The findings in this report are potential risk indicators based on automated scanning. Actual legal compliance requires comprehensive analysis by a licensed attorney familiar with applicable laws in your jurisdiction.

Sentinel is not a law firm and does not provide legal services. For legal advice regarding compliance with privacy and accessibility laws, please consult a qualified attorney.

This assessment does not certify compliance, declare violations, or guarantee legal protection. Use of this report is at your own risk.`,
         50,
         doc.y,
         { width: 500, align: 'justify' }
       );
  }
}

module.exports = new PDFGenerator();






