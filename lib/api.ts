// Determine API URL:
// 1. If NEXT_PUBLIC_API_URL is explicitly set, use it
// 2. In development (localhost), use http://localhost:3001
// 3. In production, use empty string to leverage Vercel's rewrites
const getApiUrl = () => {
  // If explicitly set, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  
  // In browser, check if we're on localhost
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:3001';
    }
    // Production: use empty string to leverage Vercel rewrites
    return '';
  }
  
  // Server-side: default to localhost for development
  return 'http://localhost:3001';
};

const API_URL = getApiUrl();

export interface User {
  id: string;
  email: string;
  name?: string;
  company_location?: string;
  plan?: string;
  /** If true, user receives automated scans and email reports per plan. Default true. */
  automated_scan_reports?: boolean;
}

export interface EmailPreferences {
  automated_scan_reports: boolean;
}

export interface Subscription {
  plan: string;
  status: string;
  billing_interval?: string;
  current_period_end?: string;
  canceled_at?: string;
  cancel_at_period_end?: boolean;
}

export interface Plan {
  id: string;
  name: string;
  price: {
    monthly: number | null;
    annual: number | null;
  };
  description: string;
  features: {
    maxPagesPerScan: number;
    scansPerMonth: number;
    riskTypes: string[];
    privacyScan: boolean;
    alerts: boolean;
    exports: boolean;
    maxWebsites: number;
    [key: string]: any;
  };
}

export interface Alert {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  description: string;
  read: boolean;
  created_at: string;
  domain?: string;
  url?: string;
}

export interface Scan {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  risk_score?: number;
  risk_level?: 'low' | 'moderate' | 'high';
  url: string;
  domain: string;
  created_at: string;
  completed_at?: string;
}

export interface Finding {
  id: string;
  severity: 'low' | 'medium' | 'high';
  finding_type: 'privacy' | 'accessibility';
  description: string;
  evidence: any;
  remediation: string;
  law_code: string;
  law_name: string;
  rule_code: string;
  requirement_description: string;
  page_url?: string;
}

export interface Report {
  executive_summary: {
    risk_score: number;
    risk_level: string;
    total_findings: number;
    applicable_laws: number;
    scan_date: string;
  };
  applicable_laws: any[];
  privacy_risk_indicators: {
    total: number;
    findings: Finding[];
  };
  accessibility_risk_indicators: {
    total: number;
    findings: Finding[];
  };
  detailed_findings: Record<string, Finding[]>;
  remediation_checklist: any[];
  risk_summary: any;
  disclaimer: string;
}

export interface Schedule {
  id: string;
  website_id: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  time_of_day: string;
  timezone: string;
  enabled: boolean;
  last_run_at?: string;
  next_run_at?: string;
  url?: string;
  domain?: string;
}

export interface Website {
  id: string;
  url: string;
  domain: string;
  company_location?: string;
  free_scan_used: boolean;
  created_at: string;
}

