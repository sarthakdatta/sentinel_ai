'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Plan {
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

const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const CheckIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

function PlansContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNewSignup = searchParams.get('new_signup') === 'true';
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual'>('annual');
  const [processing, setProcessing] = useState<string | null>(null);
  const [betaModal, setBetaModal] = useState<{ open: boolean; planId: string | null }>({ open: false, planId: null });
  const [betaCode, setBetaCode] = useState('');
  const [betaError, setBetaError] = useState('');
  const [betaSubmitting, setBetaSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [plansData, subscriptionData] = await Promise.all([
        api.getPlans(),
        api.getSubscription().catch(() => ({ subscription: { plan: 'free' } })),
      ]);
      setPlans(plansData.plans.filter((p: Plan) => p.id !== 'free' && p.id !== 'enterprise'));
      setSubscription(subscriptionData.subscription);
    } catch (error) {
      console.error('Failed to load plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const openBetaModal = (planId: string) => {
    setBetaError('');
    setBetaCode('');
    setBetaModal({ open: true, planId });
  };

  const closeBetaModal = () => {
    setBetaModal({ open: false, planId: null });
    setBetaCode('');
    setBetaError('');
  };

  const handleRedeemBetaCode = async () => {
    if (!betaCode.trim()) {
      setBetaError('Please enter the code');
      return;
    }
    setBetaSubmitting(true);
    setBetaError('');
    try {
      await api.redeemBetaCode(betaCode.trim());
      router.push('/dashboard?success=true');
    } catch (error: any) {
      setBetaError(error.message || 'Invalid code');
    } finally {
      setBetaSubmitting(false);
    }
  };

  const handlePayWithCard = async () => {
    const planId = betaModal.planId;
    closeBetaModal();
    if (!planId || planId === 'enterprise') return;
    setProcessing(planId);
    try {
      const result = await api.createCheckoutSession(planId, billingInterval);
      window.location.href = result.url;
    } catch (error: any) {
      alert(error.message || 'Failed to create checkout session');
      setProcessing(null);
    }
  };

  const handleSubscribe = (planId: string) => {
    if (planId === 'enterprise') {
      alert('Please contact us for Enterprise pricing: sentinelservice00@gmail.com');
      return;
    }
    openBetaModal(planId);
  };

  const formatPrice = (price: number | null) => {
    if (price === null) return 'Custom';
    return price;
  };

  const getSavings = (monthly: number | null, annual: number | null) => {
    if (!monthly || !annual) return null;
    const monthlyTotal = monthly * 12;
    const savings = monthlyTotal - annual;
    return savings;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading plans...</span>
        </div>
      </div>
    );
  }

  const currentPlan = subscription?.plan || 'free';

  // Define all plan features for comparison
  const allFeatures = [
    { key: 'scans', label: 'Scans per month' },
    { key: 'pages', label: 'Pages per scan' },
    { key: 'websites', label: 'Websites' },
    { key: 'ada', label: 'ADA risk detection' },
    { key: 'privacy', label: 'Privacy risk detection' },
    { key: 'alerts', label: 'Email alerts' },
    { key: 'exports', label: 'PDF reports' },
    { key: 'support', label: 'Priority support' },
  ];

  const getPlanFeatureValue = (plan: Plan, featureKey: string) => {
    switch (featureKey) {
      case 'scans':
        return plan.features.scansPerMonth === -1 ? 'Unlimited' : plan.features.scansPerMonth;
      case 'pages':
        return plan.features.maxPagesPerScan === -1 ? 'Unlimited' : plan.features.maxPagesPerScan;
      case 'websites':
        return plan.features.maxWebsites === -1 ? 'Unlimited' : plan.features.maxWebsites;
      case 'ada':
        return true;
      case 'privacy':
        return plan.features.privacyScan;
      case 'alerts':
        return plan.features.alerts;
      case 'exports':
        return plan.features.exports;
      case 'support':
        return plan.id === 'agency' || plan.id === 'enterprise';
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 backdrop-blur-sm bg-white/95">
        <div className="container-wide">
          <div className="flex items-center justify-between h-16">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-xl text-slate-900">Sentinel</span>
            </Link>
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors">Dashboard</Link>
              <Link href="/dashboard/settings" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Settings</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-wide py-12 md:py-16">
        {/* Welcome Banner for New Signups */}
        {isNewSignup && (
          <div className="max-w-3xl mx-auto mb-10 animate-fade-in">
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl p-6 md:p-8 text-center shadow-lg">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-full mb-4">
                <span className="text-2xl">🛡️</span>
              </div>
              <h2 className="font-display text-2xl text-slate-900 mb-2">Welcome to Sentinel!</h2>
              <p className="text-slate-600 max-w-md mx-auto">
                Your account is ready. Choose a plan to protect your SaaS from lawsuit risks, or start with a free scan.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-700 text-sm font-medium mb-4">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Avoid $50k-$500k in lawsuit costs
          </div>
          <h1 className="font-display text-3xl md:text-4xl lg:text-5xl text-slate-900 mb-4">
            Choose your lawsuit protection plan
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
            One avoided lawsuit pays for years of protection. All plans include real-time lawsuit-risk scanning.
          </p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-4 p-1.5 bg-white rounded-full border border-slate-200 shadow-sm">
            <button
              onClick={() => setBillingInterval('monthly')}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                billingInterval === 'monthly'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingInterval('annual')}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                billingInterval === 'annual'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                billingInterval === 'annual'
                  ? 'bg-green-500 text-white'
                  : 'bg-green-100 text-green-700'
              }`}>
                Save 17%
              </span>
            </button>
          </div>

        </div>

        {/* Plan Cards */}
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-16">
          {plans.map((plan) => {
            const price = billingInterval === 'annual' ? plan.price.annual : plan.price.monthly;
            const monthlyPrice = billingInterval === 'annual' && plan.price.annual
              ? Math.floor(plan.price.annual / 12)
              : plan.price.monthly;
            const savings = getSavings(plan.price.monthly, plan.price.annual);
            const isCurrentPlan = currentPlan === plan.id;
            const isPro = plan.id === 'pro';

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl transition-all duration-300 ${
                  isPro
                    ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white ring-2 ring-indigo-400 scale-[1.05] shadow-2xl shadow-indigo-500/20'
                    : 'bg-white border border-slate-200 shadow-soft hover:shadow-elevated hover:-translate-y-1'
                }`}
              >
                {isPro && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="px-4 py-1.5 bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-900 text-sm font-bold rounded-full shadow-lg">
                      🔥 MOST POPULAR
                    </span>
                  </div>
                )}

                <div className="p-8">
                  <div className="mb-6">
                    <h3 className={`font-display text-xl mb-2 ${isPro ? 'text-white' : 'text-slate-900'}`}>
                      {plan.name}
                    </h3>
                    <p className={`text-sm ${isPro ? 'text-slate-400' : 'text-slate-600'}`}>
                      {plan.description}
                    </p>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-baseline gap-1">
                      <span className={`text-4xl font-display ${isPro ? 'text-white' : 'text-slate-900'}`}>
                        ${formatPrice(monthlyPrice)}
                      </span>
                      <span className={`text-sm ${isPro ? 'text-slate-400' : 'text-slate-500'}`}>
                        /month
                      </span>
                    </div>
                    {billingInterval === 'annual' && plan.price.annual && (
                      <p className={`text-sm mt-1 ${isPro ? 'text-indigo-200' : 'text-indigo-600'}`}>
                        Billed ${plan.price.annual.toFixed(2)}/year
                        {savings && savings > 0 && (
                          <span className="ml-1 font-semibold">· Save ${savings.toFixed(2)}</span>
                        )}
                      </p>
                    )}
                    {billingInterval === 'monthly' && (
                      <p className={`text-sm mt-1 ${isPro ? 'text-indigo-200' : 'text-slate-500'}`}>
                        Billed monthly
                      </p>
                    )}
                  </div>

                  <ul className="space-y-3 mb-8">
                    {/* Scans per month - always shown */}
                    <li className="flex items-center gap-3">
                      <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      <span className={`text-sm ${isPro ? 'text-white font-medium' : 'text-slate-700'}`}>
                        {plan.features.scansPerMonth === -1 ? 'Unlimited' : plan.features.scansPerMonth} lawsuit scans/month
                      </span>
                    </li>
                    
                    {/* Pages per scan - always shown */}
                    <li className="flex items-center gap-3">
                      <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      <span className={`text-sm ${isPro ? 'text-white' : 'text-slate-700'}`}>
                        {plan.features.maxPagesPerScan === -1 ? 'Unlimited' : `Up to ${plan.features.maxPagesPerScan}`} pages per scan
                      </span>
                    </li>

                    {/* ADA/Accessibility - always included for all paid plans */}
                    <li className="flex items-center gap-3">
                      <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      <span className={`text-sm ${isPro ? 'text-white' : 'text-slate-700'}`}>
                        ADA/WCAG violation detection
                      </span>
                    </li>

                    {/* Privacy risk detection - check or X */}
                    <li className="flex items-center gap-3">
                      {plan.features.privacyScan ? (
                        <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      ) : (
                        <XIcon className={`w-5 h-5 ${isPro ? 'text-indigo-300' : 'text-slate-300'}`} />
                      )}
                      <span className={`text-sm ${
                        plan.features.privacyScan 
                          ? (isPro ? 'text-white' : 'text-slate-700')
                          : (isPro ? 'text-indigo-200' : 'text-slate-400')
                      }`}>
                        Privacy leak detection
                      </span>
                    </li>

                    {/* Email alerts - check or X */}
                    <li className="flex items-center gap-3">
                      {plan.features.alerts ? (
                        <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      ) : (
                        <XIcon className={`w-5 h-5 ${isPro ? 'text-indigo-300' : 'text-slate-300'}`} />
                      )}
                      <span className={`text-sm ${
                        plan.features.alerts 
                          ? (isPro ? 'text-white' : 'text-slate-700')
                          : (isPro ? 'text-indigo-200' : 'text-slate-400')
                      }`}>
                        Real-time lawsuit alerts
                      </span>
                    </li>

                    {/* PDF exports - check or X */}
                    <li className="flex items-center gap-3">
                      {plan.features.exports ? (
                        <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                      ) : (
                        <XIcon className={`w-5 h-5 ${isPro ? 'text-indigo-300' : 'text-slate-300'}`} />
                      )}
                      <span className={`text-sm ${
                        plan.features.exports 
                          ? (isPro ? 'text-white' : 'text-slate-700')
                          : (isPro ? 'text-indigo-200' : 'text-slate-400')
                      }`}>
                        Exportable PDF reports
                      </span>
                    </li>

                    {/* Multiple websites - only show if plan has more than 1 */}
                    {plan.features.maxWebsites > 1 && (
                      <li className="flex items-center gap-3">
                        <CheckIcon className={`w-5 h-5 ${isPro ? 'text-green-400' : 'text-indigo-500'}`} />
                        <span className={`text-sm ${isPro ? 'text-white' : 'text-slate-700'}`}>
                          Up to {plan.features.maxWebsites} websites
                        </span>
                      </li>
                    )}
                  </ul>

                  {isCurrentPlan ? (
                    <button
                      disabled
                      className="w-full py-3 rounded-xl font-medium bg-slate-200 text-slate-500 cursor-not-allowed"
                    >
                      Current Plan
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={processing === plan.id}
                      className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                        isPro
                          ? 'bg-white text-indigo-600 hover:bg-slate-50 shadow-xl'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg'
                      } disabled:opacity-50`}
                    >
                      {processing === plan.id ? (
                        <>
                          <LoadingSpinner />
                          Processing...
                        </>
                      ) : (
                        <>{isPro ? '🛡️ Activate Protection' : `Start ${plan.name}`}</>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Free Plan CTA for New Signups */}
        {isNewSignup && (
          <div className="max-w-2xl mx-auto mb-16">
            <div className="card p-8 text-center border-2 border-slate-200">
              <h3 className="font-display text-xl text-slate-900 mb-3">Not ready to commit?</h3>
              <p className="text-slate-600 mb-6">
                Start with a free scan—see your lawsuit-risk score and top issues detected.
                Upgrade anytime to unlock full reports and real-time protection.
              </p>
              <button
                onClick={() => router.push('/dashboard')}
                className="btn-outline"
              >
                Start with Free Scan
              </button>
            </div>
          </div>
        )}

        {/* Feature Comparison Table */}
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-2xl text-slate-900 text-center mb-8">
            Compare all features
          </h2>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left px-6 py-4 font-medium text-slate-700">Feature</th>
                    {plans.map((plan) => (
                      <th
                        key={plan.id}
                        className={`px-6 py-4 font-medium text-center ${
                          plan.id === 'pro' ? 'text-indigo-700 bg-indigo-50 font-bold' : 'text-slate-700'
                        }`}
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allFeatures.map((feature, index) => (
                    <tr key={feature.key} className={index < allFeatures.length - 1 ? 'border-b border-slate-100' : ''}>
                      <td className="px-6 py-4 text-sm text-slate-700">{feature.label}</td>
                      {plans.map((plan) => {
                        const value = getPlanFeatureValue(plan, feature.key);
                        return (
                          <td
                            key={`${plan.id}-${feature.key}`}
                            className={`px-6 py-4 text-center ${plan.id === 'pro' ? 'bg-indigo-50/50' : ''}`}
                          >
                            {typeof value === 'boolean' ? (
                              value ? (
                                <CheckIcon className="w-5 h-5 text-indigo-600 mx-auto" />
                              ) : (
                                <XIcon className="w-5 h-5 text-slate-300 mx-auto" />
                              )
                            ) : (
                              <span className={`text-sm font-medium ${plan.id === 'pro' ? 'text-indigo-900' : 'text-slate-900'}`}>{value}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Enterprise CTA */}
        <div className="mt-16 text-center">
          <div className="max-w-3xl mx-auto p-8 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-xl">
            <h3 className="font-display text-2xl mb-2">Need Enterprise Protection?</h3>
            <p className="text-slate-300 mb-4">
              Custom limits, white-label reports, dedicated support, and multi-team management.
            </p>
            <a
              href="mailto:sentinelservice00@gmail.com"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-900 font-semibold rounded-xl hover:bg-slate-100 transition-colors"
            >
              Contact us for Enterprise pricing
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </a>
          </div>
        </div>

        {/* Beta access code modal */}
        {betaModal.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={closeBetaModal}>
            <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">Have a beta access code?</h3>
              <p className="text-slate-600 text-sm mb-4">
                Enter your code for free Pro access, or pay with card below.
              </p>
              <input
                type="password"
                placeholder="Enter code"
                value={betaCode}
                onChange={(e) => { setBetaCode(e.target.value); setBetaError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleRedeemBetaCode()}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent mb-2"
                autoFocus
              />
              {betaError && (
                <p className="text-red-600 text-sm mb-3">{betaError}</p>
              )}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleRedeemBetaCode}
                  disabled={betaSubmitting}
                  className="w-full px-4 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {betaSubmitting ? <LoadingSpinner /> : null}
                  Submit code
                </button>
                <button
                  type="button"
                  onClick={handlePayWithCard}
                  disabled={processing !== null}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Pay with card
                </button>
                <button
                  type="button"
                  onClick={closeBetaModal}
                  className="w-full py-2 text-sm text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="flex items-center gap-3 text-slate-600">
            <LoadingSpinner />
            <span>Loading plans...</span>
          </div>
        </div>
      }
    >
      <PlansContent />
    </Suspense>
  );
}
