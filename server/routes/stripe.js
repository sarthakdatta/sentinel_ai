const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const pool = require('../db/connection');
const { authenticateToken } = require('../middleware/auth');
const { getPlan, getStripePriceId } = require('../services/subscriptionPlans');
const { processAutomatedScans } = require('../services/autoScheduler');
const router = express.Router();

const BETA_ACCESS_CODE = 'BETA26';

/**
 * Get or create Stripe customer for user
 */
async function getOrCreateCustomer(userId, email, name) {
  const userResult = await pool.query(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1',
    [userId]
  );

  if (userResult.rows.length > 0 && userResult.rows[0].stripe_customer_id) {
    return userResult.rows[0].stripe_customer_id;
  }

  // Create new customer
  const customer = await stripe.customers.create({
    email,
    name: name || email,
    metadata: { userId },
  });

  // Store customer ID (even if no subscription yet)
  await pool.query(
    `INSERT INTO subscriptions (user_id, stripe_customer_id, plan, status)
     VALUES ($1, $2, 'free', 'active')
     ON CONFLICT (user_id) 
     DO UPDATE SET stripe_customer_id = EXCLUDED.stripe_customer_id`,
    [userId, customer.id]
  );

  return customer.id;
}

/**
 * Create checkout session (defaults to annual billing)
 */
router.post('/create-checkout-session', authenticateToken, async (req, res) => {
  try {
    const { plan, interval = 'annual' } = req.body;

    // Validate plan
    const validPlans = ['basic', 'pro', 'agency'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan. Must be basic, pro, or agency' });
    }

    // Validate interval
    if (!['monthly', 'annual'].includes(interval)) {
      return res.status(400).json({ error: 'Invalid interval. Must be monthly or annual' });
    }

    const priceId = getStripePriceId(plan, interval);
    if (!priceId) {
      return res.status(400).json({ error: `Plan ${plan} (${interval}) not configured. Please set STRIPE_${plan.toUpperCase()}_${interval.toUpperCase()}_PRICE_ID` });
    }

    // Get user info
    const userResult = await pool.query('SELECT email, name FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { email, name } = userResult.rows[0];
    let customerId = await getOrCreateCustomer(req.user.id, email, name);

    const createSession = () =>
      stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?success=true`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?canceled=true`,
        metadata: { userId: req.user.id, plan, interval },
        subscription_data: {
          metadata: { userId: req.user.id, plan, interval },
        },
      });

    let session;
    try {
      session = await createSession();
    } catch (sessionError) {
      // Customer was created in the other Stripe mode (test vs live). Clear and retry once.
      const msg = sessionError.message || '';
      const isWrongModeCustomer =
        sessionError.code === 'resource_missing' ||
        (msg.includes('No such customer') && msg.includes('similar object exists'));

      if (!isWrongModeCustomer) throw sessionError;

      await pool.query(
        'UPDATE subscriptions SET stripe_customer_id = NULL WHERE user_id = $1',
        [req.user.id]
      );
      customerId = await getOrCreateCustomer(req.user.id, email, name);
      session = await createSession();
    }

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    const message = error.message || 'Failed to create checkout session';
    const code = error.code || error.type;
    res.status(500).json({
      error: message,
      ...(code && { code }),
    });
  }
});

/**
 * Stripe webhook handler
 * Note: express.raw() middleware is applied at app level in server/index.js
 */