export interface RiskHistory {
  risk_score: number;
  risk_level: string;
  created_at: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Construct URL properly, handling trailing slashes and preventing double /api
    let url: string;
    if (API_URL) {
      // If API_URL is set, use it directly
      // Remove trailing slash from API_URL and leading slash from endpoint if needed
      const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
      const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      
      // Prevent double /api if API_URL already includes /api
      if (baseUrl.endsWith('/api') && path.startsWith('/api')) {
        url = `${baseUrl}${path.slice(4)}`; // Remove /api from path
      } else {
        url = `${baseUrl}${path}`;
      }
    } else {
      // Using Vercel rewrites - endpoint should start with /api
      url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        headers,
      });
    } catch (error: any) {
      // Network error (backend unreachable, CORS, etc.)
      console.error('Network error:', error);
      console.error('Failed URL:', url);
      throw new Error(
        error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')
          ? 'Unable to connect to the server. Please check your connection and try again.'
          : `Network error: ${error.message || 'Unknown error'}`
      );
    }

    if (response.status === 401) {
      this.clearToken();
      // Don't redirect when the login request itself returned 401 (wrong credentials).
      // Let the login page show the error instead of reloading and losing the message.
      const isLoginRequest = endpoint.includes('/api/auth/login');
      if (typeof window !== 'undefined' && !isLoginRequest) {
        window.location.href = '/login';
      }
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
      } catch {
        // If response is not JSON, create a generic error
        errorData = { 
          error: `Request failed with status ${response.status}`,
          message: response.statusText || 'Request failed'
        };
      }
      
      // Log the failed request for debugging
      console.error('API request failed:', {
        url,
        status: response.status,
        statusText: response.statusText,
        error: errorData,
        path: errorData.path,
        method: errorData.method
      });
      
      // Handle specific status codes
      if (response.status === 429) {
        throw new Error('Too many requests. Please wait a moment and try again.');
      }
      
      if (response.status === 404) {
        const errorMsg = errorData.path 
          ? `Route not found: ${errorData.method} ${errorData.path}. Check that NEXT_PUBLIC_API_URL is set correctly (should be https://sentinel-api.fly.dev without /api suffix).`
          : 'Route not found. The API endpoint does not exist.';
        throw new Error(errorMsg);
      }
      
      // Create error with validation details attached
      const error = new Error(errorData.error || errorData.message || 'Request failed') as Error & { errors?: Array<{field: string, message: string}> };
      if (errorData.errors) {
        error.errors = errorData.errors;
      }
      throw error;
    }

    return response.json();
  }

  // Auth
  async register(email: string, password: string, name?: string, company_location?: string) {
    const data = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, company_location }),
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  async login(email: string, password: string) {
    const data = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  async joinWaitlist(payload: { email: string; website_url?: string; company_name?: string; name?: string }) {
    return this.request('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getCurrentUser(): Promise<User> {
    const data = await this.request('/api/auth/me');
    return data.user;
  }

  async getPreferences(): Promise<{ preferences: EmailPreferences }> {
    return this.request('/api/auth/preferences');
  }

  async updatePreferences(prefs: Partial<EmailPreferences>): Promise<{ preferences: EmailPreferences; message: string }> {
    return this.request('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    });
  }

  // Scans
  async createScan(url: string, company_location?: string): Promise<{ scan: Scan }> {
    return this.request('/api/scans', {
      method: 'POST',
      body: JSON.stringify({ url, company_location }),
    });
  }

  async getScan(id: string): Promise<{ scan: Scan & { findings: Finding[]; applicable_laws: any[] } }> {
    return this.request(`/api/scans/${id}`);
  }

  async listScans(): Promise<{ scans: Scan[] }> {
    return this.request('/api/scans');
  }

  // Reports
  async getReport(scanId: string): Promise<{ report: Report }> {
    return this.request(`/api/reports/${scanId}`);
  }

  // Subscriptions
  async getSubscription(): Promise<{ subscription: Subscription }> {
    return this.request('/api/stripe/subscription');
  }

  async getPlans(): Promise<{ plans: Plan[] }> {
    return this.request('/api/stripe/plans');
  }

  async createCheckoutSession(plan: string, interval: 'monthly' | 'annual' = 'annual'): Promise<{
    sessionId: string;
    url: string;
  }> {
    return this.request('/api/stripe/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({ plan, interval }),
    });
  }

  async redeemBetaCode(code: string): Promise<{ success: boolean; plan: string }> {
    return this.request('/api/stripe/redeem-beta-code', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  async createPortalSession(): Promise<{ url: string }> {
    return this.request('/api/stripe/create-portal-session', {
      method: 'POST',
    });
  }

  async cancelSubscription(): Promise<{
    message: string;
    canceled_at_period_end: boolean;
    current_risk?: {
      score: number;
      level: string;
      domain: string;
    };
  }> {
    return this.request('/api/stripe/cancel-subscription', {
      method: 'POST',
    });
  }

  async resumeSubscription(): Promise<{ message: string }> {
    return this.request('/api/stripe/resume-subscription', {
      method: 'POST',
    });
  }

  // Alerts
  async getUnreadAlerts(): Promise<{ alerts: Alert[] }> {
    return this.request('/api/alerts');
  }

  async markAlertRead(alertId: string): Promise<void> {
    return this.request(`/api/alerts/${alertId}/read`, {
      method: 'POST',
    });
  }

  async markAllAlertsRead(): Promise<void> {
    return this.request('/api/alerts/read-all', {
      method: 'POST',
    });
  }

  // PDF and Email
  getReportPdfUrl(scanId: string): string {
    return `${API_URL}/api/reports/${scanId}/pdf`;
  }

  async emailReport(scanId: string, email: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/api/reports/${scanId}/email`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // Schedules
  async getSchedules(): Promise<{ schedules: Schedule[] }> {
    return this.request('/api/schedules');
  }

  async getWebsiteSchedule(websiteId: string): Promise<{ schedule: Schedule | null }> {
    return this.request(`/api/schedules/website/${websiteId}`);
  }

  async createSchedule(
    websiteId: string,
    frequency: 'daily' | 'weekly' | 'monthly',
    options?: {
      day_of_week?: number;
      day_of_month?: number;
      time_of_day?: string;
      timezone?: string;
    }
  ): Promise<{ schedule: Schedule }> {
    return this.request('/api/schedules', {
      method: 'POST',
      body: JSON.stringify({
        website_id: websiteId,
        frequency,
        ...options,
      }),
    });
  }

  async updateSchedule(
    scheduleId: string,
    updates: {
      frequency?: 'daily' | 'weekly' | 'monthly';
      day_of_week?: number;
      day_of_month?: number;
      time_of_day?: string;
      timezone?: string;
    }
  ): Promise<{ schedule: Schedule }> {
    return this.request(`/api/schedules/${scheduleId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async enableSchedule(scheduleId: string): Promise<{ schedule: Schedule }> {
    return this.request(`/api/schedules/${scheduleId}/enable`, {
      method: 'POST',
    });
  }

  async disableSchedule(scheduleId: string): Promise<{ schedule: Schedule }> {
    return this.request(`/api/schedules/${scheduleId}/disable`, {
      method: 'POST',
    });
  }

  async deleteSchedule(scheduleId: string): Promise<{ message: string }> {
    return this.request(`/api/schedules/${scheduleId}`, {
      method: 'DELETE',
    });
  }

  // Websites
  async getWebsites(): Promise<{ websites: Website[] }> {
    return this.request('/api/websites');
  }

  async getWebsite(websiteId: string): Promise<{ website: Website; scans: Scan[]; schedule: Schedule | null; risk_history: RiskHistory[] }> {
    return this.request(`/api/websites/${websiteId}`);
  }

  // Retry scan
  async retryScan(scanId: string): Promise<{ message: string; scan: { id: string; status: string } }> {
    return this.request(`/api/scans/${scanId}/retry`, {
      method: 'POST',
    });
  }
}

export const api = new ApiClient();

