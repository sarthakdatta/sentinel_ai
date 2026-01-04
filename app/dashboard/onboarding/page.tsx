'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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

const LawIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.97zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.97z" />
  </svg>
);

const ReportIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const AlertIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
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

interface Step {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const steps: Step[] = [
  {
    id: 'welcome',
    title: 'Welcome to Sentinel.ai',
    description: 'Your automated legal and accessibility compliance monitor. Let\'s get you started.',
    icon: <ShieldIcon />,
  },
  {
    id: 'scan',
    title: 'Run Your First Scan',
    description: 'Enter your website URL and we\'ll analyze it for potential compliance issues across GDPR, ADA, CalOPPA, and more.',
    icon: <ScanIcon />,
  },
  {
    id: 'review',
    title: 'Review Your Findings',
    description: 'Each finding is mapped to specific laws and comes with actionable remediation steps you can share with your team.',
    icon: <ReportIcon />,
  },
  {
    id: 'monitor',
    title: 'Set Up Monitoring',
    description: 'Schedule regular scans and get instant alerts when new compliance risks are detected. Available on Pro plans.',
    icon: <AlertIcon />,
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [scanUrl, setScanUrl] = useState('');
  const [creatingScan, setCreatingScan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
    } catch (error) {
      router.push('/login');
    }
  };

  const handleCreateScan = async () => {
    if (!scanUrl) {
      setError('Please enter a website URL');
      return;
    }

    setCreatingScan(true);
    setError(null);

    try {
      const result = await api.createScan(scanUrl);
      router.push(`/scan/${result.scan.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create scan');
    } finally {
      setCreatingScan(false);
    }
  };

  const handleSkip = () => {
    router.push('/dashboard');
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      router.push('/dashboard');
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isLastStep = currentStep === steps.length - 1;
  const step = steps[currentStep];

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
        <div className="flex items-center justify-center gap-3 mb-12">
          {steps.map((s, i) => (
            <div
              key={s.id}
              className={`w-3 h-3 rounded-full transition-all ${
                i === currentStep
                  ? 'w-8 bg-sage-500'
                  : i < currentStep
                  ? 'bg-sage-500'
                  : 'bg-slate-600'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="card bg-white/10 backdrop-blur-xl border border-white/10 p-8 md:p-12 text-center">
          {/* Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-sage-500/20 flex items-center justify-center text-sage-400">
            {step.icon}
          </div>

          {/* Title */}
          <h1 className="font-display text-3xl md:text-4xl text-white mb-4">
            {step.title}
          </h1>

          {/* Description */}
          <p className="text-lg text-slate-300 mb-8 max-w-lg mx-auto">
            {step.description}
          </p>

          {/* Step-specific content */}
          {step.id === 'scan' && (
            <div className="mb-8">
              <div className="max-w-md mx-auto">
                <div className="flex gap-3">
                  <input
                    type="url"
                    value={scanUrl}
                    onChange={(e) => setScanUrl(e.target.value)}
                    placeholder="https://yourwebsite.com"
                    className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20 outline-none"
                  />
                  <button
                    onClick={handleCreateScan}
                    disabled={creatingScan}
                    className="px-6 py-3 rounded-xl bg-sage-500 text-white font-medium hover:bg-sage-400 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {creatingScan ? <LoadingSpinner /> : 'Scan'}
                  </button>
                </div>
                {error && (
                  <p className="mt-3 text-red-400 text-sm">{error}</p>
                )}
              </div>
            </div>
          )}

          {step.id === 'review' && (
            <div className="mb-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
                {['GDPR', 'ADA/WCAG', 'CalOPPA', 'COPPA'].map((law) => (
                  <div
                    key={law}
                    className="px-4 py-3 rounded-xl bg-white/5 border border-white/10"
                  >
                    <span className="text-sm text-slate-300">{law}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step.id === 'monitor' && (
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/20 text-amber-300 text-sm">
                <AlertIcon />
                Pro feature - Set up automatic scans
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <button
              onClick={prevStep}
              disabled={currentStep === 0}
              className="px-6 py-3 rounded-xl text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Back
            </button>
            
            <button
              onClick={nextStep}
              className="px-8 py-3 rounded-xl bg-sage-500 text-white font-medium hover:bg-sage-400 transition-colors flex items-center gap-2"
            >
              {isLastStep ? 'Go to Dashboard' : 'Continue'}
              <ArrowRightIcon />
            </button>
          </div>
        </div>

        {/* Features Preview */}
        {currentStep === 0 && (
          <div className="mt-8 grid md:grid-cols-3 gap-4">
            {[
              { title: 'Privacy Compliance', desc: 'GDPR, CalOPPA, COPPA checks' },
              { title: 'Accessibility', desc: 'WCAG 2.1 & ADA compliance' },
              { title: 'Remediation', desc: 'Step-by-step fix guidance' },
            ].map((feature) => (
              <div
                key={feature.title}
                className="p-4 rounded-xl bg-white/5 backdrop-blur border border-white/10"
              >
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-sage-500/20 flex items-center justify-center text-sage-400 flex-shrink-0 mt-0.5">
                    <CheckIcon />
                  </div>
                  <div>
                    <div className="font-medium text-white">{feature.title}</div>
                    <div className="text-sm text-slate-400">{feature.desc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

