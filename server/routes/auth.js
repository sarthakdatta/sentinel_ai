const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('../db/connection');
const { generateToken } = require('../middleware/auth');
const emailService = require('../services/emailService');
const emailEventService = require('../services/emailEventService');
const { validateRegister, validateLogin, validateForgotPassword, validateResetPassword } = require('../middleware/validation');

const router = express.Router();

const isPrelaunchMode = () => process.env.PRELAUNCH_MODE !== 'false';

async function isBetaTester(email) {
  if (!email) return false;
  try {
    const result = await pool.query('SELECT email FROM beta_testers WHERE email = $1', [email.toLowerCase()]);
    return result.rows.length > 0;
  } catch (error) {
    console.error('Beta tester lookup failed:', error);
    return false;
  }
}

// Configure Google OAuth strategy (only if credentials are configured)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback',
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists with this Google ID
      let userResult = await pool.query(
        'SELECT id, email, name, google_id FROM users WHERE google_id = $1 OR email = $2',
        [profile.id, profile.emails[0].value]
      );

      if (userResult.rows.length > 0) {
        // User exists - update Google ID if needed
        const user = userResult.rows[0];
        if (!user.google_id) {
          await pool.query(
            'UPDATE users SET google_id = $1 WHERE id = $2',
            [profile.id, user.id]
          );
        }
        return done(null, user);
      }

      if (isPrelaunchMode() && !(await isBetaTester(profile.emails[0].value))) {
        return done(null, false, { message: 'Registration is invite-only during pre-launch.' });
      }

      // Create new user
      const newUser = await pool.query(
        `INSERT INTO users (email, name, google_id, password_hash, email_verified) 
         VALUES ($1, $2, $3, NULL, TRUE) 
         RETURNING id, email, name, google_id`,
        [
          profile.emails[0].value,
          profile.displayName || profile.name?.givenName || null,
          profile.id,
        ]
      );

      const user = newUser.rows[0];

      // Create free subscription
      await pool.query(
        'INSERT INTO subscriptions (user_id, plan, status) VALUES ($1, $2, $3)',
        [user.id, 'free', 'active']
      );

      // Trigger welcome email for new Google OAuth users
      emailEventService.triggerWelcomeEmail(user.id, { hasPriorScan: false }).catch(err => {
        console.error('Failed to send welcome email for Google OAuth user:', err);
      });

      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }));
  console.log('✅ Google OAuth configured');
} else {
  console.log('ℹ️  Google OAuth not configured (GOOGLE_CLIENT_ID/SECRET not set)');
}

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query('SELECT id, email, name, google_id FROM users WHERE id = $1', [id]);
    done(null, result.rows[0]);
  } catch (error) {
    done(error, null);
  }
});

// Register
router.post('/register', validateRegister, async (req, res) => {
  try {
    const { email, password, name, company_location } = req.body;

    if (isPrelaunchMode() && !(await isBetaTester(email))) {
      return res.status(403).json({
        error: 'Registration is currently invite-only during pre-launch. Please join the waitlist.',
        code: 'PRELAUNCH_INVITE_ONLY',
      });
    }

    // Check if user exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, name, company_location, email_verified) VALUES ($1, $2, $3, $4, FALSE) RETURNING id, email, name, company_location',
      [email, passwordHash, name || null, company_location || null]
    );

    const user = result.rows[0];

    // Create free subscription
    await pool.query(
      'INSERT INTO subscriptions (user_id, plan, status) VALUES ($1, $2, $3)',
      [user.id, 'free', 'active']
    );

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store verification token
    await pool.query(
      'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    // Send verification email (don't block registration if email fails)
    emailService.sendEmailVerification(email, verificationToken).catch(err => {
      console.error('Failed to send verification email:', err);
    });

    // Trigger welcome confirmation email via event system
    // This checks if user had any prior scans (from anonymous usage) and personalizes the email
    emailEventService.triggerWelcomeEmail(user.id, { hasPriorScan: false }).catch(err => {
      console.error('Failed to send welcome confirmation email:', err);
    });

    const token = generateToken(user.id);

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        company_location: user.company_location,
        email_verified: false,
      },
      token,
      message: 'Account created! Please check your email to verify your account.',
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    if (!user.password_hash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user.id);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        company_location: user.company_location,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
router.get('/me', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.name, u.company_location, s.plan, s.status,
              COALESCE(p.automated_scan_reports, TRUE) as automated_scan_reports
       FROM users u
       LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
       LEFT JOIN user_email_preferences p ON u.id = p.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const row = result.rows[0];
    const user = {
      id: row.id,
      email: row.email,
      name: row.name,
      company_location: row.company_location,
      plan: row.plan,
      status: row.status,
      automated_scan_reports: row.automated_scan_reports !== false,
    };
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Get email/scan preferences (for settings page)
router.get('/preferences', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT COALESCE(automated_scan_reports, TRUE) as automated_scan_reports
       FROM user_email_preferences WHERE user_id = $1`,
      [req.user.id]
    );
    const prefs = result.rows[0] || { automated_scan_reports: true };
    res.json({
      preferences: {
        automated_scan_reports: prefs.automated_scan_reports !== false,
      },
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

// Update email/scan preferences
router.patch('/preferences', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const { automated_scan_reports } = req.body || {};
    if (typeof automated_scan_reports !== 'boolean') {
      return res.status(400).json({ error: 'automated_scan_reports must be a boolean' });
    }
    await pool.query(
      `INSERT INTO user_email_preferences (user_id, automated_scan_reports, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id)
       DO UPDATE SET automated_scan_reports = $2, updated_at = CURRENT_TIMESTAMP`,
      [req.user.id, automated_scan_reports]
    );
    res.json({
      preferences: { automated_scan_reports },
      message: 'Preferences updated',
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Google OAuth routes
router.get('/google', (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(501).json({ error: 'Google OAuth not configured' });
  }
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(501).json({ error: 'Google OAuth not configured' });
  }
  passport.authenticate('google', { session: false })(req, res, next);
}, async (req, res) => {
  try {
    const frontendUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    if (!req.user) {
      return res.redirect(`${frontendUrl}/?waitlist=1`);
    }

    const user = req.user;
    const token = generateToken(user.id);
    
    // Redirect to frontend with token
    res.redirect(`${frontendUrl}/dashboard?token=${token}`);
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    const frontendUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/login?error=oauth_failed`);
  }
});

