const nodemailer = require('nodemailer');
const pdfGenerator = require('./pdfGenerator');
const pool = require('../db/connection');

// Centralized default "from" address used across all outbound emails
// Note: Use onboarding@resend.dev for testing, or verify your own domain in Resend
const DEFAULT_FROM =
  process.env.EMAIL_FROM ||
  'Sentinel Agency <onboarding@resend.dev>';

// When set (e.g. to your Resend account email), all emails are sent to this address instead.
// Use this when using Resend's testing from (onboarding@resend.dev), which only allows sending to your own email.
// Leave unset for production or after verifying a domain.
function resolveTo(intendedRecipient) {
  const testRecipient = process.env.EMAIL_TEST_RECIPIENT;
  if (testRecipient) {
    console.log(`[Email] Test mode: redirecting to ${testRecipient} (intended: ${intendedRecipient})`);
    return testRecipient;
  }
  return intendedRecipient;
}

class EmailService {
  constructor() {
    // Initialize email transporter
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    // Support multiple email providers (Resend, SendGrid, MS365, Gmail, etc.)
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.resend.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // false for STARTTLS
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
      // Standard SMTP (MS365, Gmail, SendGrid, etc.)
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
        from: DEFAULT_FROM,
        to: resolveTo(recipientEmail),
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
        from: DEFAULT_FROM,
        to: resolveTo(user.email),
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
        from: DEFAULT_FROM,
        to: resolveTo(email),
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
        from: DEFAULT_FROM,
        to: resolveTo(email),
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
        from: DEFAULT_FROM,
        to: resolveTo(email),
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

  /**
   * Send welcome confirmation email (activation email)
   * This is the primary signup confirmation that welcomes users and prompts first scan
   */
  async sendWelcomeConfirmationEmail(email, name, options = {}) {
    try {
      const { hasPriorScan = false, latestScan = null } = options;
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const dashboardUrl = `${appUrl}/dashboard`;
      
      // Dynamic CTA based on whether user has a prior scan
      let ctaSection;
      if (hasPriorScan && latestScan) {
        const reportUrl = `${appUrl}/scan/${latestScan.id}`;
        ctaSection = `
          <div style="background: linear-gradient(135deg, #f0f9f4 0%, #e8f5e9 100%); padding: 24px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #4a7c59;">
            <h3 style="margin: 0 0 12px 0; color: #2d5a3d;">🎉 Your Report is Ready</h3>
            <p style="margin: 0 0 16px 0; color: #333;">We noticed you already ran a scan! Your compliance report for <strong>${latestScan.domain}</strong> is waiting for you.</p>
            <p style="margin: 0 0 8px 0; color: #666; font-size: 14px;">
              <strong>Risk Score:</strong> ${latestScan.risk_score}/100 (${latestScan.risk_level.toUpperCase()})
            </p>
            <a href="${reportUrl}" 
               style="background-color: #4a7c59; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; margin-top: 12px;">
              View Your Report →
            </a>
          </div>
        `;
      } else {
        ctaSection = `
          <div style="background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%); padding: 28px; border-radius: 12px; margin: 24px 0; text-align: center;">
            <h3 style="margin: 0 0 12px 0; color: white;">🔍 Run Your First Scan</h3>
            <p style="margin: 0 0 20px 0; color: #b0b0c0;">
              Enter your website URL and get a comprehensive ADA & privacy compliance report in under 2 minutes.
            </p>
            <a href="${dashboardUrl}" 
               style="background-color: #4a7c59; color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
              Start Free Scan →
            </a>
          </div>
        `;
      }

      const mailOptions = {
        from: DEFAULT_FROM,
        to: resolveTo(email),
        subject: 'Welcome to Sentinel.ai — Your Account is Ready',
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
            
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%); padding: 32px; text-align: center;">
              <h1 style="margin: 0; color: white; font-size: 28px; font-weight: 700;">🛡️ Sentinel.ai</h1>
              <p style="margin: 8px 0 0 0; color: #b0b0c0; font-size: 14px;">Legal Risk Intelligence</p>
            </div>

            <!-- Body -->
            <div style="padding: 32px;">
              <h2 style="color: #1a1a2e; margin: 0 0 16px 0;">Welcome${name ? `, ${name}` : ''}!</h2>
              
              <p style="color: #333; line-height: 1.6; margin: 0 0 16px 0;">
                Your Sentinel.ai account is now active. You're ready to start monitoring your website's 
                legal and accessibility compliance.
              </p>

              ${ctaSection}

              <!-- What We Check -->
              <h3 style="color: #1a1a2e; margin: 32px 0 16px 0; border-bottom: 2px solid #f0f0f0; padding-bottom: 8px;">
                What Sentinel Checks
              </h3>
              
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0;">
                    <strong style="color: #1a1a2e;">♿ ADA/WCAG 2.1</strong>
                    <p style="margin: 4px 0 0 0; color: #666; font-size: 14px;">
                      Accessibility for users with disabilities
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0;">
                    <strong style="color: #1a1a2e;">🔒 GDPR</strong>
                    <p style="margin: 4px 0 0 0; color: #666; font-size: 14px;">
                      Cookie consent, privacy policies, data rights
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; border-bottom: 1px solid #f0f0f0;">
                    <strong style="color: #1a1a2e;">📋 CalOPPA</strong>
                    <p style="margin: 4px 0 0 0; color: #666; font-size: 14px;">
                      California privacy requirements
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0;">
                    <strong style="color: #1a1a2e;">👶 COPPA</strong>
                    <p style="margin: 4px 0 0 0; color: #666; font-size: 14px;">
                      Children's privacy protection
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Quick Tips -->
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 24px;">
                <h4 style="margin: 0 0 12px 0; color: #1a1a2e;">💡 Quick Tips</h4>
                <ul style="margin: 0; padding-left: 20px; color: #555; line-height: 1.8;">
                  <li>Start with your homepage or highest-traffic page</li>
                  <li>Check your checkout flow and signup forms</li>
                  <li>Review any pages collecting personal data</li>
                </ul>
              </div>

            </div>

            <!-- Footer -->
            <div style="background: #f8f9fa; padding: 24px 32px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="margin: 0 0 8px 0; color: #666; font-size: 13px;">
                Questions? Reply to this email — we read every message.
              </p>
              <p style="margin: 0; color: #999; font-size: 12px;">
                © ${new Date().getFullYear()} Sentinel.ai • 
                <a href="${appUrl}/privacy" style="color: #4a7c59;">Privacy</a> • 
                <a href="${appUrl}/terms" style="color: #4a7c59;">Terms</a>
              </p>
            </div>

          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Welcome confirmation email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Welcome confirmation email would be sent to:', email);
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send welcome confirmation email error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send scan quota urgency email
   * Creates urgency around unused scans to drive product engagement
   */
  async sendQuotaUrgencyEmail(email, name, options = {}) {
    try {
      const {
        emailType,
        scansRemaining,
        scansLimit,
        scansUsed,
        resetDate,
        daysUntilReset,
        websites = [],
        plan,
      } = options;

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const dashboardUrl = `${appUrl}/dashboard`;
      const resetDateStr = resetDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'long', 
        day: 'numeric' 
      });

      // Subject line based on urgency
      const subjects = {
        scan_quota_2_remaining: `⚡ 2 scans remaining this month — don't let them expire`,
        scan_quota_1_remaining: `🔴 Last scan remaining — use it before ${resetDateStr}`,
        scan_quota_5_day_reminder: `📅 ${scansRemaining} unused scan${scansRemaining > 1 ? 's' : ''} expire in 5 days`,
        scan_quota_24_hour_reminder: `⏰ Final reminder: ${scansRemaining} scan${scansRemaining > 1 ? 's' : ''} expire tomorrow`,
      };

      // Urgency messaging based on type
      const urgencyBlocks = {
        scan_quota_2_remaining: {
          emoji: '⚡',
          headline: 'You have 2 scans remaining',
          color: '#f59e0b',
          message: `Your ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan includes ${scansLimit} scans/month. You've used ${scansUsed} — time to put the rest to work!`,
        },
        scan_quota_1_remaining: {
          emoji: '🔴',
          headline: 'Only 1 scan left this month',
          color: '#ef4444',
          message: `This is your last scan before your quota resets on ${resetDateStr}. Make it count!`,
        },
        scan_quota_5_day_reminder: {
          emoji: '📅',
          headline: `${scansRemaining} scan${scansRemaining > 1 ? 's' : ''} expire in 5 days`,
          color: '#3b82f6',
          message: `Your monthly scans reset on ${resetDateStr}. Don't leave value on the table — here's how to use them:`,
        },
        scan_quota_24_hour_reminder: {
          emoji: '⏰',
          headline: `Final reminder: ${scansRemaining} scan${scansRemaining > 1 ? 's' : ''} expire tomorrow`,
          color: '#ef4444',
          message: `Last chance! Your quota resets tomorrow at midnight. Run a quick scan to maximize your plan:`,
        },
      };

      const urgency = urgencyBlocks[emailType] || urgencyBlocks.scan_quota_2_remaining;

      // Build website suggestions section
      let websiteSuggestions = '';
      if (websites.length > 0) {
        const websiteRows = websites.map(w => `
          <tr>
            <td style="padding: 12px; border-bottom: 1px solid #f0f0f0;">
              <strong style="color: #1a1a2e;">${w.domain}</strong>
              ${w.last_risk_score !== null ? `
                <span style="margin-left: 12px; padding: 4px 8px; background: ${w.last_risk_score > 50 ? '#fef3c7' : '#d1fae5'}; border-radius: 4px; font-size: 12px;">
                  Risk: ${w.last_risk_score}/100
                </span>
              ` : ''}
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #f0f0f0; text-align: right;">
              <a href="${dashboardUrl}/websites/${w.id}" 
                 style="color: #4a7c59; text-decoration: none; font-weight: 500;">
                Scan Now →
              </a>
            </td>
          </tr>
        `).join('');

        websiteSuggestions = `
          <div style="margin: 24px 0;">
            <h4 style="color: #1a1a2e; margin: 0 0 12px 0;">Your Websites</h4>
            <table style="width: 100%; border-collapse: collapse; background: #f8f9fa; border-radius: 8px; overflow: hidden;">
              ${websiteRows}
            </table>
          </div>
        `;
      }

      // Ideas for using remaining scans
      const scanIdeas = `
        <div style="background: #f0f9f4; padding: 20px; border-radius: 8px; margin: 24px 0;">
          <h4 style="margin: 0 0 12px 0; color: #2d5a3d;">💡 Ideas for Your ${scansRemaining > 1 ? 'Remaining Scans' : 'Last Scan'}</h4>
          <ul style="margin: 0; padding-left: 20px; color: #555; line-height: 1.8;">
            <li><strong>Re-scan after fixes</strong> — verify your improvements</li>
            <li><strong>Check new pages</strong> — recently launched features or landing pages</li>
            <li><strong>Audit your checkout</strong> — high-risk for compliance issues</li>
            <li><strong>Test mobile experience</strong> — often has different accessibility issues</li>
          </ul>
        </div>
      `;

      const mailOptions = {
        from: DEFAULT_FROM,
        to: resolveTo(email),
        subject: subjects[emailType] || subjects.scan_quota_2_remaining,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
            
            <!-- Header with urgency -->
            <div style="background: ${urgency.color}; padding: 24px; text-align: center;">
              <span style="font-size: 48px;">${urgency.emoji}</span>
              <h1 style="margin: 12px 0 0 0; color: white; font-size: 22px; font-weight: 700;">
                ${urgency.headline}
              </h1>
            </div>

            <!-- Body -->
            <div style="padding: 32px;">
              <p style="color: #333; line-height: 1.6; margin: 0 0 20px 0;">
                Hi${name ? ` ${name}` : ''},
              </p>
              
              <p style="color: #333; line-height: 1.6; margin: 0 0 20px 0;">
                ${urgency.message}
              </p>

              <!-- Scan meter visual -->
              <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; margin: 24px 0;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                  <span style="color: #666; font-size: 14px;">Scans Used</span>
                  <span style="color: #1a1a2e; font-weight: 600;">${scansUsed} of ${scansLimit}</span>
                </div>
                <div style="background: #e0e0e0; height: 8px; border-radius: 4px; overflow: hidden;">
                  <div style="background: ${urgency.color}; height: 100%; width: ${(scansUsed / scansLimit) * 100}%; border-radius: 4px;"></div>
                </div>
                <p style="margin: 12px 0 0 0; color: #666; font-size: 13px; text-align: center;">
                  Resets on ${resetDateStr}
                </p>
              </div>

              ${websiteSuggestions}

              ${scanIdeas}

              <!-- CTA -->
              <div style="text-align: center; margin: 32px 0;">
                <a href="${dashboardUrl}" 
                   style="background-color: #4a7c59; color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
                  Run a Scan Now →
                </a>
              </div>

              <!-- Upgrade hint -->
              ${plan === 'basic' ? `
                <div style="background: linear-gradient(135deg, #f8f4ff 0%, #f0e6ff 100%); padding: 20px; border-radius: 8px; border-left: 4px solid #8b5cf6;">
                  <p style="margin: 0; color: #5b21b6; font-size: 14px;">
                    <strong>Need more scans?</strong> Upgrade to Pro for 4 scans/month plus privacy scanning and alerts.
                    <a href="${appUrl}/plans" style="color: #7c3aed; font-weight: 600;">See plans →</a>
                  </p>
                </div>
              ` : ''}

            </div>

            <!-- Footer -->
            <div style="background: #f8f9fa; padding: 24px 32px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="margin: 0 0 8px 0; color: #666; font-size: 13px;">
                This is a product notification from Sentinel.ai
              </p>
              <p style="margin: 0; color: #999; font-size: 12px;">
                © ${new Date().getFullYear()} Sentinel.ai • 
                <a href="${appUrl}/dashboard/settings" style="color: #4a7c59;">Email preferences</a>
              </p>
            </div>

          </div>
        `,
      };

      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Quota urgency email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        console.log('Quota urgency email would be sent to:', email);
        console.log('Email type:', emailType);
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send quota urgency email error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendTrialScanEmail(scanId, userId) {
    try {
      // Get user and scan info
      const scanResult = await pool.query(
        `SELECT s.*, w.url, w.domain, u.email, u.name, s.is_trial_scan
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

      // Get first finding for the email
      const findingsResult = await pool.query(
        `SELECT f.*, l.name as law_name
         FROM findings f
         JOIN laws l ON f.law_id = l.id
         WHERE f.scan_id = $1
         ORDER BY 
           CASE f.severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
           f.created_at
         LIMIT 1`,
        [scanId]
      );

      const sampleFinding = findingsResult.rows[0];

      // Get risk breakdown
      const breakdownResult = await pool.query(
        `SELECT 
           COUNT(*) FILTER (WHERE severity = 'high' AND finding_type = 'privacy') as privacy_high,
           COUNT(*) FILTER (WHERE severity = 'medium' AND finding_type = 'privacy') as privacy_medium,
           COUNT(*) FILTER (WHERE severity = 'high' AND finding_type = 'accessibility') as ada_high,
           COUNT(*) FILTER (WHERE severity = 'medium' AND finding_type = 'accessibility') as ada_medium,
           COUNT(*) as total_findings
         FROM findings
         WHERE scan_id = $1`,
        [scanId]
      );
      
      const breakdown = breakdownResult.rows[0];

      // Prepare email with anti-churn messaging
      const mailOptions = {
        from: DEFAULT_FROM,
        to: resolveTo(scan.email),
        subject: `⚠️ Your site has ${breakdown.total_findings || 0} compliance issues - Protection needed`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">⚠️ Your Site Is Exposed</h1>
            </div>
            
            <div style="background: #fff; padding: 30px; border: 2px solid #ef4444; border-top: none; border-radius: 0 0 10px 10px;">
              <p style="font-size: 18px; color: #1f2937; margin-top: 0;">
                Hi ${scan.name || 'there'},
              </p>
              
              <p style="font-size: 16px; color: #374151; line-height: 1.6;">
                We just scanned <strong>${scan.domain}</strong> and found <strong style="color: #ef4444;">${breakdown.total_findings || 0} compliance issues</strong> that could expose you to legal action.
              </p>

              <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 20px; margin: 25px 0; border-radius: 5px;">
                <h2 style="color: #dc2626; margin-top: 0; font-size: 20px;">🚨 Critical Finding</h2>
                ${sampleFinding ? `
                  <p style="margin: 10px 0; color: #374151;">
                    <strong>${sampleFinding.description}</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">
                      Applies to: ${sampleFinding.law_name || 'Multiple regulations'}<br>
                      Severity: <span style="color: ${sampleFinding.severity === 'high' ? '#ef4444' : sampleFinding.severity === 'medium' ? '#f59e0b' : '#3b82f6'}">${sampleFinding.severity.toUpperCase()}</span>
                    </span>
                  </p>
                ` : ''}
              </div>

              <div style="background: #1f2937; color: white; padding: 20px; border-radius: 8px; margin: 25px 0;">
                <h3 style="margin-top: 0; color: #ef4444;">❌ Protection Status: INACTIVE</h3>
                <ul style="list-style: none; padding: 0; margin: 10px 0;">
                  <li style="padding: 5px 0;">❌ Continuous monitoring: OFF</li>
                  <li style="padding: 5px 0;">❌ Legal change alerts: OFF</li>
                  <li style="padding: 5px 0;">❌ Risk tracking: OFF</li>
                </ul>
                <p style="margin: 15px 0 0 0; font-size: 14px; color: #d1d5db;">
                  <strong>Warning:</strong> This scan only reflects your site at one moment in time. 
                  New risks can appear without your knowledge, and you won't be alerted to legal changes.
                </p>
              </div>

              <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 25px 0;">
                <h3 style="margin-top: 0; color: #1f2937;">Risk Breakdown</h3>
                <p style="margin: 10px 0; color: #374151;">
                  <strong>Total Issues:</strong> ${breakdown.total_findings}<br>
                  <strong>Privacy Risks:</strong> ${(parseInt(breakdown.privacy_high || 0) + parseInt(breakdown.privacy_medium || 0))} detected<br>
                  <strong>ADA/Accessibility:</strong> ${(parseInt(breakdown.ada_high || 0) + parseInt(breakdown.ada_medium || 0))} violations
                </p>
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/onboarding" 
                   style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); 
                          color: white; 
                          padding: 16px 32px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          display: inline-block;
                          font-weight: bold;
                          font-size: 16px;
                          box-shadow: 0 4px 6px rgba(239, 68, 68, 0.3);">
                  🔒 Activate Protection Now
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin-top: 30px;">
                This was a <strong>free trial scan</strong>. To see all detected issues, step-by-step fixes, 
                and enable continuous protection, upgrade to a Sentinel plan.
              </p>

              <p style="color: #9ca3af; font-size: 12px; margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
                <strong>Important:</strong> This scan provides automated risk indicators for informational purposes only 
                and does not constitute legal advice. Consult with a licensed attorney for legal compliance guidance.
              </p>
            </div>
          </div>
        `,
      };

      // Send email
      if (this.transporter) {
        const info = await this.transporter.sendMail(mailOptions);
        console.log('Trial scan email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
      } else {
        // Development mode - log to console
        console.log('Trial scan email would be sent:', JSON.stringify(mailOptions, null, 2));
        return { success: true, messageId: 'logged-to-console' };
      }
    } catch (error) {
      console.error('Send trial scan email error:', error);
      throw error;
    }
  }
}

module.exports = new EmailService();

