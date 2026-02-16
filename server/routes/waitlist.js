const express = require('express');
const { z } = require('zod');
const pool = require('../db/connection');

const router = express.Router();

const waitlistSchema = z.object({
  email: z.string().email('Invalid email').max(255),
  website_url: z.string().max(2048).optional().or(z.literal('')),
  company_name: z.string().max(255).optional().or(z.literal('')),
  name: z.string().max(255).optional().or(z.literal('')),
});

router.post('/', async (req, res) => {
  try {
    const parsed = waitlistSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        errors: parsed.error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        })),
      });
    }

    const { email, website_url, company_name, name } = parsed.data;

    await pool.query(
      `INSERT INTO waitlist_signups (email, website_url, company_name, name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email)
       DO UPDATE SET
         website_url = COALESCE(EXCLUDED.website_url, waitlist_signups.website_url),
         company_name = COALESCE(EXCLUDED.company_name, waitlist_signups.company_name),
         name = COALESCE(EXCLUDED.name, waitlist_signups.name),
         updated_at = CURRENT_TIMESTAMP`,
      [
        email.toLowerCase().trim(),
        website_url?.trim() || null,
        company_name?.trim() || null,
        name?.trim() || null,
      ]
    );

    return res.status(201).json({ success: true, message: 'Added to waitlist' });
  } catch (error) {
    console.error('Waitlist signup error:', error);
    return res.status(500).json({ error: 'Failed to join waitlist' });
  }
});

module.exports = router;
