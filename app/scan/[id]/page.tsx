'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api, Finding } from '@/lib/api';

// Icons
const ShieldIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const LockIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

const LoadingSpinner = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

// Paywall Lock Component
function PaywallLock({ children, title, description }: { children: React.ReactNode; title: string; description?: string }) {
  const router = useRouter();

  return (
    <div className="relative">
      {/* Blurred Content */}
      <div className="blur-md select-none pointer-events-none opacity-50">
        {children}
      </div>
      
      {/* Overlay with Lock */}
      <div
        onClick={() => router.push('/plans')}
        className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-2xl cursor-pointer flex flex-col items-center justify-center hover:bg-white/90 transition z-10"
      >
        <div className="text-center p-8 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <LockIcon />
          </div>
          <h3 className="font-display text-xl text-slate-900 mb-2">{title}</h3>
          {description && (
            <p className="text-slate-600 mb-4 text-sm">{description}</p>
          )}
          <p className="text-sm text-slate-500 mb-6">
            Upgrade to view detailed findings and remediation steps
          </p>
          <button className="btn-primary">
            Upgrade to Unlock
          </button>
        </div>
      </div>
    </div>
  );
}

// Convert risk score (weighted sum) to 1-10 scale
function normalizeRiskScore(riskScore: number): number {
  if (riskScore <= 0) return 1;
  if (riskScore <= 10) return Math.max(1, Math.ceil(riskScore / 5)); // 0-10 → 1-2
  if (riskScore <= 30) return Math.ceil(2 + ((riskScore - 10) / 20) * 2); // 11-30 → 3-4
  if (riskScore <= 60) return Math.ceil(4 + ((riskScore - 30) / 30) * 2); // 31-60 → 5-6
  if (riskScore <= 100) return Math.ceil(6 + ((riskScore - 60) / 40) * 2); // 61-100 → 7-8
  // 100+ → 9-10, using logarithmic scaling for very high scores
  return Math.min(10, Math.ceil(8 + (Math.log10(riskScore / 100) / Math.log10(10)) * 2));
}