router.post('/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.metadata.userId;
        const plan = session.metadata.plan || 'free';
        const interval = session.metadata.interval || 'monthly';

        if (!userId) {
          console.error('No userId in checkout session metadata');
          break;
        }

        // Get subscription details
        const subscription = await stripe.subscriptions.retrieve(session.subscription);

        // Update or create subscription
        await client.query(
          `INSERT INTO subscriptions (user_id, stripe_customer_id, stripe_subscription_id, plan, status, billing_interval, current_period_end)
           VALUES ($1, $2, $3, $4, 'active', $5, to_timestamp($6))
           ON CONFLICT (user_id) 
           DO UPDATE SET 
             stripe_customer_id = EXCLUDED.stripe_customer_id,
             stripe_subscription_id = EXCLUDED.stripe_subscription_id,
             plan = EXCLUDED.plan,
             status = 'active',
             billing_interval = EXCLUDED.billing_interval,
             current_period_end = EXCLUDED.current_period_end,
             cancel_at_period_end = FALSE,
             canceled_at = NULL,
             updated_at = CURRENT_TIMESTAMP`,
          [userId, session.customer, subscription.id, plan, interval, subscription.current_period_end]
        );

        // Trigger automated scan check for this new subscriber
        // This ensures their first automated scan starts promptly
        console.log(`🤖 New subscription: triggering auto-scan check for user ${userId} (plan: ${plan})`);
        processAutomatedScans().catch(err => {
          console.error('Auto-scan trigger after subscription failed:', err.message);
        });

        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        const metadata = subscription.metadata;

        if (!subscription.metadata.userId) {
          // Try to find by subscription ID
          const subResult = await client.query(
            'SELECT user_id FROM subscriptions WHERE stripe_subscription_id = $1',
            [subscription.id]
          );
          if (subResult.rows.length === 0) break;
          metadata.userId = subResult.rows[0].user_id;
        }

        const status = subscription.status === 'active' ? 'active' : 
                      subscription.status === 'canceled' ? 'canceled' : 'past_due';

        await client.query(
          `UPDATE subscriptions 
           SET status = $1, 
               current_period_end = to_timestamp($2),
               cancel_at_period_end = $3,
               canceled_at = CASE WHEN $3 = TRUE AND canceled_at IS NULL THEN CURRENT_TIMESTAMP ELSE canceled_at END,
               updated_at = CURRENT_TIMESTAMP
           WHERE stripe_subscription_id = $4`,
          [
            status,
            subscription.current_period_end,
            subscription.cancel_at_period_end || false,
            subscription.id,
          ]
        );

        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;

        await client.query(
          `UPDATE subscriptions 
           SET status = 'canceled',
               cancel_at_period_end = FALSE,
               canceled_at = CURRENT_TIMESTAMP,
               updated_at = CURRENT_TIMESTAMP
           WHERE stripe_subscription_id = $1`,
          [subscription.id]
        );

        // Optionally: Downgrade to free instead of canceling
        // await client.query(
        //   `UPDATE subscriptions SET plan = 'free', status = 'active' WHERE stripe_subscription_id = $1`,
        //   [subscription.id]
        // );

        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription;

        if (subscriptionId) {
          await client.query(
            `UPDATE subscriptions 
             SET status = 'active',
                 updated_at = CURRENT_TIMESTAMP
             WHERE stripe_subscription_id = $1`,
            [subscriptionId]
          );
        }

        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription;

        if (subscriptionId) {
          await client.query(
            `UPDATE subscriptions 
             SET status = 'past_due',
                 updated_at = CURRENT_TIMESTAMP
             WHERE stripe_subscription_id = $1`,
            [subscriptionId]
          );
        }

        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    await client.query('COMMIT');
    res.json({ received: true });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  } finally {
    client.release();
  }
});

/**
 * Get subscription status
 */
router.get('/subscription', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT plan, status, billing_interval, current_period_end, canceled_at, cancel_at_period_end
       FROM subscriptions 
       WHERE user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({
        subscription: {
          plan: 'free',
          status: 'active',
          billing_interval: 'monthly',
        },
      });
    }

    res.json({ subscription: result.rows[0] });
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ error: 'Failed to get subscription' });
  }
});

/**
 * Redeem beta access code (grants free Pro). Remove this when beta ends.
 */
router.post('/redeem-beta-code', authenticateToken, async (req, res) => {
  try {
    const { code } = req.body;
    if (!code || String(code).trim().toUpperCase() !== BETA_ACCESS_CODE) {
      return res.status(400).json({ error: 'Invalid code' });
    }

    await pool.query(
      `INSERT INTO subscriptions (user_id, plan, status, billing_interval)
       VALUES ($1, 'pro', 'active', 'annual')
       ON CONFLICT (user_id) DO UPDATE SET
         plan = 'pro',
         status = 'active',
         billing_interval = 'annual',
         stripe_subscription_id = NULL,
         current_period_end = NULL,
         canceled_at = NULL,
         cancel_at_period_end = FALSE`,
      [req.user.id]
    );

    // Trigger auto-scan check for the new Pro subscriber
    processAutomatedScans().catch(err => {
      console.error('Auto-scan trigger after beta redemption failed:', err.message);
    });

    res.json({ success: true, plan: 'pro' });
  } catch (error) {
    console.error('Redeem beta code error:', error);
    res.status(500).json({ error: 'Failed to redeem code' });
  }
});

