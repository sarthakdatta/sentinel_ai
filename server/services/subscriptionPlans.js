/**
 * Subscription Plans Configuration
 * Defines plan features, limits, and pricing according to sub-and-antichurn.md
 */

const PLANS = {
  free: {
    name: 'Free',
    price: {
      monthly: 0,
      annual: 0,
    },
    features: {
      maxPagesPerScan: 50,
      scansPerMonth: 1, // Free scan per site
      riskTypes: ['ada'], // ADA only
      privacyScan: false,
      alerts: false,
      exports: false,
      scanTypes: ['critical'], // Critical pages only
      maxWebsites: 1,
    },
    description: 'Entry-level risk visibility',
  },
  basic: {
    name: 'Basic',
    price: {
      monthly: 29.99,
      annual: 299.90, // ~2 months free (29.99 * 10 months)
    },
    features: {
      maxPagesPerScan: 50,
      scansPerMonth: 2,
      riskTypes: ['ada'],
      privacyScan: false,
      alerts: false,
      exports: false,
      scanTypes: ['critical'], // Critical pages only
      maxWebsites: 1,
    },
    description: 'Small sites, early SaaS, e-commerce starters',
  },
  pro: {
    name: 'Pro',
    price: {
      monthly: 79.99,
      annual: 799.90, // ~2 months free (79.99 * 10 months)
    },
    features: {
      maxPagesPerScan: 200,
      scansPerMonth: 4, // Weekly
      riskTypes: ['ada', 'privacy'],
      privacyScan: true,
      alerts: true,
      exports: true,
      scanTypes: ['critical', 'high-priority'], // Critical + high-target pages
      maxWebsites: 1,
      jurisdictionMapping: true,
      riskScoreTrends: true,
    },
    description: 'Revenue-generating SaaS and businesses',
  },
  agency: {
    name: 'Agency',
    price: {
      monthly: 199.00,
      annual: 1990.00, // ~2 months free (199 * 10 months)
    },
    features: {
      maxPagesPerScan: 500,
      scansPerMonth: 10,
      riskTypes: ['ada', 'privacy'],
      privacyScan: true,
      alerts: true,
      exports: true,
      scanTypes: ['critical', 'high-priority'],
      maxWebsites: 10,
      jurisdictionMapping: true,
      riskScoreTrends: true,
      clientReports: true,
      teamAccess: true,
    },
    description: 'Agencies, consultants, dev shops',
  },
  enterprise: {
    name: 'Enterprise',
    price: {
      monthly: null, // Custom pricing
      annual: null,
    },
    features: {
      maxPagesPerScan: -1, // Unlimited
      scansPerMonth: -1, // Unlimited (scheduled monitoring)
      riskTypes: ['ada', 'privacy'],
      privacyScan: true,
      alerts: true,
      exports: true,
      scanTypes: ['all'],
      maxWebsites: -1, // Unlimited
      jurisdictionMapping: true,
      riskScoreTrends: true,
      clientReports: true,
      teamAccess: true,
      apiAccess: true,
      auditLogs: true,
      sla: true,
      integrations: true,
    },
    description: 'Funded startups, regulated companies',
  },
};

/**
 * Get plan configuration
 */
function getPlan(planName) {
  return PLANS[planName] || PLANS.free;
}

/**
 * Check if plan has feature
 */
function hasFeature(planName, feature) {
  const plan = getPlan(planName);
  return plan.features[feature] === true || plan.features[feature] > 0;
}

/**
 * Get plan limit
 */
function getLimit(planName, limit) {
  const plan = getPlan(planName);
  return plan.features[limit] || 0;
}

/**
 * Calculate annual price (with 2 months free)
 */
function getAnnualPrice(monthlyPrice) {
  return monthlyPrice * 10; // 10 months = 2 months free
}

/**
 * Get scan cadence in days (for scheduled scans)
 */
function getScanCadence(planName) {
  const plan = getPlan(planName);
  const scansPerMonth = plan.features.scansPerMonth;
  
  if (scansPerMonth <= 0) return null; // Enterprise or unlimited
  
  // Convert scans per month to days between scans
  return Math.floor(30 / scansPerMonth);
}

/**
 * Check if plan supports privacy scanning
 */
function supportsPrivacyScan(planName) {
  return hasFeature(planName, 'privacyScan');
}

/**
 * Check if plan supports alerts
 */
function supportsAlerts(planName) {
  return hasFeature(planName, 'alerts');
}

/**
 * Get Stripe price ID for plan (from environment variables)
 */
function getStripePriceId(planName, interval = 'monthly') {
  const envVar = `STRIPE_${planName.toUpperCase()}_${interval.toUpperCase()}_PRICE_ID`;
  return process.env[envVar];
}

module.exports = {
  PLANS,
  getPlan,
  hasFeature,
  getLimit,
  getAnnualPrice,
  getScanCadence,
  supportsPrivacyScan,
  supportsAlerts,
  getStripePriceId,
};