// Risk Score Gauge
function RiskGauge({ score, level }: { score: number; level: string }) {
  const normalizedScore = normalizeRiskScore(score);
  
  const getColor = () => {
    if (normalizedScore <= 2) return { bg: 'bg-emerald-500', text: 'text-emerald-600' };
    if (normalizedScore <= 4) return { bg: 'bg-green-500', text: 'text-green-600' };
    if (normalizedScore <= 6) return { bg: 'bg-amber-500', text: 'text-amber-600' };
    if (normalizedScore <= 8) return { bg: 'bg-orange-500', text: 'text-orange-600' };
    return { bg: 'bg-red-500', text: 'text-red-600' };
  };
  
  const colors = getColor();
  const percentage = (normalizedScore / 10) * 100;

  return (
    <div className="text-center">
      <div className="relative w-32 h-32 mx-auto mb-4">
        {/* Background circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
          />
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            strokeDasharray={`${percentage * 3.51} 351`}
            className={colors.text}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-display text-4xl ${colors.text}`}>{normalizedScore}</span>
          <span className="text-xs text-slate-500">/ 10</span>
        </div>
      </div>
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border ${
        normalizedScore <= 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
        normalizedScore <= 4 ? 'bg-green-50 text-green-700 border-green-200' :
        normalizedScore <= 6 ? 'bg-amber-50 text-amber-700 border-amber-200' :
        normalizedScore <= 8 ? 'bg-orange-50 text-orange-700 border-orange-200' :
        'bg-red-50 text-red-700 border-red-200'
      }`}>
        <span className={`w-2 h-2 rounded-full ${colors.bg}`} />
        {level.charAt(0).toUpperCase() + level.slice(1)} Risk
      </div>
    </div>
  );
}

// PDF Download Icon
const DownloadIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export default function ScanPage() {
  const router = useRouter();
  const params = useParams();
  const scanId = params.id as string;

  const [scan, setScan] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanStartTime, setScanStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  // Use refs to track latest state values (avoids stale closure issues in polling)
  const reportRef = useRef(report);
  const reportLoadingRef = useRef(reportLoading);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Keep refs in sync with state
  useEffect(() => { reportRef.current = report; }, [report]);
  useEffect(() => { reportLoadingRef.current = reportLoading; }, [reportLoading]);

  useEffect(() => {
    loadScan();
    loadSubscription();
    
    // Cleanup on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [scanId]);

  const loadSubscription = async () => {
    try {
      const data = await api.getSubscription();
      setSubscription(data.subscription);
    } catch (error) {
      setSubscription({ plan: 'free' });
    }
  };

  // Timer for estimated time during scanning
  useEffect(() => {
    if (scan?.status === 'pending' || scan?.status === 'running') {
      if (!scanStartTime) {
        setScanStartTime(Date.now());
      }
      const timer = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - (scanStartTime || Date.now())) / 1000));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [scan?.status, scanStartTime]);

  // Start/stop polling based on scan status
  useEffect(() => {
    if (scan?.status === 'pending' || scan?.status === 'running') {
      setPolling(true);
      
      // Clear any existing interval first
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      
      // Poll every 1 second for faster UI updates
      pollIntervalRef.current = setInterval(() => {
        loadScan(true);
      }, 1000);

      return () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        setPolling(false);
      };
    } else if (scan?.status === 'completed') {
      // Stop polling when completed
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      setPolling(false);
      
      // Load report if not already loaded/loading (use refs to avoid stale closure)
      if (!reportRef.current && !reportLoadingRef.current) {
        loadReport();
      }
    }
  }, [scan?.status]);

  const loadScan = async (isPoll = false) => {
    try {
      // Only clear error on non-poll requests to avoid flickering
      if (!isPoll) {
        setError(null);
      }
      const data = await api.getScan(scanId);
      setScan(data.scan);
      
      // Clear any previous errors on successful load
      setError(null);
      
      // If scan just completed, immediately load report (use refs for latest state)
      if (data.scan.status === 'completed' && !reportRef.current && !reportLoadingRef.current) {
        loadReport();
      }
    } catch (error: any) {
      console.error('Failed to load scan:', error);
      // Only show error if this is NOT a poll during scanning, or if scan is not in progress
      if (!isPoll || (scan && scan.status !== 'pending' && scan.status !== 'running')) {
        setError(error.message || 'Failed to load scan');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async () => {
    // Prevent duplicate calls using ref
    if (reportLoadingRef.current) return;
    
    try {
      setReportLoading(true);
      reportLoadingRef.current = true;
      const data = await api.getReport(scanId);
      setReport(data.report);
      reportRef.current = data.report;
      // Clear any errors on success
      setError(null);
    } catch (error: any) {
      console.error('Failed to load report:', error);
      // Only set error if scan is completed (not during polling transition)
      if (scan?.status === 'completed') {
        setError(error.message || 'Failed to load report');
      }
    } finally {
      setReportLoading(false);
      reportLoadingRef.current = false;
    }
  };

  // Improved time estimation based on actual scan patterns
  // Most scans: 30-90 seconds
  // Complex sites: 90-180 seconds
  const getEstimatedTimeRemaining = () => {
    // Base estimate on scan complexity (assume 60-120s for most sites)
    const baseEstimate = 75; // seconds
    const fastScanThreshold = 30; // Quick scans (< 30s)
    const normalScanThreshold = 90; // Normal scans (30-90s)
    
    // If scan is very fast (< 30s elapsed), show shorter remaining time
    if (elapsedTime < fastScanThreshold) {
      const remaining = Math.max(0, 30 - elapsedTime);
      if (remaining === 0) return 'Almost done...';
      if (remaining < 10) return 'Just a few more seconds...';
      return `~${remaining} seconds remaining`;
    }
    
    // Normal scan range (30-90s)
    if (elapsedTime < normalScanThreshold) {
      const remaining = Math.max(0, baseEstimate - elapsedTime);
      if (remaining === 0) return 'Finishing up...';
      if (remaining < 15) return 'Almost done...';
      if (remaining < 30) return `~${remaining} seconds remaining`;
      const mins = Math.ceil(remaining / 60);
      return `~${mins} minute${mins > 1 ? 's' : ''} remaining`;
    }
    
    // Long scan (> 90s) - likely complex site
    if (elapsedTime < 180) {
      return 'Complex site detected - finishing up...';
    }
    
    // Very long scan (> 3 min) - something might be slow
    return 'Taking longer than usual - please wait...';
  };

  const handleDownloadPDF = async () => {
    try {
      const token = api.getToken();
      if (!token) {
        alert('Please log in again to download the PDF');
        return;
      }
      const pdfUrl = api.getReportPdfUrl(scanId);
      // Open PDF in new tab with auth (will trigger download due to Content-Disposition header)
      window.open(`${pdfUrl}?token=${encodeURIComponent(token)}`, '_blank');
    } catch (error) {
      console.error('Failed to download PDF:', error);
      alert('Failed to download PDF. Please try again.');
    }
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'high': return 'border-l-red-500 bg-red-50';
      case 'medium': return 'border-l-amber-500 bg-amber-50';
      default: return 'border-l-blue-500 bg-blue-50';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'high': return 'badge-danger';
      case 'medium': return 'badge-warning';
      default: return 'badge-info';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading scan...</span>
        </div>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-display text-xl text-slate-900 mb-2">Scan not found</h2>
          <Link href="/dashboard" className="link">Return to dashboard</Link>
        </div>
      </div>
    );
  }

  const isScanning = scan.status === 'pending' || scan.status === 'running';
  const isFreeUser = subscription?.plan === 'free';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 backdrop-blur-sm bg-white/95">
        <div className="container-wide">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                title="Back to Dashboard"
              >
                <ArrowLeftIcon />
              </Link>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
                  <ShieldIcon />
                </div>
                <span className="font-display text-xl text-slate-900">Sentinel</span>
              </div>
            </div>
            <Link href="/dashboard" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="container-wide py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="font-display text-2xl md:text-3xl text-slate-900">Scan Results</h1>
            <span className={`badge ${
              scan.status === 'completed' ? 'badge-success' :
              scan.status === 'running' ? 'badge-info' :
              scan.status === 'failed' ? 'badge-danger' :
              'badge-neutral'
            }`}>
              {scan.status === 'running' && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse mr-1.5" />
              )}
              {scan.status.charAt(0).toUpperCase() + scan.status.slice(1)}
            </span>
          </div>
          <p className="text-slate-600 font-mono text-sm">{scan.url}</p>
        </div>

        {/* Scanning State */}
        {isScanning && (
          <div className="card p-12 text-center">
            {/* Animated Icon */}
            <div className="relative w-24 h-24 mx-auto mb-8">
              {/* Outer pulse ring */}
              <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping" />
              {/* Middle ring */}
              <div className="absolute inset-2 rounded-full bg-indigo-500/30 animate-pulse" />
              {/* Inner circle with spinner */}
              <div className="absolute inset-4 rounded-full bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shadow-lg">
                <LoadingSpinner className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h2 className="font-display text-2xl text-slate-900 mb-3">
              {scan.status === 'pending' ? 'Starting scan...' : 'Scanning for lawsuit risks'}
            </h2>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              Analyzing your website for ADA violations, privacy leaks, and regulatory gaps
            </p>
            
            {/* What we're checking - cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 max-w-2xl mx-auto">
              {[
                { icon: '⚖️', label: 'ADA/WCAG' },
                { icon: '🔓', label: 'Privacy Leaks' },
                { icon: '🍪', label: 'Cookie Consent' },
                { icon: '📋', label: 'Regulatory Gaps' },
              ].map((item) => (
                <div key={item.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-2xl mb-1">{item.icon}</div>
                  <div className="text-xs font-medium text-slate-600">{item.label}</div>
                </div>
              ))}
            </div>
            
            {/* Enhanced Progress indicator */}
            <div className="max-w-md mx-auto mb-6">
              <div className="h-3 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-600 to-blue-600 transition-all duration-1000 ease-out rounded-full relative"
                  style={{ width: `${Math.min(95, (elapsedTime / 90) * 100)}%` }}
                >
                  <div className="absolute inset-0 bg-white/30 animate-pulse" />
                </div>
              </div>
            </div>
            
            {/* Time estimate with better accuracy */}
            <div className="space-y-3 mb-4">
              <p className="text-sm font-semibold text-indigo-600">
                {getEstimatedTimeRemaining()}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span>This page updates automatically</span>
              </div>
            </div>
            
            {/* Stats about scanning */}
            <div className="pt-6 border-t border-slate-200 max-w-md mx-auto">
              <p className="text-xs text-slate-500">
                <strong className="text-slate-700">Average SaaS site:</strong> 35-50 lawsuit risks detected
              </p>
            </div>
          </div>
        )}

        {/* Failed State */}
        {scan.status === 'failed' && (
          <div className="card p-8 border-red-200 bg-red-50">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h2 className="font-display text-xl text-red-900 mb-2">Scan Failed</h2>
              <p className="text-red-700 mb-4">We couldn't complete the scan. Please try again.</p>
              <Link href="/dashboard" className="btn-outline">
                Return to Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Error State - Only show when scan is not in progress */}
        {error && !isScanning && (
          <div className="card p-6 border-amber-200 bg-amber-50 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <h3 className="font-medium text-amber-900">Something went wrong</h3>
                <p className="text-amber-700 text-sm">{error}</p>
                <button
                  onClick={() => scan?.status === 'completed' ? loadReport() : loadScan(false)}
                  className="mt-3 text-sm font-medium text-amber-700 hover:text-amber-800 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading Report */}
        {scan.status === 'completed' && reportLoading && (
          <div className="card p-12 text-center">
            <LoadingSpinner className="w-8 h-8 text-indigo-600 mx-auto mb-4" />
            <h2 className="font-display text-xl text-slate-900 mb-2">Generating Report</h2>
            <p className="text-slate-600">Compiling your compliance findings...</p>
          </div>
        )}

        {/* Completed - Show Results */}
        {scan.status === 'completed' && !reportLoading && (
          <div className="space-y-8">
            {/* PDF Download for Pro/Agency users */}
            {(subscription?.plan === 'pro' || subscription?.plan === 'agency' || subscription?.plan === 'enterprise') && (
              <div className="flex justify-end">
                <button
                  onClick={handleDownloadPDF}
                  className="btn-outline inline-flex items-center gap-2"
                >
                  <DownloadIcon />
                  Download PDF Report
                </button>
              </div>
            )}

            {/* Risk Indicator Notice */}
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-4 py-2 rounded-lg w-fit">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
              </svg>
              <span>Risk indicators are for informational purposes only • <Link href="/disclaimer" className="text-indigo-600 hover:underline">Not legal advice</Link></span>
            </div>

            {/* Executive Summary */}
            <div className="card p-8">
              <h2 className="font-display text-xl text-slate-900 mb-6">Executive Summary</h2>
              
              <div className="grid md:grid-cols-4 gap-8">
                {/* Risk Score Gauge */}
                <div className="md:col-span-1">
                  <RiskGauge
                    score={report?.executive_summary?.risk_score || scan.risk_score || 0}
                    level={report?.executive_summary?.risk_level || scan.risk_level || 'low'}
                  />
                </div>
                
                {/* Stats */}
                <div className="md:col-span-3 grid grid-cols-3 gap-6">
                  <div className="p-4 rounded-xl bg-slate-50">
                    <div className="text-sm text-slate-500 mb-1">Total Findings</div>
                    <div className="font-display text-3xl text-slate-900">
                      {report?.executive_summary?.total_findings || scan.findings?.length || 0}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50">
                    <div className="text-sm text-slate-500 mb-1">Laws Checked</div>
                    <div className="font-display text-3xl text-slate-900">
                      {report?.applicable_laws?.length || 
                       (Array.isArray(scan.applicable_laws) ? scan.applicable_laws.length : 0) || 
                       (report?.executive_summary?.applicable_laws || 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50">
                    <div className="text-sm text-slate-500 mb-1">Pages Scanned</div>
                    <div className="font-display text-3xl text-slate-900">
                      {scan.pages_scanned || 
                       (report?.executive_summary?.pages_scanned) ||
                       1}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Applicable Laws */}
            {((report?.applicable_laws && report.applicable_laws.length > 0) || 
              (scan.applicable_laws && scan.applicable_laws.length > 0)) && (
              isFreeUser ? (
                <PaywallLock
                  title="Applicable Laws"
                  description={`${report?.applicable_laws?.length || scan.applicable_laws?.length || 0} legal frameworks apply to your website`}
                >
                  <div className="card p-8">
                    <h2 className="font-display text-xl text-slate-900 mb-6">Applicable Laws</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(report?.applicable_laws || scan.applicable_laws || []).map((law: any) => (
                        <div key={law.id || law.code} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="font-medium text-slate-900">{law.name || law.code}</div>
                          <div className="text-sm text-slate-500">{law.jurisdiction || law.code}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </PaywallLock>
              ) : (
                <div className="card p-8">
                  <h2 className="font-display text-xl text-slate-900 mb-6">Applicable Laws</h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(report?.applicable_laws || scan.applicable_laws || []).map((law: any) => (
                      <div key={law.id || law.code} className="p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-sage-200 transition-colors">
                        <div className="font-medium text-slate-900">{law.name || law.code}</div>
                        <div className="text-sm text-slate-500">{law.jurisdiction || law.code}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Privacy Findings */}
            {report?.privacy_risk_indicators?.total > 0 && (
              isFreeUser ? (
                <div className="card p-8">
                  <h2 className="font-display text-xl text-slate-900 mb-6">
                    Privacy Risk Indicators
                    <span className="ml-2 badge badge-warning">{report.privacy_risk_indicators.total}</span>
                  </h2>
                  
                  {/* Sneak Peek: Show first 1 finding fully visible */}
                  <div className="space-y-4 mb-6">
                    {report.privacy_risk_indicators.findings.slice(0, 1).map((finding: Finding) => (
                      <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                          <span className={getSeverityBadge(finding.severity)}>
                            {finding.severity}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                        <div className="p-3 rounded-lg bg-white/50 border border-slate-200">
                          <div className="text-xs font-medium text-emerald-600 mb-1">💡 HOW TO FIX</div>
                          <p className="text-sm text-slate-700">{finding.remediation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Locked: Remaining findings */}
                  {report.privacy_risk_indicators.findings.length > 1 && (
                    <PaywallLock
                      title={`${report.privacy_risk_indicators.findings.length - 1} More Privacy Issues`}
                      description="Upgrade to see all privacy findings and remediation steps"
                    >
                      <div className="space-y-4">
                        {report.privacy_risk_indicators.findings.slice(1, 4).map((finding: Finding) => (
                          <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                            <div className="flex items-start justify-between gap-4 mb-2">
                              <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                              <span className={getSeverityBadge(finding.severity)}>
                                {finding.severity}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                            <div className="p-3 rounded-lg bg-white/50">
                              <div className="text-xs font-medium text-slate-500 mb-1">REMEDIATION</div>
                              <p className="text-sm text-slate-700">{finding.remediation}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </PaywallLock>
                  )}
                </div>
              ) : (
                <div className="card p-8">
                  <h2 className="font-display text-xl text-slate-900 mb-6">
                    Privacy Risk Indicators
                    <span className="ml-2 badge badge-warning">{report.privacy_risk_indicators.total}</span>
                  </h2>
                  <div className="space-y-4">
                    {report.privacy_risk_indicators.findings.map((finding: Finding) => (
                      <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                          <span className={getSeverityBadge(finding.severity)}>
                            {finding.severity}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                        {finding.page_url && (
                          <p className="text-xs text-slate-500 mb-3">
                            <span className="font-medium">Found on:</span>{' '}
                            <span className="font-mono">{finding.page_url}</span>
                          </p>
                        )}
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                          <div className="text-xs font-medium text-emerald-700 mb-1">💡 HOW TO FIX</div>
                          <p className="text-sm text-slate-700">{finding.remediation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Accessibility Findings */}
            {report?.accessibility_risk_indicators?.total > 0 && (
              isFreeUser ? (
                <div className="card p-8">
                  <h2 className="font-display text-xl text-slate-900 mb-6">
                    Accessibility Risk Indicators
                    <span className="ml-2 badge badge-info">{report.accessibility_risk_indicators.total}</span>
                  </h2>
                  
                  {/* Sneak Peek: Show first 1-2 findings fully visible */}
                  <div className="space-y-4 mb-6">
                    {report.accessibility_risk_indicators.findings.slice(0, 2).map((finding: Finding) => (
                      <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                          <span className={getSeverityBadge(finding.severity)}>
                            {finding.severity}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                        <div className="p-3 rounded-lg bg-white/50 border border-slate-200">
                          <div className="text-xs font-medium text-emerald-600 mb-1">💡 HOW TO FIX</div>
                          <p className="text-sm text-slate-700">{finding.remediation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Locked: Remaining findings */}
                  {report.accessibility_risk_indicators.findings.length > 2 && (
                    <PaywallLock
                      title={`${report.accessibility_risk_indicators.findings.length - 2} More Accessibility Issues`}
                      description="Upgrade to see all ADA/WCAG findings and remediation steps"
                    >
                      <div className="space-y-4">
                        {report.accessibility_risk_indicators.findings.slice(2, 5).map((finding: Finding) => (
                          <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                            <div className="flex items-start justify-between gap-4 mb-2">
                              <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                              <span className={getSeverityBadge(finding.severity)}>
                                {finding.severity}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                            <div className="p-3 rounded-lg bg-white/50">
                              <div className="text-xs font-medium text-slate-500 mb-1">REMEDIATION</div>
                              <p className="text-sm text-slate-700">{finding.remediation}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </PaywallLock>
                  )}
                </div>
              ) : (
                <div className="card p-8">
                  <h2 className="font-display text-xl text-slate-900 mb-6">
                    Accessibility Risk Indicators
                    <span className="ml-2 badge badge-info">{report.accessibility_risk_indicators.total}</span>
                  </h2>
                  <div className="space-y-4">
                    {report.accessibility_risk_indicators.findings.map((finding: Finding) => (
                      <div key={finding.id} className={`p-4 rounded-xl border-l-4 ${getSeverityStyles(finding.severity)}`}>
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-medium text-slate-900">{finding.requirement_description}</h3>
                          <span className={getSeverityBadge(finding.severity)}>
                            {finding.severity}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{finding.description}</p>
                        {finding.page_url && (
                          <p className="text-xs text-slate-500 mb-3">
                            <span className="font-medium">Found on:</span>{' '}
                            <span className="font-mono">{finding.page_url}</span>
                          </p>
                        )}
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                          <div className="text-xs font-medium text-emerald-700 mb-1">💡 HOW TO FIX</div>
                          <p className="text-sm text-slate-700">{finding.remediation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Upgrade CTA for Free Users */}
            {isFreeUser && (
              <div className="card bg-gradient-to-r from-slate-900 to-slate-800 text-white p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div>
                    <h3 className="font-display text-xl mb-2">Unlock your full report</h3>
                    <p className="text-slate-400">
                      Upgrade to see all findings, detailed remediation steps, and export to PDF.
                    </p>
                  </div>
                  <Link href="/plans" className="btn-primary whitespace-nowrap">
                    Upgrade Now
                  </Link>
                </div>
              </div>
            )}

            {/* Disclaimer */}
            <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-amber-900 mb-1">Important Legal Notice</p>
                  <p className="text-sm text-amber-800">
                    {report?.disclaimer || 'These results are automated risk indicators for informational purposes only and do not constitute legal advice. Sentinel.ai is not a law firm. The absence of detected issues does not guarantee compliance, and identified risks may not constitute actual violations. Always consult with qualified legal counsel before making compliance decisions.'}
                  </p>
                  <Link href="/disclaimer" className="text-sm text-amber-700 hover:text-amber-900 underline mt-2 inline-block">
                    Read full disclaimer →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
