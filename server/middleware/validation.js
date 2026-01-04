const { z } = require('zod');

/**
 * Validation schemas for API endpoints
 */

// Common schemas
const uuidSchema = z.string().uuid('Invalid ID format');

const emailSchema = z.string()
  .email('Invalid email address')
  .max(255, 'Email too long');

// Simplified password validation - just require 8+ characters for better UX
// Security can be enhanced with rate limiting and breach checking instead
const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long');

const urlSchema = z.string()
  .url('Invalid URL')
  .max(2048, 'URL too long')
  .refine(url => {
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  }, 'URL must use http or https protocol');

// Auth schemas
const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().max(255, 'Name too long').optional(),
  company_location: z.string().max(100, 'Company location too long').optional(),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: passwordSchema,
});

// Scan schemas
const createScanSchema = z.object({
  url: z.string()
    .min(1, 'URL is required')
    .max(2048, 'URL too long')
    .refine(url => {
      // Allow URLs without protocol (we'll add https://)
      const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
      try {
        new URL(urlWithProtocol);
        return true;
      } catch {
        return false;
      }
    }, 'Invalid URL format'),
  company_location: z.string().max(100).optional(),
});

// Schedule schemas
const createScheduleSchema = z.object({
  website_id: uuidSchema,
  frequency: z.enum(['daily', 'weekly', 'monthly'], {
    errorMap: () => ({ message: 'Frequency must be daily, weekly, or monthly' }),
  }),
  day_of_week: z.number().int().min(0).max(6).optional(),
  day_of_month: z.number().int().min(1).max(28).optional(),
  time_of_day: z.string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid time format (use HH:MM or HH:MM:SS)')
    .optional(),
  timezone: z.string().max(50).optional(),
});

const updateScheduleSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
  day_of_week: z.number().int().min(0).max(6).optional(),
  day_of_month: z.number().int().min(1).max(28).optional(),
  time_of_day: z.string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, 'Invalid time format')
    .optional(),
  timezone: z.string().max(50).optional(),
});

// Subscription schemas
const createCheckoutSchema = z.object({
  plan: z.enum(['basic', 'pro', 'agency', 'enterprise'], {
    errorMap: () => ({ message: 'Invalid plan selected' }),
  }),
  interval: z.enum(['monthly', 'annual']).optional().default('annual'),
});

// Website schemas
const updateWebsiteSchema = z.object({
  company_location: z.string().max(100).optional(),
});

// Alert schemas
const markAlertReadSchema = z.object({
  alertId: uuidSchema,
});

// Report schemas
const emailReportSchema = z.object({
  email: emailSchema,
});

/**
 * Validation middleware factory
 * @param {z.ZodSchema} schema - Zod schema to validate against
 * @param {string} source - Where to get data from ('body', 'query', 'params')
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const data = req[source];
      const result = schema.safeParse(data);
      
      if (!result.success) {
        const errors = result.error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        return res.status(400).json({
          error: 'Validation failed',
          errors,
        });
      }
      
      // Replace with validated/transformed data
      req[source] = result.data;
      next();
    } catch (error) {
      console.error('Validation error:', error);
      return res.status(400).json({ error: 'Invalid request data' });
    }
  };
}

/**
 * Validate request params (especially UUIDs)
 */
function validateParams(paramName) {
  return (req, res, next) => {
    const value = req.params[paramName];
    const result = uuidSchema.safeParse(value);
    
    if (!result.success) {
      return res.status(400).json({
        error: `Invalid ${paramName}`,
        errors: [{ field: paramName, message: 'Invalid ID format' }],
      });
    }
    
    next();
  };
}

module.exports = {
  // Schemas for reference
  schemas: {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    createScanSchema,
    createScheduleSchema,
    updateScheduleSchema,
    createCheckoutSchema,
    updateWebsiteSchema,
    emailReportSchema,
  },
  
  // Middleware
  validate,
  validateParams,
  
  // Pre-configured validators
  validateRegister: validate(registerSchema),
  validateLogin: validate(loginSchema),
  validateForgotPassword: validate(forgotPasswordSchema),
  validateResetPassword: validate(resetPasswordSchema),
  validateCreateScan: validate(createScanSchema),
  validateCreateSchedule: validate(createScheduleSchema),
  validateUpdateSchedule: validate(updateScheduleSchema),
  validateCreateCheckout: validate(createCheckoutSchema),
  validateUpdateWebsite: validate(updateWebsiteSchema),
  validateEmailReport: validate(emailReportSchema),
  validateUuidParam: validateParams,
};

