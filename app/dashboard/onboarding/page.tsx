'use client';

import { useState, useEffect, useRef } from 'react';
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

const LockIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

const XCircleIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const CheckCircleIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

interface OnboardingData {
  companyName: string;
  industry: string;
  companySize: string;
  complianceGoals: string[];
  websiteUrl: string;
  agreedToTerms: boolean;
  agreedToPrivacy: boolean;
  /** Enable automated scans and email reports per plan. Default true. */
  automatedScanReports: boolean;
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
  { id: 'ada', label: 'ADA Violations', desc: 'Accessibility lawsuits ($10k-$75k average)' },
  { id: 'gdpr', label: 'GDPR Privacy Leaks', desc: 'EU data privacy ($20k-$50k average)' },
  { id: 'ccpa', label: 'CCPA/CPRA Gaps', desc: 'California privacy ($2.5k-$7.5k per violation)' },
  { id: 'eprivacy', label: 'Cookie Consent', desc: 'EU cookie consent ($5k-$20k per violation)' },
  { id: 'caloppa', label: 'CalOPPA', desc: 'California privacy policy requirements' },
  { id: 'coppa', label: 'COPPA', desc: 'Children\'s privacy ($50k per violation)' },
];

// Convert risk score (weighted sum) to 1-10 scale
// 1 = very safe, 10 = very high risk
function normalizeRiskScore(riskScore: number): number {
  if (riskScore <= 0) return 1;
  if (riskScore <= 10) return Math.max(1, Math.ceil(riskScore / 5)); // 0-10 → 1-2
  if (riskScore <= 30) return Math.ceil(2 + ((riskScore - 10) / 20) * 2); // 11-30 → 3-4
  if (riskScore <= 60) return Math.ceil(4 + ((riskScore - 30) / 30) * 2); // 31-60 → 5-6
  if (riskScore <= 100) return Math.ceil(6 + ((riskScore - 60) / 40) * 2); // 61-100 → 7-8
  // 100+ → 9-10, using logarithmic scaling for very high scores
  return Math.min(10, Math.ceil(8 + (Math.log10(riskScore / 100) / Math.log10(10)) * 2));
}

