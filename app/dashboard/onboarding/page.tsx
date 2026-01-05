'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

// Icons
const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const ScanIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const BuildingIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
  </svg>
);

const ChartIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
  </svg>
);

const AlertIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
  </svg>
);

const SparklesIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

const CreditCardIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

interface OnboardingData {
  companyName: string;
  industry: string;
  companySize: string;
  complianceGoals: string[];
  websiteUrl: string;
  alertEmail: string;
  alertFrequency: string;
}

const INDUSTRIES = [
  'E-commerce / Retail',
  'SaaS / Software',
  'Healthcare',
  'Finance / Fintech',
  'Education',
  'Media / Publishing',
  'Agency / Consulting',
  'Other',
];

const COMPANY_SIZES = [
  '1-10 employees',
  '11-50 employees',
  '51-200 employees',
  '201-500 employees',
  '500+ employees',
];

const COMPLIANCE_GOALS = [
  { id: 'ada', label: 'ADA / Accessibility', desc: 'Avoid accessibility lawsuits' },
  { id: 'gdpr', label: 'GDPR', desc: 'EU privacy compliance' },
  { id: 'ccpa', label: 'CCPA', desc: 'California privacy law' },
  { id: 'general', label: 'General Compliance', desc: 'Overall risk reduction' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanProgress, setScanProgress] = useState(0);
  
  const [data, setData] = useState<OnboardingData>({
    companyName: '',
    industry: '',
    companySize: '',
    complianceGoals: [],
    websiteUrl: '',
    alertEmail: '',
    alertFrequency: 'weekly',
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
      setData(prev => ({
        ...prev,
        alertEmail: userData.email || '',
        companyName: (userData as any).company || '',
      }));
    } catch (error) {
      router.push('/login');
    }
  };

  const updateData = (field: keyof OnboardingData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const toggleComplianceGoal = (goalId: string) => {
    setData(prev => ({
      ...prev,
      complianceGoals: prev.complianceGoals.includes(goalId)
        ? prev.complianceGoals.filter(g => g !== goalId)
        : [...prev.complianceGoals, goalId],
    }));
  };

  const handleScan = async () => {
    if (!data.websiteUrl) {
      setError('Please enter a website URL');
      return;
    }

    setLoading(true);
    setError(null);
    setScanProgress(0);

    try {
      // Simulate progress during scan
      const progressInterval = setInterval(() => {
        setScanProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const result = await api.createScan(data.websiteUrl);
      
      clearInterval(progressInterval);
      setScanProgress(100);
      
      // Store scan result for results tour
      setScanResult(result);
      
      // Move to results tour
      setTimeout(() => {
        setCurrentStep(4);
        setLoading(false);
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Failed to scan website');
      setLoading(false);
    }
  };

  const saveOnboardingProgress = async () => {
    try {
      await api.request('/api/users/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          step: currentStep,
          data: data,
        }),
      });
    } catch (error) {
      // Silent fail - onboarding progress is nice to have
      console.error('Failed to save onboarding progress:', error);
    }
  };

  const nextStep = async () => {
    await saveOnboardingProgress();
    
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete onboarding
      router.push('/dashboard');
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    router.push('/dashboard');
  };

  const goToScanResults = () => {
    if (scanResult?.scan?.id) {
      router.push(`/scan/${scanResult.scan.id}`);
    }
  };

  const stepIcons = [
    <SparklesIcon key="1" />,
    <BuildingIcon key="2" />,
    <ScanIcon key="3" />,
    <ChartIcon key="4" />,
    <AlertIcon key="5" />,
    <CreditCardIcon key="6" />,
  ];

  const stepTitles = [
    'Welcome to Sentinel',
    'About Your Business',
    'Scan Your Website',
    'Your Compliance Report',
    'Set Up Alerts',
    'Choose Your Plan',
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sage-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      {/* Logo */}
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center text-white">
          <ShieldIcon />
        </div>
        <span className="font-display text-xl text-white">Sentinel</span>
      </div>

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        className="absolute top-6 right-6 text-slate-400 hover:text-white text-sm transition-colors"
      >
        Skip for now
      </button>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-12">
          {[1, 2, 3, 4, 5, 6].map((step) => (
            <div
              key={step}
              className={`w-3 h-3 rounded-full transition-all ${
                step === currentStep
                  ? 'w-8 bg-sage-500'
                  : step < currentStep
                  ? 'bg-sage-500'
                  : 'bg-slate-600'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="card bg-white/10 backdrop-blur-xl border border-white/10 p-8 md:p-12">
          {/* Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-sage-500/20 flex items-center justify-center text-sage-400">
            {stepIcons[currentStep - 1]}
          </div>

          {/* Title */}
          <h1 className="font-display text-3xl md:text-4xl text-white mb-4 text-center">
            {stepTitles[currentStep - 1]}
          </h1>

          {/* Step 1: Welcome */}
          {currentStep === 1 && (
            <div className="text-center">
              <p className="text-lg text-slate-300 mb-8 max-w-lg mx-auto">
                Hi{user?.name ? `, ${user.name}` : ''}! Welcome to Sentinel – your automated compliance monitoring platform. 
                Let's get you set up in just a few minutes.
              </p>
              
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                {[
                  { title: 'ADA Protection', desc: 'Avoid accessibility lawsuits' },
                  { title: 'Privacy Compliance', desc: 'GDPR, CCPA, CalOPPA' },
                  { title: 'Continuous Monitoring', desc: 'Alerts when risks appear' },
                ].map((feature) => (
                  <div
                    key={feature.title}
                    className="p-4 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-sage-500/20 flex items-center justify-center text-sage-400 flex-shrink-0 mt-0.5">
                        <CheckIcon />
                      </div>
                      <div className="text-left">
                        <div className="font-medium text-white">{feature.title}</div>
                        <div className="text-sm text-slate-400">{feature.desc}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Company Info */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-6">
                Tell us a bit about your business so we can personalize your experience.
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Company Name</label>
                <input
                  type="text"
                  value={data.companyName}
                  onChange={(e) => updateData('companyName', e.target.value)}
                  placeholder="Acme Inc."
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Industry</label>
                <select
                  value={data.industry}
                  onChange={(e) => updateData('industry', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none appearance-none"
                >
                  <option value="" className="bg-slate-800">Select your industry</option>
                  {INDUSTRIES.map(ind => (
                    <option key={ind} value={ind} className="bg-slate-800">{ind}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Company Size</label>
                <select
                  value={data.companySize}
                  onChange={(e) => updateData('companySize', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none appearance-none"
                >
                  <option value="" className="bg-slate-800">Select company size</option>
                  {COMPANY_SIZES.map(size => (
                    <option key={size} value={size} className="bg-slate-800">{size}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">What are your compliance goals?</label>
                <div className="grid grid-cols-2 gap-3">
                  {COMPLIANCE_GOALS.map(goal => (
                    <button
                      key={goal.id}
                      onClick={() => toggleComplianceGoal(goal.id)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        data.complianceGoals.includes(goal.id)
                          ? 'border-sage-500 bg-sage-500/20'
                          : 'border-white/20 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="font-medium text-white">{goal.label}</div>
                      <div className="text-sm text-slate-400">{goal.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: First Scan */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-6">
                Enter your website URL and we'll scan it for ADA and privacy compliance issues.
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Website URL</label>
                <div className="flex gap-3">
                  <input
                    type="url"
                    value={data.websiteUrl}
                    onChange={(e) => updateData('websiteUrl', e.target.value)}
                    placeholder="https://yourwebsite.com"
                    disabled={loading}
                    className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none disabled:opacity-50"
                  />
                  <button
                    onClick={handleScan}
                    disabled={loading || !data.websiteUrl}
                    className="px-6 py-3 rounded-xl bg-sage-500 text-white font-medium hover:bg-sage-400 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? <LoadingSpinner /> : 'Scan Now'}
                  </button>
                </div>
                {error && (
                  <p className="mt-3 text-red-400 text-sm">{error}</p>
                )}
              </div>

              {loading && (
                <div className="mt-6">
                  <div className="flex justify-between text-sm text-slate-400 mb-2">
                    <span>Scanning...</span>
                    <span>{scanProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-sage-500 transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                  <p className="text-center text-slate-400 text-sm mt-4">
                    Analyzing accessibility, privacy policies, cookies, and more...
                  </p>
                </div>
              )}

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 mt-6">
                <h3 className="font-medium text-white mb-2">What we check:</h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckIcon /> ADA/WCAG accessibility violations
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckIcon /> Cookie consent compliance
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckIcon /> Privacy policy presence and content
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckIcon /> Third-party trackers and data flows
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Step 4: Results Tour */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-6">
                {scanResult ? 'Great news! Your scan is complete.' : 'Here\'s what your compliance report looks like.'}
              </p>

              {scanResult && (
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                    <div className="text-3xl font-bold text-white mb-1">
                      {scanResult.scan?.risk_score || 0}
                    </div>
                    <div className="text-sm text-slate-400">Risk Score</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                    <div className="text-3xl font-bold text-white mb-1">
                      {scanResult.scan?.findings_count || 0}
                    </div>
                    <div className="text-sm text-slate-400">Issues Found</div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-medium text-white">What each finding includes:</h3>
                
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center text-sm font-medium">
                      H
                    </div>
                    <div>
                      <div className="font-medium text-white">Severity Level</div>
                      <div className="text-sm text-slate-400">High, Medium, or Low priority</div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-sage-500/20 text-sage-400 flex items-center justify-center">
                      📋
                    </div>
                    <div>
                      <div className="font-medium text-white">Law Mapping</div>
                      <div className="text-sm text-slate-400">Which laws apply (ADA, GDPR, CCPA, etc.)</div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                      🔧
                    </div>
                    <div>
                      <div className="font-medium text-white">Remediation Steps</div>
                      <div className="text-sm text-slate-400">Exactly how to fix each issue</div>
                    </div>
                  </div>
                </div>
              </div>

              {scanResult && (
                <button
                  onClick={goToScanResults}
                  className="w-full mt-4 px-6 py-3 rounded-xl border border-sage-500 text-sage-400 font-medium hover:bg-sage-500/10 transition-colors"
                >
                  View Full Report →
                </button>
              )}
            </div>
          )}

          {/* Step 5: Setup Alerts */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-6">
                Get notified when new compliance risks are detected on your website.
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Alert Email</label>
                <input
                  type="email"
                  value={data.alertEmail}
                  onChange={(e) => updateData('alertEmail', e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Alert Frequency</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'instant', label: 'Instant', desc: 'As issues arise' },
                    { value: 'daily', label: 'Daily', desc: 'Daily digest' },
                    { value: 'weekly', label: 'Weekly', desc: 'Weekly summary' },
                  ].map(option => (
                    <button
                      key={option.value}
                      onClick={() => updateData('alertFrequency', option.value)}
                      className={`p-4 rounded-xl border text-center transition-all ${
                        data.alertFrequency === option.value
                          ? 'border-sage-500 bg-sage-500/20'
                          : 'border-white/20 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="font-medium text-white">{option.label}</div>
                      <div className="text-xs text-slate-400">{option.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-start gap-3">
                  <AlertIcon />
                  <div>
                    <div className="font-medium text-amber-300">Pro Feature</div>
                    <div className="text-sm text-amber-200/70">
                      Automatic scheduled scans and instant alerts are available on Pro and Agency plans.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 6: Plan Selection */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-6">
                Choose the plan that fits your compliance needs.
              </p>

              <div className="grid gap-4">
                {[
                  {
                    name: 'Basic',
                    price: '$29.99/mo',
                    features: ['50 pages', 'ADA scanning only', '2 scans/month'],
                    recommended: false,
                  },
                  {
                    name: 'Pro',
                    price: '$79.99/mo',
                    features: ['200 pages', 'ADA + Privacy', 'Weekly scans', 'Email alerts'],
                    recommended: true,
                  },
                  {
                    name: 'Agency',
                    price: '$199/mo',
                    features: ['10 websites', '500 pages each', 'Team access', 'Client reports'],
                    recommended: false,
                  },
                ].map(plan => (
                  <button
                    key={plan.name}
                    onClick={() => router.push('/dashboard/plans')}
                    className={`p-4 rounded-xl border text-left transition-all relative ${
                      plan.recommended
                        ? 'border-sage-500 bg-sage-500/10'
                        : 'border-white/20 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    {plan.recommended && (
                      <span className="absolute -top-2 right-4 px-2 py-0.5 text-xs bg-sage-500 text-white rounded-full">
                        Recommended
                      </span>
                    )}
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-medium text-white text-lg">{plan.name}</div>
                        <div className="text-sm text-slate-400 mt-1">
                          {plan.features.join(' • ')}
                        </div>
                      </div>
                      <div className="text-xl font-bold text-white">{plan.price}</div>
                    </div>
                  </button>
                ))}
              </div>

              <p className="text-center text-sm text-slate-400">
                Not sure? Start with a free trial and upgrade anytime.
              </p>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-white/10">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className="px-6 py-3 rounded-xl text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Back
            </button>
            
            <button
              onClick={currentStep === 3 && !scanResult ? handleScan : nextStep}
              disabled={loading}
              className="px-8 py-3 rounded-xl bg-sage-500 text-white font-medium hover:bg-sage-400 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoadingSpinner />
                  Scanning...
                </>
              ) : currentStep === 6 ? (
                <>Go to Dashboard <ArrowRightIcon /></>
              ) : currentStep === 3 && !scanResult ? (
                <>Scan Now <ArrowRightIcon /></>
              ) : (
                <>Continue <ArrowRightIcon /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
