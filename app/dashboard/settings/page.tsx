'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

// Icons
const ShieldIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

export default function SettingsPage() {
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [automatedScanReports, setAutomatedScanReports] = useState<boolean>(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    loadSubscription();
    loadPreferences();
  }, []);

  const loadSubscription = async () => {
    try {
      const data = await api.getSubscription();
      setSubscription(data.subscription);
    } catch (error) {
      console.error('Failed to load subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPreferences = async () => {
    try {
      const data = await api.getPreferences();
      setAutomatedScanReports(data.preferences.automated_scan_reports);
    } catch {
      // Default to true if endpoint missing or error
    }
  };

  const handleToggleAutomatedReports = async (enabled: boolean) => {
    setSavingPrefs(true);
    setAutomatedScanReports(enabled);
    try {
      await api.updatePreferences({ automated_scan_reports: enabled });
    } catch (error: any) {
      setAutomatedScanReports(!enabled);
      alert(error.message || 'Failed to update preference');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.')) {
      return;
    }

    setCanceling(true);
    try {
      const result = await api.cancelSubscription();
      alert(result.message);
      await loadSubscription();
    } catch (error: any) {
      alert(error.message || 'Failed to cancel subscription');
    } finally {
      setCanceling(false);
    }
  };

  const handleResume = async () => {
    setResuming(true);
    try {
      await api.resumeSubscription();
      alert('Subscription resumed successfully!');
      await loadSubscription();
    } catch (error: any) {
      alert(error.message || 'Failed to resume subscription');
    } finally {
      setResuming(false);
    }
  };

  const handleOpenPortal = async () => {
    setOpeningPortal(true);
    try {
      const result = await api.createPortalSession();
      window.location.href = result.url;
    } catch (error: any) {
      alert(error.message || 'Failed to open customer portal');
      setOpeningPortal(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getPlanName = (plan: string) => {
    const names: Record<string, string> = {
      free: 'Free',
      basic: 'Basic',
      pro: 'Pro',
      agency: 'Agency',
      enterprise: 'Enterprise',
    };
    return names[plan] || plan;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading settings...</span>
        </div>
      </div>
    );
  }

  const plan = subscription?.plan || 'free';
  const isActive = subscription?.status === 'active';
  const isCanceled = subscription?.cancel_at_period_end || subscription?.status === 'canceled';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="container-wide">
          <div className="flex items-center justify-between h-16">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-xl text-slate-900">Sentinel</span>
            </Link>
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="nav-link">Dashboard</Link>
              <Link href="/plans" className="nav-link">Plans</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-default py-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-display text-2xl md:text-3xl text-slate-900 mb-8">Settings</h1>

          {/* Current Plan Card */}
          <div className="card p-8 mb-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="font-display text-xl text-slate-900 mb-1">Subscription</h2>
                <p className="text-slate-600 text-sm">Manage your plan and billing</p>
              </div>
              <span className={`badge ${
                plan === 'free' ? 'badge-neutral' :
                isCanceled ? 'badge-warning' :
                isActive ? 'badge-success' : 'badge-neutral'
              }`}>
                {isCanceled ? 'Canceling' : isActive ? 'Active' : subscription?.status || 'Inactive'}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 mb-8">
              <div className="p-4 rounded-xl bg-slate-50">
                <div className="text-sm text-slate-500 mb-1">Current Plan</div>
                <div className="font-display text-2xl text-slate-900">{getPlanName(plan)}</div>
              </div>
              
              {subscription?.billing_interval && (
                <div className="p-4 rounded-xl bg-slate-50">
                  <div className="text-sm text-slate-500 mb-1">Billing Cycle</div>
                  <div className="font-medium text-slate-900 capitalize">{subscription.billing_interval}</div>
                </div>
              )}
              
              {subscription?.current_period_end && (
                <div className="p-4 rounded-xl bg-slate-50">
                  <div className="text-sm text-slate-500 mb-1">
                    {isCanceled ? 'Access Until' : 'Next Billing'}
                  </div>
                  <div className="font-medium text-slate-900">
                    {formatDate(subscription.current_period_end)}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              {plan === 'free' ? (
                <Link href="/plans" className="btn-primary">
                  Upgrade Plan
                </Link>
              ) : isCanceled ? (
                <button
                  onClick={handleResume}
                  disabled={resuming}
                  className="btn-primary"
                >
                  {resuming ? (
                    <>
                      <LoadingSpinner />
                      Resuming...
                    </>
                  ) : (
                    'Resume Subscription'
                  )}
                </button>
              ) : (
                <>
                  <button
                    onClick={handleOpenPortal}
                    disabled={openingPortal}
                    className="btn-secondary"
                  >
                    {openingPortal ? (
                      <>
                        <LoadingSpinner />
                        Opening...
                      </>
                    ) : (
                      'Manage Billing'
                    )}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={canceling}
                    className="btn-ghost text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    {canceling ? (
                      <>
                        <LoadingSpinner />
                        Canceling...
                      </>
                    ) : (
                      'Cancel Subscription'
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Email & automated scans */}
          <div className="card p-8 mb-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="font-display text-xl text-slate-900 mb-1">Automated scans & email reports</h2>
                <p className="text-slate-600 text-sm">Control whether we run automated scans and send report emails to you</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={automatedScanReports}
                disabled={savingPrefs}
                onClick={() => handleToggleAutomatedReports(!automatedScanReports)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-sage-500 focus:ring-offset-2 disabled:opacity-50 ${
                  automatedScanReports ? 'bg-sage-500' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    automatedScanReports ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-slate-600 text-sm">
              When enabled, we run scans on a schedule based on your plan and email you a report with a link to the full dashboard. When disabled, you won’t receive automated scans or scan report emails (manual scans and other emails are unchanged). You can change this anytime.
            </p>
            <p className="text-slate-500 text-xs mt-2">
              {automatedScanReports ? 'Automated scans and email reports are on.' : 'Automated scans and email reports are off.'}
            </p>
          </div>

          {/* Cancellation Warning */}
          {isCanceled && (
            <div className="card bg-amber-50 border-amber-200 p-6 mb-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-amber-900 mb-1">Subscription Ending</h3>
                  <p className="text-amber-700 text-sm mb-4">
                    Your subscription will end on {formatDate(subscription?.current_period_end)}.
                    You'll lose access to premium features and alerts after that date.
                  </p>
                  <button
                    onClick={handleResume}
                    disabled={resuming}
                    className="btn-sm bg-amber-600 text-white hover:bg-amber-700"
                  >
                    {resuming ? 'Resuming...' : 'Keep My Subscription'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Plan Features */}
          <div className="card p-8">
            <h2 className="font-display text-xl text-slate-900 mb-6">Your Plan Features</h2>
            
            {plan === 'free' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  1 free scan
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Basic risk score
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  ADA compliance check
                </div>
                
                <div className="pt-4 mt-4 border-t border-slate-200">
                  <p className="text-sm text-slate-600 mb-4">
                    Upgrade to unlock more features like privacy scanning, email alerts, PDF exports, and detailed remediation guidance.
                  </p>
                  <Link href="/plans" className="link">
                    View all plans →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {plan === 'agency' ? 'Unlimited' : '10'} scans per month
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Privacy + Accessibility scanning
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Email alerts
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  PDF reports
                </div>
                {plan === 'agency' && (
                  <>
                    <div className="flex items-center gap-3 text-slate-600">
                      <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Up to 25 websites
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      White-label reports
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