// Get risk level label and color
function getRiskLevelInfo(score: number): { label: string; color: string; bgColor: string } {
  if (score <= 2) return { label: 'Very Safe', color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' };
  if (score <= 4) return { label: 'Safe', color: 'text-green-400', bgColor: 'bg-green-500/20' };
  if (score <= 6) return { label: 'Moderate', color: 'text-amber-400', bgColor: 'bg-amber-500/20' };
  if (score <= 8) return { label: 'High', color: 'text-orange-400', bgColor: 'bg-orange-500/20' };
  return { label: 'Very High', color: 'text-red-400', bgColor: 'bg-red-500/20' };
}

// Risk Score Slider Component
function RiskScoreSlider({ score }: { score: number }) {
  const normalizedScore = normalizeRiskScore(score);
  const riskInfo = getRiskLevelInfo(normalizedScore);
  const percentage = (normalizedScore / 10) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-white">{normalizedScore}</span>
          <span className="text-sm text-slate-400">/ 10</span>
        </div>
        <div className={`px-3 py-1 rounded-full ${riskInfo.bgColor} border border-white/10`}>
          <span className={`text-sm font-medium ${riskInfo.color}`}>{riskInfo.label}</span>
        </div>
      </div>
      
      {/* Slider Track */}
      <div className="relative w-full h-3 bg-slate-700 rounded-full overflow-hidden">
        {/* Gradient fill based on score */}
        <div
          className="absolute left-0 top-0 h-full transition-all duration-500 rounded-full"
          style={{
            width: `${percentage}%`,
            background: normalizedScore <= 2
              ? 'linear-gradient(to right, #10b981, #34d399)'
              : normalizedScore <= 4
              ? 'linear-gradient(to right, #34d399, #84cc16)'
              : normalizedScore <= 6
              ? 'linear-gradient(to right, #fbbf24, #f59e0b)'
              : normalizedScore <= 8
              ? 'linear-gradient(to right, #f97316, #ef4444)'
              : 'linear-gradient(to right, #ef4444, #dc2626)',
          }}
        />
        {/* Marker */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg border-2 border-slate-900 transition-all duration-500"
          style={{ left: `calc(${percentage}% - 8px)` }}
        />
      </div>
      
      {/* Scale markers */}
      <div className="flex justify-between text-xs text-slate-500">
        <span>1 (Safe)</span>
        <span>5 (Moderate)</span>
        <span>10 (Very High)</span>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanReport, setScanReport] = useState<any>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanId, setScanId] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeTrigger, setUpgradeTrigger] = useState<string | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const [data, setData] = useState<OnboardingData>({
    companyName: '',
    industry: '',
    companySize: '',
    complianceGoals: [],
    websiteUrl: '',
    agreedToTerms: false,
    agreedToPrivacy: false,
    automatedScanReports: true,
  });
  const [scanTimedOut, setScanTimedOut] = useState(false);
  const [showFinishOnboardingModal, setShowFinishOnboardingModal] = useState(false);
  const [showSlowScanModal, setShowSlowScanModal] = useState(false);
  const [isOldScan, setIsOldScan] = useState(false);
  const [planAnnual, setPlanAnnual] = useState(true);
  const [betaCode, setBetaCode] = useState('');
  const [betaCodeError, setBetaCodeError] = useState<string | null>(null);
  const [betaRedeeming, setBetaRedeeming] = useState(false);

  useEffect(() => {
    loadUser();
    
    // Check for pending scan URL from registration flow
    const pendingUrl = sessionStorage.getItem('pendingScanUrl');
    if (pendingUrl) {
      setData(prev => ({ ...prev, websiteUrl: pendingUrl }));
      // Clear it so it's not used again
      sessionStorage.removeItem('pendingScanUrl');
    }
    
    // Cleanup intervals on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      if (pollTimeoutRef.current) {
        clearTimeout(pollTimeoutRef.current);
      }
    };
  }, []);

  const loadUser = async () => {
    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
      setData(prev => ({
        ...prev,
        companyName: (userData as any).company || '',
        automatedScanReports: (userData as any).automated_scan_reports !== false,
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

  function getDomain(url: string): string {
    try {
      const u = url.startsWith('http') ? url : `https://${url}`;
      return new URL(u).hostname;
    } catch {
      return '';
    }
  }

  const handleScan = async () => {
    if (!data.websiteUrl) {
      setError('Please enter a website URL');
      return;
    }

    setLoading(true);
    setError(null);
    setScanProgress(0);
    setScanId(null);
    setScanResult(null);
    setScanReport(null);
    setScanTimedOut(false);
    setIsOldScan(false);

    try {
      // Create the scan
      const result = await api.createScan(data.websiteUrl, data.companyName || undefined);
      const scanIdToPoll = result.scan.id;
      setScanId(scanIdToPoll);
      setScanResult(result);
      
      // Start polling for scan completion
      setScanProgress(10);
      
      let progressCounter = 10;
      let isCompleted = false; // Track completion to prevent race conditions
      
      // Poll function - can be called directly
      const pollScan = async () => {
        if (isCompleted) return;
        
        try {
          const scanData = await api.getScan(scanIdToPoll);
          const status = scanData?.scan?.status;
          
          // Update progress based on status
          if (status === 'pending') {
            setScanProgress(20);
            progressCounter = 20;
          } else if (status === 'running') {
            // Gradual progress increments
            progressCounter = Math.min(progressCounter + 3, 85);
            setScanProgress(progressCounter);
          } else if (status === 'completed') {
            // Mark as completed immediately to prevent duplicate processing
            isCompleted = true;
            
            // Clear intervals immediately
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            if (pollTimeoutRef.current) {
              clearTimeout(pollTimeoutRef.current);
              pollTimeoutRef.current = null;
            }
            
            setScanProgress(100);
            setScanResult(scanData);
            
            // Load the full report with findings
            try {
              const reportData = await api.getReport(scanIdToPoll);
              setScanReport(reportData.report);
            } catch (reportError) {
              console.error('Failed to load report:', reportError);
            }
            
            // Move to results tour immediately
            setCurrentStep(4);
            setLoading(false);
            return;
          } else if (status === 'failed') {
            isCompleted = true;
            
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            if (pollTimeoutRef.current) {
              clearTimeout(pollTimeoutRef.current);
              pollTimeoutRef.current = null;
            }
            setError('Scan failed. Please try again.');
            setLoading(false);
            return;
          }
        } catch (pollError: any) {
          // Continue polling even if there's an error (scan might still be processing)
          console.error('Poll error:', pollError);
        }
      };
      
      // Poll every 2 seconds for updates
      pollIntervalRef.current = setInterval(pollScan, 2000);
      
      // Also poll immediately after a short delay
      setTimeout(pollScan, 1000);
      
      // After 90 seconds, show "taking longer" modal but KEEP polling
      pollTimeoutRef.current = setTimeout(() => {
        if (isCompleted) return;
        setShowSlowScanModal(true);
        // Keep polling - don't stop, don't timeout
      }, 90000); // 90 seconds
      
    } catch (err: any) {
      const msg = err.message || 'Failed to scan website';
      // Free scan already used for this website - fetch and show old scan results
      if (msg.includes('Free scan already used') || msg.includes('free_scan_used')) {
        setLoading(true);
        setError(null);
        try {
          const domain = getDomain(data.websiteUrl);
          const { websites } = await api.getWebsites();
          const site = websites.find((w: { domain: string }) => w.domain === domain);
          if (site) {
            const { scans } = await api.getWebsite(site.id);
            const completed = (scans || []).filter((s: { status: string }) => s.status === 'completed');
            const latest = completed.sort(
              (a: { completed_at?: string; created_at?: string }, b: { completed_at?: string; created_at?: string }) =>
                new Date(b.completed_at || b.created_at || 0).getTime() - new Date(a.completed_at || a.created_at || 0).getTime()
            )[0];
            if (latest) {
              const reportRes = await api.getReport(latest.id);
              setScanResult({ scan: latest });
              setScanReport(reportRes.report);
              setIsOldScan(true);
              setCurrentStep(4);
            } else {
              setError('No previous scan results found for this website.');
            }
          } else {
            setError('No previous scan results found for this website.');
          }
        } catch (e) {
          setError(msg);
        }
        setLoading(false);
        return;
      }
      setError(msg);
      setLoading(false);
    }
  };

  const saveOnboardingProgress = async () => {
    try {
      await api.request('/api/auth/onboarding', {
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

  const saveAutomatedScanPreference = async () => {
    try {
      await api.updatePreferences({ automated_scan_reports: data.automatedScanReports });
    } catch (e) {
      console.error('Failed to save email preference:', e);
    }
  };

  const nextStep = async () => {
    await saveOnboardingProgress();
    if (currentStep === 5) {
      await saveAutomatedScanPreference();
    }
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete onboarding - redirect to plans
      router.push('/plans?onboarding_complete=true');
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    router.push('/plans');
  };

  const handleUpgradeTrigger = (trigger: string) => {
    setUpgradeTrigger(trigger);
    setShowUpgradeModal(true);
  };

  const goToUpgrade = () => {
    setShowUpgradeModal(false);
    router.push('/plans?onboarding_scan=true&plan=pro');
  };

  const goToScanResults = () => {
    // This should trigger upgrade modal since it's a trial scan
    handleUpgradeTrigger('view_full_report');
  };
  
  // Get visible findings (1-2 fully visible, rest titles only)
  const getVisibleFindings = () => {
    if (!scanReport) return { visible: [], titles: [] };
    
    const privacyFindings = scanReport.privacy_risk_indicators?.findings || [];
    const accessibilityFindings = scanReport.accessibility_risk_indicators?.findings || [];
    const allFindings = [...privacyFindings, ...accessibilityFindings].slice(0, 10);
    
    // Show first 1-2 fully, rest just titles
    const visible = allFindings.slice(0, Math.min(2, allFindings.length));
    const titles = allFindings.slice(2);
    
    return { visible, titles };
  };

  // Get risk category breakdown
  const getRiskBreakdown = () => {
    if (!scanReport) return {};
    
    return {
      privacy: scanReport.privacy_risk_indicators?.total || 0,
      accessibility: scanReport.accessibility_risk_indicators?.total || 0,
      cookies: scanReport.detailed_findings?.cookie_consent?.length || 0,
      dataHandling: scanReport.detailed_findings?.data_handling?.length || 0,
      legal: scanReport.detailed_findings?.legal_red_flags?.length || 0,
    };
  };

  const stepIcons = [
    <SparklesIcon key="1" />,
    <BuildingIcon key="2" />,
    <ScanIcon key="3" />,
    <ChartIcon key="4" />,
    <CreditCardIcon key="5" />,
  ];

  const stepTitles = [
    'Welcome to Sentinel',
    'About Your SaaS Business',
    'Scan for Lawsuit Risks',
    'Your Lawsuit-Risk Report',
    'Activate Protection',
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      {/* Logo */}
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
          <ShieldIcon />
        </div>
        <span className="font-display text-xl text-white">Sentinel</span>
      </div>

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        disabled={!data.agreedToTerms || !data.agreedToPrivacy}
        className="absolute top-6 right-6 text-slate-400 hover:text-white text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-slate-400"
      >
        Skip for now
      </button>

      <div className={`relative z-10 w-full ${currentStep === 5 ? 'max-w-5xl' : 'max-w-2xl'}`}>
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-12">
          {[1, 2, 3, 4, 5].map((step) => (
            <div
              key={step}
              className={`w-3 h-3 rounded-full transition-all ${
                step === currentStep
                  ? 'w-8 bg-indigo-500'
                  : step < currentStep
                  ? 'bg-indigo-500'
                  : 'bg-slate-600'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="card bg-white/10 backdrop-blur-xl border border-white/10 p-8 md:p-12">
          {/* Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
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
                Hi{user?.name ? `, ${user.name}` : ''}! Welcome to Sentinel – your lawsuit-risk scanner for SaaS websites. 
                Let&apos;s find out what legal risks are hiding on your site.
              </p>
              
              <div className="flex flex-col gap-4 mb-8 text-left max-w-md mx-auto">
                <label className="flex items-start gap-3 p-4 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={data.agreedToTerms}
                    onChange={(e) => updateData('agreedToTerms', e.target.checked)}
                    className="mt-1 rounded border-white/30 bg-white/10 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-slate-300 text-sm">
                    I agree to the{' '}
                    <Link href="/terms" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline">
                      Terms of Service
                    </Link>
                  </span>
                </label>
                <label className="flex items-start gap-3 p-4 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="checkbox"
                    checked={data.agreedToPrivacy}
                    onChange={(e) => updateData('agreedToPrivacy', e.target.checked)}
                    className="mt-1 rounded border-white/30 bg-white/10 text-indigo-500 focus:ring-indigo-500"
                  />
                  <span className="text-slate-300 text-sm">
                    I agree to the{' '}
                    <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline">
                      Privacy Policy
                    </Link>
                  </span>
                </label>
              </div>
              <p className="text-xs text-slate-500 mb-6">You must agree to both to continue.</p>
              
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                {[
                  { title: 'Find ADA Violations', desc: 'Avoid $10k-$75k lawsuits', icon: '⚖️' },
                  { title: 'Detect Privacy Leaks', desc: 'GDPR, CCPA compliance', icon: '🔓' },
                  { title: 'Get Liability Costs', desc: 'See potential legal fees', icon: '💰' },
                ].map((feature) => (
                  <div
                    key={feature.title}
                    className="p-4 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div className="text-3xl mb-2">{feature.icon}</div>
                    <div className="text-left">
                      <div className="font-medium text-white mb-1">{feature.title}</div>
                      <div className="text-sm text-slate-400">{feature.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30">
                <p className="text-sm text-indigo-200">
                  ⚡ <strong>2-minute scan</strong> → Most SaaS sites have $50k-$150k in lawsuit risks
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Company Info */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-2">
                Tell us about your SaaS business so we can prioritize your lawsuit risks.
              </p>
              <p className="text-slate-400 text-center text-sm mb-6">
                Optional – you can skip this and go straight to scanning
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Company Name <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={data.companyName}
                  onChange={(e) => updateData('companyName', e.target.value)}
                  placeholder="Acme SaaS Inc."
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Industry <span className="text-slate-500">(optional)</span>
                </label>
                <select
                  value={data.industry}
                  onChange={(e) => updateData('industry', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none appearance-none"
                >
                  <option value="" className="bg-slate-800">Select your industry</option>
                  {INDUSTRIES.map(ind => (
                    <option key={ind} value={ind} className="bg-slate-800">{ind}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1.5">Helps us identify industry-specific lawsuit risks</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Company Size <span className="text-slate-500">(optional)</span>
                </label>
                <select
                  value={data.companySize}
                  onChange={(e) => updateData('companySize', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none appearance-none"
                >
                  <option value="" className="bg-slate-800">Select company size</option>
                  {COMPANY_SIZES.map(size => (
                    <option key={size} value={size} className="bg-slate-800">{size}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1.5">Larger companies face higher lawsuit damages</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Which lawsuit risks concern you most? <span className="text-slate-500">(optional)</span>
                </label>
                <p className="text-xs text-slate-400 mb-3">Select all that apply – we'll prioritize these in your scan:</p>
                <div className="grid grid-cols-2 gap-3">
                  {COMPLIANCE_GOALS.map(goal => (
                    <button
                      key={goal.id}
                      onClick={() => toggleComplianceGoal(goal.id)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        data.complianceGoals.includes(goal.id)
                          ? 'border-indigo-500 bg-indigo-500/20'
                          : 'border-white/20 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="font-medium text-white mb-1">{goal.label}</div>
                      <div className="text-xs text-slate-400">{goal.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full text-center text-indigo-400 hover:text-indigo-300 text-sm font-medium"
                >
                  Skip this step and start scanning →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: First Scan */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <p className="text-slate-300 text-center mb-2">
                Enter your website URL and we'll scan it for lawsuit risks in 2 minutes.
              </p>
              <p className="text-indigo-300 text-center text-sm mb-6">
                ⚡ Free scan • No credit card required
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Website URL</label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={data.websiteUrl}
                    onChange={(e) => updateData('websiteUrl', e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !loading && data.websiteUrl) {
                        handleScan();
                      }
                    }}
                    placeholder="yourwebsite.com"
                    disabled={loading}
                    className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none disabled:opacity-50"
                    autoFocus
                  />
                  <button
                    onClick={handleScan}
                    disabled={loading || !data.websiteUrl}
                    className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-colors disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
                  >
                    {loading ? (
                      <>
                        <LoadingSpinner />
                        Scanning...
                      </>
                    ) : (
                      <>
                        Scan Now
                      </>
                    )}
                  </button>
                </div>
                {error && !scanTimedOut && (
                  <div className="mt-3">
                    <p className="text-red-300 text-sm">{error}</p>
                  </div>
                )}
              </div>

              {loading && (
                <div className="mt-6">
                  <div className="flex justify-between text-sm text-slate-400 mb-2">
                    <span>Scanning for lawsuit risks...</span>
                    <span>{scanProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                  <p className="text-center text-slate-400 text-sm mt-4">
                    Finding ADA violations, privacy leaks, and regulatory gaps...
                  </p>
                </div>
              )}

              {!loading && (
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 mt-6">
                  <h3 className="font-medium text-white mb-2">Lawsuit risks we detect:</h3>
                  <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="text-red-400">⚖️</span> ADA/WCAG violations ($10k-$75k average)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-red-400">🔓</span> Privacy leaks (GDPR, CCPA violations)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-red-400">🍪</span> Cookie consent violations ($5k-$20k)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-red-400">📋</span> Regulatory gaps and missing policies
                    </li>
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Limited Trial Scan Results */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {isOldScan && (
                <div className="p-4 rounded-xl bg-slate-500/20 border border-slate-400/30 flex items-center gap-3">
                  <span className="text-slate-300 text-sm font-medium">This is an old scan.</span>
                  <span className="text-slate-400 text-sm">You&apos;ve already used your free scan for this website. Showing previous results.</span>
                </div>
              )}
              {/* Progress Framing */}
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/30 mb-4">
                  <span className="text-red-300 text-sm font-medium">⚠️ Lawsuit Risks Found</span>
                </div>
                <p className="text-slate-300 text-lg mb-2">
                  Your site has <span className="text-red-400 font-bold text-2xl">
                    {scanResult?.scan?.findings_count ?? scanReport?.executive_summary?.total_findings ?? 
                      ((scanReport?.privacy_risk_indicators?.total || 0) + (scanReport?.accessibility_risk_indicators?.total || 0))} lawsuit risks
                  </span>
                </p>
                <p className="text-slate-400 text-sm">
                  Average SaaS site: <span className="text-white font-medium">$50k-$150k in potential liability</span>
                </p>
              </div>

              {/* Protection Status Panel */}
              <div className="p-6 rounded-xl bg-red-500/10 border-2 border-red-500/30 mb-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                    <XCircleIcon />
                  </div>
                  <h3 className="font-display text-xl text-white">🚨 Lawsuit Protection: INACTIVE</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-300 flex items-center gap-2">
                      <XCircleIcon className="w-4 h-4 text-red-400" />
                      Continuous lawsuit monitoring
                    </span>
                    <span className="text-red-400 font-medium">OFF</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-300 flex items-center gap-2">
                      <XCircleIcon className="w-4 h-4 text-red-400" />
                      New risk alerts
                    </span>
                    <span className="text-red-400 font-medium">OFF</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-300 flex items-center gap-2">
                      <XCircleIcon className="w-4 h-4 text-red-400" />
                      Legal change tracking
                    </span>
                    <span className="text-red-400 font-medium">OFF</span>
                  </div>
                </div>
                <p className="mt-4 text-sm text-red-200/80 border-t border-red-500/30 pt-4">
                  ⚠️ <strong>Your site is exposed.</strong> This scan only shows risks <em>right now</em>. 
                  New violations can appear any time you ship code—without protection, you won't know until a demand letter arrives.
                </p>
              </div>

              {scanResult && (
                <>
                  {/* Risk Overview - Always Visible */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-sm text-slate-400 mb-3">Risk Score (1-10)</div>
                      <RiskScoreSlider 
                        score={scanResult.scan?.risk_score ?? scanReport?.executive_summary?.risk_score ?? 0} 
                      />
                    </div>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                      <div className="text-3xl font-bold text-white mb-1">
                        {scanResult.scan?.findings_count ?? scanReport?.executive_summary?.total_findings ?? 
                          ((scanReport?.privacy_risk_indicators?.total || 0) + (scanReport?.accessibility_risk_indicators?.total || 0))}
                      </div>
                      <div className="text-sm text-slate-400">Issues Detected</div>
                    </div>
                  </div>

                  {/* Risk Category Breakdown - Always Visible */}
                  {(() => {
                    const breakdown = getRiskBreakdown();
                    return (
                      <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
                        <h3 className="font-medium text-white mb-4">Lawsuit-Risk Breakdown</h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">Privacy Leaks</span>
                            <span className="text-white font-medium">{breakdown.privacy}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">ADA Violations</span>
                            <span className="text-white font-medium">{breakdown.accessibility}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">Cookie Violations</span>
                            <span className="text-white font-medium">{breakdown.cookies}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">Regulatory Gaps</span>
                            <span className="text-white font-medium">{breakdown.dataHandling}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Sneak Peek: Show first 1-2 issues VISIBLE, rest locked */}
                  {(() => {
                    const { visible, titles } = getVisibleFindings();
                    if (visible.length === 0) return null;
                    
                    // Show first 1 finding fully visible as a teaser
                    const sneakPeek = visible.slice(0, 1);
                    const lockedCount = visible.length - 1 + titles.length;
                    
                    return (
                      <div className="mb-6">
                        {/* Visible Sneak Peek */}
                        <h3 className="font-medium text-white mb-3">Sample Detected Issue</h3>
                        <div className="space-y-3 mb-4">
                          {sneakPeek.map((finding: any, idx: number) => (
                            <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10">
                              <div className="flex items-start gap-3 mb-2">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium ${
                                  finding.severity === 'high' ? 'bg-red-500/20 text-red-400' :
                                  finding.severity === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                                  'bg-blue-500/20 text-blue-400'
                                }`}>
                                  {finding.severity === 'high' ? 'H' : finding.severity === 'medium' ? 'M' : 'L'}
                                </div>
                                <div className="flex-1">
                                  <div className="font-medium text-white mb-1">{finding.description}</div>
                                  <div className="text-sm text-slate-400 mb-2">
                                    Applies to: {finding.law_name || 'Multiple regulations'}
                                  </div>
                                  {finding.remediation && (
                                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 mt-2">
                                      <div className="text-xs font-medium text-emerald-400 mb-1">💡 HOW TO FIX</div>
                                      <div className="text-sm text-slate-300">
                                        {finding.remediation.split('\n')[0]}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        {/* Locked Remaining Issues */}
                        {lockedCount > 0 && (
                          <div 
                            onClick={() => handleUpgradeTrigger('view_issues')}
                            className="p-4 rounded-xl bg-slate-800/80 border-2 border-indigo-500/30 cursor-pointer hover:border-indigo-500/50 transition"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
                                  <LockIcon />
                                </div>
                                <div>
                                  <p className="font-medium text-white">
                                    +{lockedCount} More Issue{lockedCount > 1 ? 's' : ''} Found
                                  </p>
                                  <p className="text-sm text-slate-400">
                                    Unlock to see all details and fixes
                                  </p>
                                </div>
                              </div>
                              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/20 border border-indigo-500/40">
                                <span className="text-sm font-medium text-indigo-300">Upgrade</span>
                                <ArrowRightIcon />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}


                  {/* Locked Features */}
                  <div 
                    onClick={() => handleUpgradeTrigger('risk_analysis')}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6 cursor-pointer hover:bg-white/10 transition group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-white">Full Liability Analysis</h3>
                      <span className="text-xs px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Pro+</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <span className="text-slate-300">💰 Estimated legal costs per violation</span>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <span className="text-slate-300">📋 Complete legal compliance mapping</span>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                    </div>
                  </div>

                  <div 
                    onClick={() => handleUpgradeTrigger('fix_guidance')}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6 cursor-pointer hover:bg-white/10 transition group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-white">Fix Guidance & Reports</h3>
                      <span className="text-xs px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Pro+</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <span className="text-slate-300">🔧 Step-by-step remediation instructions</span>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <span className="text-slate-300">📄 Exportable legal reports</span>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                    </div>
                  </div>

                  <div 
                    onClick={() => handleUpgradeTrigger('continuous_protection')}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6 cursor-pointer hover:bg-white/10 transition group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-white">Continuous Lawsuit Protection</h3>
                      <span className="text-xs px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Pro+</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <label className="text-slate-300 cursor-pointer">
                          <input type="checkbox" disabled className="mr-2" /> Enable weekly scans
                        </label>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <label className="text-slate-300 cursor-pointer">
                          <input type="checkbox" disabled className="mr-2" /> Enable new risk alerts
                        </label>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                      <div className="flex items-center justify-between text-sm opacity-60 group-hover:opacity-80 transition">
                        <label className="text-slate-300 cursor-pointer">
                          <input type="checkbox" disabled className="mr-2" /> Enable legal reports
                        </label>
                        <span className="text-slate-500">🔒 Locked</span>
                      </div>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="space-y-4 mt-6">
                    <button
                      onClick={() => handleUpgradeTrigger('activate_protection')}
                      className="w-full px-6 py-4 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white font-medium hover:from-red-600 hover:to-red-700 transition-colors text-lg shadow-lg shadow-red-500/20"
                    >
                      🔒 Activate Lawsuit Protection
                    </button>
                    <div className="text-center">
                      <p className="text-sm text-slate-300 mb-2">
                        Plans start at <span className="text-white font-bold">$29.99/mo</span>
                      </p>
                      <p className="text-xs text-slate-400">
                        One avoided lawsuit pays for years of protection
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={nextStep}
                      className="w-full text-center text-slate-400 hover:text-white text-sm py-2"
                    >
                      Skip for now (stay exposed to lawsuit risks)
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Slow Scan Modal - Just says "please wait", keeps scanning */}
          {showSlowScanModal && loading && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-slate-800 rounded-2xl max-w-md w-full p-8 shadow-2xl border border-white/10">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-indigo-500/20 flex items-center justify-center">
                    <LoadingSpinner />
                  </div>
                  <h2 className="font-display text-xl text-white mb-2">Scan taking longer than expected</h2>
                  <p className="text-slate-400 text-sm mb-6">
                    We&apos;re doing a thorough analysis of your site. This usually means we found more issues to document. 
                    Please wait—your results will be ready soon.
                  </p>
                  <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden mb-2">
                    <div 
                      className="h-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">{scanProgress}% complete</p>
                </div>
              </div>
            </div>
          )}

          {/* Upgrade Modal */}
          {showUpgradeModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                    <XCircleIcon />
                  </div>
                  <h2 className="font-display text-2xl text-slate-900 mb-2">Upgrade to Pro</h2>
                  <p className="text-slate-600">
                    {upgradeTrigger === 'view_full_report' && 'Get full access to all detected risks and fixes'}
                    {upgradeTrigger === 'view_full_fix' && 'See step-by-step remediation instructions for this issue'}
                    {upgradeTrigger === 'view_issues' && 'View all detected compliance issues in detail'}
                    {upgradeTrigger === 'view_all_issues' && 'View all detected compliance issues in detail'}
                    {upgradeTrigger === 'risk_analysis' && 'Unlock detailed risk breakdown by page and legal compliance mapping'}
                    {upgradeTrigger === 'fix_guidance' && 'Get step-by-step remediation instructions and compliance reports'}
                    {upgradeTrigger === 'continuous_protection' && 'Enable continuous monitoring and legal alerts'}
                    {upgradeTrigger === 'activate_protection' && 'Enable continuous monitoring and legal alerts'}
                    {!upgradeTrigger && 'Upgrade to unlock full protection'}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200">
                    <span className="text-sm font-medium text-indigo-700">Requires Pro plan or higher</span>
                  </div>
                </div>
                <div className="space-y-3 mb-6">
                  <div className="p-3 bg-red-50 rounded-lg text-sm">
                    <p className="text-red-800 font-medium">⚠️ Without protection:</p>
                    <ul className="text-red-700 mt-1 space-y-1 list-disc list-inside">
                      <li>New lawsuit risks can appear as you ship code</li>
                      <li>No alerts when violations are introduced</li>
                      <li>One lawsuit costs $10k-$75k+</li>
                    </ul>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowUpgradeModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                  >
                    Maybe Later
                  </button>
                  <button
                    onClick={goToUpgrade}
                    className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                  >
                    Activate Protection
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Plan Selection - full paywall UI */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 mb-6">
                <p className="text-center text-indigo-200 text-sm">
                  Beta testing period on-going
                </p>
              </div>

              {/* Beta testing password */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-slate-400 text-sm mb-3">Have a beta testing password?</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={betaCode}
                    onChange={(e) => {
                      setBetaCode(e.target.value);
                      setBetaCodeError(null);
                    }}
                    placeholder="Enter code"
                    className="flex-1 px-4 py-2.5 rounded-lg bg-white/5 border border-white/20 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const code = betaCode.trim();
                      if (!code) {
                        setBetaCodeError('Please enter the beta code');
                        return;
                      }
                      setBetaRedeeming(true);
                      setBetaCodeError(null);
                      try {
                        await api.redeemBetaCode(code);
                        await saveOnboardingProgress();
                        await saveAutomatedScanPreference();
                        router.push('/dashboard?onboarding_complete=true');
                        return;
                      } catch (err: any) {
                        setBetaCodeError(err.message || 'Invalid code');
                      } finally {
                        setBetaRedeeming(false);
                      }
                    }}
                    disabled={betaRedeeming}
                    className="px-4 py-2.5 rounded-lg bg-indigo-500 text-white font-medium hover:bg-indigo-600 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {betaRedeeming ? <LoadingSpinner /> : null}
                    Redeem
                  </button>
                </div>
                {betaCodeError && (
                  <p className="text-red-400 text-sm mt-2">{betaCodeError}</p>
                )}
              </div>
              
              {/* Automated scans & email reports preference */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.automatedScanReports}
                    onChange={(e) => updateData('automatedScanReports', e.target.checked)}
                    className="mt-1 rounded border-white/30 bg-white/10 text-indigo-500 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-medium text-white block">Automated scans with email reports</span>
                    <span className="text-sm text-slate-400">
                      When enabled, we’ll run scans on a schedule for your plan and email you a report with a link to the full dashboard. You can change this anytime in Settings.
                    </span>
                  </div>
                </label>
              </div>

              <p className="text-slate-300 text-center mb-4">
                Choose your lawsuit protection plan. One avoided lawsuit pays for years of coverage.
              </p>
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              {/* Billing Toggle */}
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-white/10 border border-white/20">
                  <button
                    type="button"
                    onClick={() => setPlanAnnual(false)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      !planAnnual ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanAnnual(true)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                      planAnnual ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Annual
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      planAnnual ? 'bg-white/20 text-white' : 'bg-indigo-500/20 text-indigo-300'
                    }`}>
                      Save 17%
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4 md:gap-6">
                {[
                  {
                    id: 'basic',
                    name: 'Basic',
                    price: { monthly: 29.99, annual: 299.90 },
                    description: 'For early-stage SaaS',
                    features: [
                      '2 scans per month',
                      'Up to 50 pages scanned',
                      'ADA/WCAG violation detection',
                      'Lawsuit-risk score',
                      'Estimated liability costs',
                    ],
                    cta: 'Get Started',
                    highlighted: false,
                  },
                  {
                    id: 'pro',
                    name: 'Pro',
                    price: { monthly: 79.99, annual: 799.90 },
                    description: 'For growing SaaS companies',
                    features: [
                      'Weekly scans (4/month)',
                      'Up to 200 pages scanned',
                      'ADA + GDPR + CCPA detection',
                      'Real-time lawsuit alerts',
                      'Exportable legal reports',
                      'Priority support',
                    ],
                    cta: 'Get Started',
                    highlighted: true,
                  },
                  {
                    id: 'agency',
                    name: 'Agency',
                    price: { monthly: 199, annual: 1990 },
                    description: 'For agencies & enterprises',
                    features: [
                      '10 scans per month',
                      'Up to 500 pages per site',
                      'Monitor up to 10 websites',
                      'Full lawsuit-risk suite',
                      'White-label client reports',
                      'Team access & webhooks',
                    ],
                    cta: 'Get Started',
                    highlighted: false,
                  },
                ].map((plan) => (
                  <div
                    key={plan.id}
                    className={`relative rounded-2xl p-6 md:p-6 flex flex-col ${
                      plan.highlighted
                        ? 'bg-indigo-500/10 border-2 border-indigo-500/50 ring-2 ring-indigo-500/30'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    {plan.highlighted && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="px-3 py-1 bg-indigo-500 text-white text-xs font-medium rounded-full">
                          Most Popular
                        </span>
                      </div>
                    )}
                    <h3 className="font-display text-xl text-white mb-1">{plan.name}</h3>
                    <p className="text-sm text-slate-400 mb-4">{plan.description}</p>
                    <div className="mb-4">
                      <span className="text-3xl font-display text-white">
                        ${planAnnual ? Math.floor(plan.price.annual / 12) : plan.price.monthly}
                      </span>
                      <span className="text-slate-400 text-sm">/month</span>
                      {planAnnual && plan.price.annual > 0 && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          Billed annually (${plan.price.annual.toFixed(2)}/year)
                        </div>
                      )}
                    </div>
                    <ul className="space-y-2 mb-6 flex-1">
                      {plan.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                          <CheckIcon />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={async () => {
                        setLoading(true);
                        setError(null);
                        try {
                          await saveAutomatedScanPreference();
                          const result = await api.createCheckoutSession(plan.id, planAnnual ? 'annual' : 'monthly');
                          window.location.href = result.url;
                        } catch (err: any) {
                          setError(err.message || 'Failed to create checkout session');
                          setLoading(false);
                        }
                      }}
                      disabled={loading}
                      className={`w-full py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${
                        plan.highlighted
                          ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-white hover:from-amber-400 hover:to-amber-500'
                          : 'bg-white/10 text-white border border-white/20 hover:bg-white/15'
                      }`}
                    >
                      {plan.cta}
                    </button>
                  </div>
                ))}
              </div>

              {/* Continue with Free */}
              <div className="pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={async () => {
                    await saveAutomatedScanPreference();
                    router.push('/dashboard');
                  }}
                  className="w-full p-4 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-left transition-all group"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-slate-300 group-hover:text-white transition-colors">Continue with Free</div>
                      <div className="text-sm text-slate-500">
                        1 scan only • 10 pages • No monitoring
                      </div>
                    </div>
                    <div className="text-slate-500">$0</div>
                  </div>
                </button>
              </div>

              <p className="text-center text-xs text-slate-500">
                Prices shown with annual billing. Cancel anytime.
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
            
            {currentStep === 5 ? (
              <button
                onClick={() => router.push('/plans')}
                className="px-8 py-3 rounded-xl border border-white/30 text-white font-medium hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                Compare All Plans <ArrowRightIcon />
              </button>
            ) : (
              <button
                onClick={currentStep === 3 ? (scanResult ? nextStep : handleScan) : nextStep}
                disabled={loading || (currentStep === 1 && (!data.agreedToTerms || !data.agreedToPrivacy)) || (currentStep === 3 && !data.websiteUrl && !scanResult)}
                className="px-8 py-3 rounded-xl bg-indigo-500 text-white font-medium hover:bg-indigo-400 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoadingSpinner />
                    Scanning...
                  </>
                ) : currentStep === 3 && !scanResult ? (
                  <>Scan Now <ArrowRightIcon /></>
                ) : (
                  <>Continue <ArrowRightIcon /></>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
