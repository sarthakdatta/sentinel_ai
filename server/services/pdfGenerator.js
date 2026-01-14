const PDFDocument = require('pdfkit');
const pool = require('../db/connection');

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

    // Get applicable laws
    const lawsResult = await pool.query(
      `SELECT DISTINCT l.*
       FROM findings f
       JOIN laws l ON f.law_id = l.id
       WHERE f.scan_id = $1
       ORDER BY l.jurisdiction, l.name`,
      [scanId]
    );

    // Get pages scanned from scan_data
    const scanData = scan.scan_data || {};
    const pagesScanned = Object.keys(scanData.pages || {}).map(url => {
      const page = scanData.pages[url];
      return {
        url: page.url || url,
        title: page.title || 'Untitled Page',
      };
    });

    // Create PDF
    const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
    
    // Add title page
    this.addTitlePage(doc, scan, lawsResult.rows);
    
    // Executive Summary
    this.addExecutiveSummary(doc, scan, findings);
    
    // Pages Scanned
    this.addPagesScanned(doc, pagesScanned);
    
    // Findings by Type
    const privacyFindings = findings.filter(f => f.finding_type === 'privacy');
    const accessibilityFindings = findings.filter(f => f.finding_type === 'accessibility');
    
    if (privacyFindings.length > 0) {
      this.addFindingsSection(doc, 'Privacy Risk Indicators', privacyFindings);
    }
    
    if (accessibilityFindings.length > 0) {
      this.addFindingsSection(doc, 'Accessibility Risk Indicators', accessibilityFindings);
    }
    
    // Detailed Findings by Law
    this.addDetailedFindings(doc, findings, lawsResult.rows);
    
    // Remediation Checklist
    this.addRemediationChecklist(doc, findings);
    
    // Disclaimer
    this.addDisclaimer(doc);
    
    return doc;
  }

  addTitlePage(doc, scan, laws) {
    doc.fontSize(24)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text('Sentinel.ai', 50, 100, { align: 'center' });
    
    doc.fontSize(18)
       .font('Helvetica')
       .fillColor('#16213e')
       .text('Legal Risk Assessment Report', 50, 140, { align: 'center' });
    
    doc.moveDown(2);
    
    doc.fontSize(12)
       .fillColor('#0f3460')
       .text(`Website: ${scan.url}`, 50, 220, { align: 'left' });
    
    doc.text(`Domain: ${scan.domain}`, 50, 245);
    
    if (scan.company_location) {
      doc.text(`Company Location: ${scan.company_location}`, 50, 270);
    }
    
    doc.text(`Scan Date: ${new Date(scan.completed_at).toLocaleDateString()}`, 50, 295);
    doc.text(`Risk Score: ${scan.risk_score} (${scan.risk_level.toUpperCase()})`, 50, 320);
    doc.text(`Total Findings: ${scan.findings?.length || 0}`, 50, 345);
    
    doc.moveDown();
    doc.text('Applicable Laws:', 50, 390, { underline: true });
    
    laws.forEach((law, index) => {
      doc.text(`  • ${law.name} (${law.jurisdiction})`, 60, 415 + (index * 20));
    });
    
    doc.addPage();
  }

  addExecutiveSummary(doc, scan, findings) {
    doc.fontSize(18)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text('Executive Summary', 50, 50);
    
    doc.moveDown();
    
    doc.fontSize(11)
       .font('Helvetica')
       .fillColor('#16213e');
    
    const summary = `This report provides an automated risk assessment for ${scan.domain} based on 
observable technical signals and compliance requirements. The assessment identified ${findings.length} 
potential risk indicators across ${findings.filter(f => f.severity === 'high').length} high-severity, 
${findings.filter(f => f.severity === 'medium').length} medium-severity, and 
${findings.filter(f => f.severity === 'low').length} low-severity findings.

Risk Level: ${scan.risk_level.toUpperCase()}
Risk Score: ${scan.risk_score}/100

This assessment is based on automated scanning and does not constitute legal advice. 
Consult with a licensed attorney for legal compliance guidance.`;
    
    doc.text(summary, 50, 100, {
      width: 500,
      align: 'justify',
    });
    
    doc.addPage();
  }

  addPagesScanned(doc, pages) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text('Pages Scanned', 50, 50);
    
    doc.moveDown();
    
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#16213e');
    
    pages.forEach((page, index) => {
      const y = 100 + (index * 40);
      doc.text(`${index + 1}. ${page.url}`, 50, y);
      if (page.title && page.title !== 'Untitled Page') {
        doc.fontSize(9)
           .fillColor('#666')
           .text(`   ${page.title}`, 60, y + 15);
      }
    });
    
    doc.addPage();
  }

  addFindingsSection(doc, title, findings) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text(title, 50, 50);
    
    doc.moveDown(0.5);
    
    findings.forEach((finding, index) => {
      const startY = doc.y;
      
      // Check if we need a new page
      if (startY > 650) {
        doc.addPage();
        doc.y = 50;
      }
      
      const severityColor = {
        high: '#d32f2f',
        medium: '#f57c00',
        low: '#388e3c',
      }[finding.severity] || '#666';
      
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor(severityColor)
         .text(`${finding.severity.toUpperCase()}: ${finding.law_name}`, 50, doc.y);
      
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor('#16213e')
         .text(`Page: ${finding.page_url || 'Multiple pages'}`, 50, doc.y + 15);
      
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#0f3460')
         .text(finding.description, 50, doc.y + 30, {
           width: 500,
           align: 'justify',
         });
      
      doc.moveDown();
    });
    
    doc.addPage();
  }

  addDetailedFindings(doc, findings, laws) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text('Detailed Findings by Law', 50, 50);
    
    doc.moveDown();
    
    laws.forEach(law => {
      const lawFindings = findings.filter(f => f.law_code === law.code);
      
      if (lawFindings.length === 0) return;
      
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .fillColor('#16213e')
         .text(`${law.name} (${law.code})`, 50, doc.y);
      
      doc.moveDown(0.5);
      
      lawFindings.forEach(finding => {
        if (doc.y > 700) {
          doc.addPage();
        }
        
        doc.fontSize(11)
           .font('Helvetica-Bold')
           .fillColor('#0f3460')
           .text(`Page: ${finding.page_url || 'Multiple pages'}`, 50, doc.y);
        
        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#16213e')
           .text(finding.requirement_description, 50, doc.y + 15, {
             width: 500,
           });
        
        doc.fontSize(9)
           .fillColor('#666')
           .text(finding.description, 50, doc.y + 15, {
             width: 500,
           });
        
        doc.moveDown();
      });
      
      doc.moveDown();
    });
    
    doc.addPage();
  }

  addRemediationChecklist(doc, findings) {
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#1a1a2e')
       .text('Remediation Checklist', 50, 50);
    
    doc.moveDown();
    
    const bySeverity = {
      high: findings.filter(f => f.severity === 'high'),
      medium: findings.filter(f => f.severity === 'medium'),
      low: findings.filter(f => f.severity === 'low'),
    };
    
    ['high', 'medium', 'low'].forEach(severity => {
      if (bySeverity[severity].length === 0) return;
      
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#16213e')
         .text(`${severity.toUpperCase()} Priority`, 50, doc.y);
      
      doc.moveDown(0.5);
      
      bySeverity[severity].forEach((finding, index) => {
        if (doc.y > 700) {
          doc.addPage();
        }
        
        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#0f3460')
           .text(`□ ${finding.law_name}: ${finding.requirement_description}`, 50, doc.y);
        
        doc.fontSize(9)
           .fillColor('#666')
           .text(`   Page: ${finding.page_url || 'Multiple pages'}`, 60, doc.y + 15);
        
        doc.fontSize(8)
           .fillColor('#666')
           .text(`   ${finding.remediation.substring(0, 200)}...`, 60, doc.y + 15, {
             width: 480,
           });
        
        doc.moveDown();
      });
      
      doc.moveDown();
    });
  }

  addDisclaimer(doc) {
    doc.addPage();
    
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#d32f2f')
       .text('Important Disclaimer', 50, 50, { align: 'center' });
    
    doc.moveDown();
    
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#16213e')
       .text(`Sentinel.ai provides automated risk indicators for informational purposes only and does not 
constitute legal advice or a guarantee of compliance. This report is based on observable technical 
signals and automated analysis of website content.

The findings in this report are potential risk indicators based on automated scanning. Actual legal 
compliance requires comprehensive analysis by a licensed attorney familiar with applicable laws in 
your jurisdiction.

Sentinel.ai is not a law firm and does not provide legal services. For legal advice regarding 
compliance with privacy and accessibility laws, please consult with a qualified attorney.

This assessment does not certify compliance, declare violations, or guarantee legal protection. 
Use of this report is at your own risk.`, 50, 100, {
         width: 500,
         align: 'justify',
       });
  }
}

module.exports = new PDFGenerator();






