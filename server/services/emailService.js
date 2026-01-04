const nodemailer = require('nodemailer');
const pdfGenerator = require('./pdfGenerator');
const pool = require('../db/connection');

class EmailService {
  constructor() {
    // Initialize email transporter
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    // Support multiple email providers
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    };

    // If using Gmail with OAuth2, use OAuth2
    if (process.env.SMTP_OAUTH2_CLIENT_ID) {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          type: 'OAuth2',
          user: process.env.SMTP_USER,
          clientId: process.env.SMTP_OAUTH2_CLIENT_ID,
          clientSecret: process.env.SMTP_OAUTH2_CLIENT_SECRET,
          refreshToken: process.env.SMTP_OAUTH2_REFRESH_TOKEN,
        },
      });
    } else if (emailConfig.auth.user && emailConfig.auth.pass) {
      // Standard SMTP
      this.transporter = nodemailer.createTransport(emailConfig);
    } else {
      // No email configured - use console.log for development
      console.warn('Email service not configured - emails will be logged to console');
      this.transporter = null;
    }
  }

  async sendReportEmail(scanId, userId, recipientEmail) {
    try {
      // Get user and scan info
      const scanResult = await pool.query(
        `SELECT s.*, w.url, w.domain, u.email, u.name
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

      if (scan.status !== 'completed') {
        throw new Error('Scan not completed yet');
      }

      // Generate PDF
      const doc = await pdfGenerator.generateReport(scanId, userId);
      
      // Convert PDF to buffer
      const pdfBuffer = await new Promise((resolve, reject) => {
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
        doc.end();
      });

      // Prepare email
      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@sentinel.ai',
        to: recipientEmail,
        subject: `Sentinel.ai Legal Risk Report - ${scan.domain}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a2e;">Your Legal Risk Assessment Report</h2>
            <p>Hello ${scan.name || 'there'},</p>
            <p>Your legal risk assessment report for <strong>${scan.domain}</strong> is ready.</p>
            
            <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Scan Summary</h3>
              <p><strong>Website:</strong> ${scan.url}</p>
              <p><strong>Risk Score:</strong> ${scan.risk_score}/100 (${scan.risk_level.toUpperCase()})</p>
              <p><strong>Scan Date:</strong> ${new Date(scan.completed_at).toLocaleDateString()}</p>
            </div>
            
            <p>Please find your detailed report attached as a PDF. This report includes:</p>
            <ul>
              <li>Executive summary with risk score</li>
              <li>All pages scanned during the assessment</li>
              <li>Privacy risk indicators with specific page locations</li>
              <li>Accessibility risk indicators with specific page locations</li>
              <li>Detailed findings organized by applicable laws</li>
              <li>Remediation checklist prioritized by severity</li>
            </ul>
            
            <p style="margin-top: 30px;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/scan/${scanId}" 
                 style="background-color: #1a1a2e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                View Report Online
              </a>
            </p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px;">
              <strong>Important:</strong> This report provides automated risk indicators for informational purposes only 
              and does not constitute legal advice. Consult with a licensed attorney for legal compliance guidance.
            </p>
            
            <p style="color: #666; font-size: 12px;">
              Best regards,<br>
              The Sentinel.ai Team
            </p>
          </div>
        `,
        attachments: [
          {
            filename: `sentinel-report-${scan.domain}-${scanId}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ],
      };

      // Send email
      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Report email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        // Development mode - log to console
        console.log('Email would be sent:', JSON.stringify(mailOptions, null, 2));
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send report email error:', error);
      throw error;
    }
  }

  async sendAlertEmail(userId, alert) {
    try {
      // Get user info
      const userResult = await pool.query(
        'SELECT email, name FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const user = userResult.rows[0];

      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@sentinel.ai',
        to: user.email,
        subject: `Sentinel.ai Alert: ${alert.title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a2e;">Security Alert</h2>
            <p>Hello ${user.name || 'there'},</p>
            
            <div style="background-color: ${this.getSeverityColor(alert.severity)}; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: white;">${alert.title}</h3>
              <p style="color: white; margin-bottom: 0;">${alert.description}</p>
            </div>
            
            <p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/alerts" 
                 style="background-color: #1a1a2e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                View Alert
              </a>
            </p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px;">
              Best regards,<br>
              The Sentinel.ai Team
            </p>
          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Alert email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Alert email would be sent:', JSON.stringify(mailOptions, null, 2));
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send alert email error:', error);
      throw error;
    }
  }

  getSeverityColor(severity) {
    const colors = {
      high: '#d32f2f',
      medium: '#f57c00',
      low: '#388e3c',
    };
    return colors[severity] || '#666';
  }

  async sendPasswordResetEmail(email, resetToken) {
    try {
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@sentinel.ai',
        to: email,
        subject: 'Reset Your Sentinel.ai Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a2e;">Password Reset Request</h2>
            <p>Hello,</p>
            <p>We received a request to reset your password for your Sentinel.ai account.</p>
            
            <p style="margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background-color: #4a7c59; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
                Reset Password
              </a>
            </p>
            
            <p style="color: #666;">If the button above doesn't work, copy and paste this link into your browser:</p>
            <p style="color: #4a7c59; word-break: break-all;">${resetUrl}</p>
            
            <p style="color: #666; margin-top: 30px;">
              This link will expire in 1 hour for security reasons. If you didn't request a password reset, 
              you can safely ignore this email - your password will remain unchanged.
            </p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px;">
              Best regards,<br>
              The Sentinel.ai Team
            </p>
          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Password reset email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Password reset email would be sent to:', email);
        console.log('Reset URL:', resetUrl);
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send password reset email error:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(email, name) {
    try {
      const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`;
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@sentinel.ai',
        to: email,
        subject: 'Welcome to Sentinel.ai - Get Started with Your First Scan',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a2e;">Welcome to Sentinel.ai! 🛡️</h2>
            <p>Hello ${name || 'there'},</p>
            <p>Thank you for signing up! You're now ready to start monitoring your website's legal and accessibility compliance.</p>
            
            <h3 style="color: #1a1a2e;">Getting Started</h3>
            <ol>
              <li><strong>Run your first scan</strong> - Enter your website URL to get a comprehensive compliance report</li>
              <li><strong>Review findings</strong> - See which laws apply to your website and identify potential risks</li>
              <li><strong>Fix issues</strong> - Follow our actionable remediation steps to improve compliance</li>
              <li><strong>Set up monitoring</strong> - Schedule regular scans to stay on top of compliance (Pro plan)</li>
            </ol>
            
            <p style="margin: 30px 0;">
              <a href="${dashboardUrl}" 
                 style="background-color: #4a7c59; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
                Go to Dashboard
              </a>
            </p>
            
            <h3 style="color: #1a1a2e;">What We Check</h3>
            <ul>
              <li><strong>GDPR</strong> - Cookie consent, privacy policies, data rights</li>
              <li><strong>ADA/WCAG</strong> - Accessibility for users with disabilities</li>
              <li><strong>CalOPPA</strong> - California privacy requirements</li>
              <li><strong>COPPA</strong> - Children's privacy protection</li>
            </ul>
            
            <p style="color: #666; margin-top: 30px;">
              Have questions? Reply to this email or visit our support center.
            </p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px;">
              Best regards,<br>
              The Sentinel.ai Team
            </p>
          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Welcome email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Welcome email would be sent to:', email);
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send welcome email error:', error);
      // Don't throw - welcome email failure shouldn't block registration
      return { success: false, error: error.message };
    }
  }

  async sendEmailVerification(email, verificationToken) {
    try {
      const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@sentinel.ai',
        to: email,
        subject: 'Verify Your Sentinel.ai Email Address',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a1a2e;">Verify Your Email Address</h2>
            <p>Hello,</p>
            <p>Thank you for signing up for Sentinel.ai! Please verify your email address to complete your registration.</p>
            
            <p style="margin: 30px 0;">
              <a href="${verifyUrl}" 
                 style="background-color: #4a7c59; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
                Verify Email Address
              </a>
            </p>
            
            <p style="color: #666;">If the button above doesn't work, copy and paste this link into your browser:</p>
            <p style="color: #4a7c59; word-break: break-all;">${verifyUrl}</p>
            
            <p style="color: #666; margin-top: 30px;">
              This link will expire in 24 hours. If you didn't create an account, you can safely ignore this email.
            </p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px;">
              Best regards,<br>
              The Sentinel.ai Team
            </p>
          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Verification email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Verification email would be sent to:', email);
        console.log('Verify URL:', verifyUrl);
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send verification email error:', error);
      throw error;
    }
  }
}

module.exports = new EmailService();