/**
 * Create customer portal session (for cancellation/management)
 */
router.post('/create-portal-session', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0 || !result.rows[0].stripe_customer_id) {
      return res.status(404).json({ error: 'No subscription found' });
    }

    const customerId = result.rows[0].stripe_customer_id;

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/settings`,
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error('Portal session error:', error);
    res.status(500).json({ error: 'Failed to create portal session' });
  }
});

/**
 * Cancel subscription (with anti-churn: shows risk before canceling)
 */
router.post('/cancel-subscription', authenticateToken, async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Get subscription
    const subResult = await client.query(
      `SELECT stripe_subscription_id, plan, status 
       FROM subscriptions 
       WHERE user_id = $1 AND status = 'active'`,
      [req.user.id]
    );

    if (subResult.rows.length === 0) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    const { stripe_subscription_id } = subResult.rows[0];

    // Get user's current risk score for anti-churn display
    const riskResult = await client.query(
      `SELECT s.risk_score, s.risk_level, s.completed_at, w.domain
       FROM scans s
       JOIN websites w ON s.website_id = w.id
       WHERE s.user_id = $1 AND s.status = 'completed'
       ORDER BY s.completed_at DESC
       LIMIT 1`,
      [req.user.id]
    );

    // Cancel at period end (anti-churn: keep access until period ends)
    await stripe.subscriptions.update(stripe_subscription_id, {
      cancel_at_period_end: true,
    });

    await client.query(
      `UPDATE subscriptions 
       SET cancel_at_period_end = TRUE,
           canceled_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE stripe_subscription_id = $1`,
      [stripe_subscription_id]
    );

    await client.query('COMMIT');

    res.json({ 
      message: 'Subscription will be canceled at the end of the current period',
      canceled_at_period_end: true,
      current_risk: riskResult.rows.length > 0 ? {
        score: riskResult.rows[0].risk_score,
        level: riskResult.rows[0].risk_level,
        domain: riskResult.rows[0].domain,
      } : null,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  } finally {
    client.release();
  }
});

/**
 * Resume subscription (undo cancellation)
 */
router.post('/resume-subscription', authenticateToken, async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const subResult = await client.query(
      `SELECT stripe_subscription_id 
       FROM subscriptions 
       WHERE user_id = $1 AND cancel_at_period_end = TRUE`,
      [req.user.id]
    );

    if (subResult.rows.length === 0) {
      return res.status(404).json({ error: 'No canceled subscription found' });
    }

    const { stripe_subscription_id } = subResult.rows[0];

    // Resume subscription
    await stripe.subscriptions.update(stripe_subscription_id, {
      cancel_at_period_end: false,
    });

    await client.query(
      `UPDATE subscriptions 
       SET cancel_at_period_end = FALSE,
           canceled_at = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE stripe_subscription_id = $1`,
      [stripe_subscription_id]
    );

    await client.query('COMMIT');

    res.json({ message: 'Subscription resumed successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Resume subscription error:', error);
    res.status(500).json({ error: 'Failed to resume subscription' });
  } finally {
    client.release();
  }
});

/**
 * Get available plans
 */
router.get('/plans', async (req, res) => {
  try {
    const { PLANS } = require('../services/subscriptionPlans');
    
    // Return public plan information (without sensitive data)
    const plans = Object.keys(PLANS).map(planKey => {
      const plan = PLANS[planKey];
      return {
        id: planKey,
        name: plan.name,
        price: plan.price,
        description: plan.description,
        features: plan.features,
      };
    });

    res.json({ plans });
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Failed to get plans' });
  }
});

module.exports = router;