// Request password reset
router.post('/forgot-password', validateForgotPassword, async (req, res) => {
  try {
    const { email } = req.body;

    // Find user
    const userResult = await pool.query('SELECT id, email FROM users WHERE email = $1', [email]);
    
    // Always return success to prevent email enumeration
    if (userResult.rows.length === 0) {
      return res.json({ 
        message: 'If an account exists with that email, you will receive a password reset link.' 
      });
    }

    const user = userResult.rows[0];

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate any existing tokens
    await pool.query('UPDATE password_reset_tokens SET used = TRUE WHERE user_id = $1', [user.id]);

    // Store token
    await pool.query(
      'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    // Send email
    await emailService.sendPasswordResetEmail(email, resetToken);

    res.json({ 
      message: 'If an account exists with that email, you will receive a password reset link.' 
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
});

// Reset password with token
router.post('/reset-password', validateResetPassword, async (req, res) => {
  try {
    const { token, password } = req.body;

    // Hash the token to compare
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid token
    const tokenResult = await pool.query(
      `SELECT t.*, u.email 
       FROM password_reset_tokens t
       JOIN users u ON t.user_id = u.id
       WHERE t.token = $1 AND t.used = FALSE AND t.expires_at > NOW()`,
      [tokenHash]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const resetToken = tokenResult.rows[0];

    // Hash new password
    const passwordHash = await bcrypt.hash(password, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [passwordHash, resetToken.user_id]
    );

    // Mark token as used
    await pool.query('UPDATE password_reset_tokens SET used = TRUE WHERE id = $1', [resetToken.id]);

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Verify email
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    // Hash the token to compare
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid token
    const tokenResult = await pool.query(
      `SELECT t.*, u.email, u.email_verified
       FROM email_verification_tokens t
       JOIN users u ON t.user_id = u.id
       WHERE t.token = $1 AND t.expires_at > NOW()`,
      [tokenHash]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired verification token' });
    }

    const verificationToken = tokenResult.rows[0];

    if (verificationToken.email_verified) {
      return res.json({ message: 'Email already verified' });
    }

    // Mark email as verified
    await pool.query(
      'UPDATE users SET email_verified = TRUE, updated_at = NOW() WHERE id = $1',
      [verificationToken.user_id]
    );

    // Delete the token
    await pool.query('DELETE FROM email_verification_tokens WHERE id = $1', [verificationToken.id]);

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('Verify email error:', error);
    res.status(500).json({ error: 'Failed to verify email' });
  }
});

// Resend verification email
router.post('/resend-verification', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    // Get user info
    const userResult = await pool.query(
      'SELECT id, email, email_verified FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    if (user.email_verified) {
      return res.json({ message: 'Email already verified' });
    }

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Delete any existing tokens
    await pool.query('DELETE FROM email_verification_tokens WHERE user_id = $1', [user.id]);

    // Store token
    await pool.query(
      'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    // Send email
    await emailService.sendEmailVerification(user.email, verificationToken);

    res.json({ message: 'Verification email sent' });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ error: 'Failed to resend verification email' });
  }
});

// Save onboarding progress
router.post('/onboarding', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const { step, data } = req.body;
    const userId = req.user.id;

    if (!step || typeof step !== 'number' || step < 1 || step > 6) {
      return res.status(400).json({ error: 'Invalid step. Must be between 1 and 6' });
    }

    // Update user's onboarding step and data
    await pool.query(
      `UPDATE users 
       SET onboarding_step = $1, 
           onboarding_data = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [step, JSON.stringify(data || {}), userId]
    );

    // Record progress in onboarding_progress table
    await pool.query(
      `INSERT INTO onboarding_progress (user_id, step, step_name, data)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, step) 
       DO UPDATE SET 
         completed_at = CURRENT_TIMESTAMP,
         data = EXCLUDED.data`,
      [
        userId, 
        step, 
        [
          'welcome',
          'company_info', 
          'first_scan', 
          'results_tour', 
          'setup_alerts', 
          'plan_selection'
        ][step - 1],
        JSON.stringify(data || {})
      ]
    );

    // If step 6 is completed, mark onboarding as complete
    if (step === 6) {
      await pool.query(
        `UPDATE users 
         SET onboarding_completed_at = CURRENT_TIMESTAMP,
             onboarding_step = 6
         WHERE id = $1 AND onboarding_completed_at IS NULL`,
        [userId]
      );
    }

    res.json({ 
      success: true, 
      step,
      message: 'Onboarding progress saved' 
    });
  } catch (error) {
    console.error('Save onboarding progress error:', error);
    res.status(500).json({ error: 'Failed to save onboarding progress' });
  }
});

// Get onboarding progress
router.get('/onboarding', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT onboarding_step, onboarding_completed_at, onboarding_data
       FROM users 
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      step: user.onboarding_step || 1,
      completed: !!user.onboarding_completed_at,
      completed_at: user.onboarding_completed_at,
      data: user.onboarding_data || {}
    });
  } catch (error) {
    console.error('Get onboarding progress error:', error);
    res.status(500).json({ error: 'Failed to get onboarding progress' });
  }
});

module.exports = router;

