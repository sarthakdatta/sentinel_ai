'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, Scan } from '@/lib/api';

// Icons
const ShieldIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const BellIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
  </svg>
);

const ExternalLinkIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

const XIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export default function DashboardPage() {
  const router = useRouter();
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [showNewScan, setShowNewScan] = useState(false);
  const [scanUrl, setScanUrl] = useState('');
  const [scanCompanyLocation, setScanCompanyLocation] = useState('');
  const [creatingScan, setCreatingScan] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [userData, scansData, subscriptionData, alertsData] = await Promise.all([
        api.getCurrentUser(),
        api.listScans(),
        api.getSubscription().catch(() => ({ subscription: { plan: 'free' } })),
        api.getUnreadAlerts().catch(() => ({ alerts: [] })),
      ]);
      setUser(userData);
      setScans(scansData.scans);
      setSubscription(subscriptionData.subscription);
      setAlerts(alertsData.alerts || []);
    } catch (error) {
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingScan(true);
    setScanError(null);

    try {
      const result = await api.createScan(scanUrl, scanCompanyLocation || undefined);
      setShowNewScan(false);
      setScanUrl('');
      setScanCompanyLocation('');
      router.push(`/scan/${result.scan.id}`);
    } catch (error: any) {
      setScanError(error.message || 'Failed to create scan');
    } finally {
      setCreatingScan(false);
    }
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

  const getRiskLevelStyles = (level: string) => {
    switch (level) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'moderate':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-50 text-emerald-700';
      case 'running':
        return 'bg-blue-50 text-blue-700';
      case 'failed':
        return 'bg-red-50 text-red-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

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
            
            <div className="flex items-center gap-4">
              {/* Plan Badge */}
              <Link
                href="/plans"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  subscription?.plan === 'free'
                    ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                }`}
              >
                {getPlanName(subscription?.plan || 'free')}
                {subscription?.plan === 'free' && (
                  <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full ml-1">Upgrade</span>
                )}
              </Link>
              
              {/* Alerts */}
              <Link
                href="/dashboard/alerts"
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                title="Alerts"
              >
                <BellIcon />
                {alerts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
                )}
              </Link>
              
              {/* Settings */}
              <Link
                href="/dashboard/settings"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                title="Settings"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>
              
              {/* User Menu */}
              <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
                <span className="text-sm text-slate-600 hidden md:block">{user?.email}</span>
                <button
                  onClick={() => {
                    api.clearToken();
                    router.push('/login');
                  }}
                  className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-wide py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl md:text-3xl text-slate-900">Lawsuit Protection Dashboard</h1>
            <p className="text-slate-600 mt-1">Monitor your SaaS website for lawsuit risks</p>
          </div>
          <button
            onClick={() => setShowNewScan(true)}
            className="btn-primary shadow-lg shadow-indigo-500/20"
          >
            <PlusIcon />
            New Scan
          </button>
        </div>

        {/* Subscription Banner */}
        {subscription?.plan === 'free' && (
          <div className="card bg-gradient-to-r from-red-500 to-red-600 text-white p-6 mb-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 mb-3">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span className="text-sm font-medium">⚠️ Protection Inactive</span>
                </div>
                <h3 className="font-display text-xl mb-2">Your site is exposed to lawsuit risks</h3>
                <p className="text-white/90 text-sm">
                  Upgrade to Pro for continuous monitoring, real-time alerts, and detailed remediation guidance. 
                  One avoided lawsuit pays for years of protection.
                </p>
              </div>
              <Link href="/plans" className="btn-primary bg-white text-red-600 hover:bg-slate-50 whitespace-nowrap shadow-lg">
                Activate Protection
              </Link>
            </div>
          </div>
        )}

        {/* Alerts Banner */}
        {alerts.length > 0 && (
          <div className="card bg-amber-50 border-amber-200 p-4 mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <BellIcon />
                </div>
                <div>
                  <p className="font-medium text-amber-900">
                    {alerts.length} new alert{alerts.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-sm text-amber-700">
                    New compliance risks detected
                  </p>
                </div>
              </div>
              <Link href="/dashboard/alerts" className="btn-sm bg-amber-600 text-white hover:bg-amber-700">
                View Alerts
              </Link>
            </div>
          </div>
        )}

        {/* New Scan Modal */}
        {showNewScan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowNewScan(false)} />
            <div className="card relative max-w-lg w-full p-6 md:p-8 animate-scale-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl text-slate-900">New Scan</h2>
                <button
                  onClick={() => {
                    setShowNewScan(false);
                    setScanUrl('');
                    setScanCompanyLocation('');
                    setScanError(null);
                  }}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <XIcon />
                </button>
              </div>

              {scanError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <p className="font-medium">{scanError}</p>
                  {(scanError.includes('limit') || scanError.includes('quota')) && (
                    <Link href="/plans" className="text-red-600 underline mt-2 inline-block">
                      Upgrade your plan to continue
                    </Link>
                  )}
                </div>
              )}

              <form onSubmit={handleCreateScan} className="space-y-5">
                <div>
                  <label htmlFor="scan-url" className="label">Website URL</label>
                  <input
                    id="scan-url"
                    type="url"
                    required
                    value={scanUrl}
                    onChange={(e) => setScanUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="scan-location" className="label">
                    Company Location
                    <span className="text-slate-400 font-normal ml-1">(optional)</span>
                  </label>
                  <select
                    id="scan-location"
                    value={scanCompanyLocation}
                    onChange={(e) => setScanCompanyLocation(e.target.value)}
                    className="input"
                  >
                    <option value="">Select a location...</option>
                    <option value="United States">United States</option>
                    <option value="United States, California">United States, California</option>
                    <option value="European Union">European Union</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Canada">Canada</option>
                    <option value="Australia">Australia</option>
                    <option value="Other">Other</option>
                  </select>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Helps determine which laws apply to your website
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewScan(false);
                      setScanUrl('');
                      setScanCompanyLocation('');
                      setScanError(null);
                    }}
                    className="btn-outline flex-1 justify-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingScan}
                    className="btn-primary flex-1 justify-center"
                  >
                    {creatingScan ? (
                      <>
                        <LoadingSpinner />
                        Starting...
                      </>
                    ) : (
                      'Start Scan'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Scans List */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg text-slate-900">Recent Scans</h2>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">Lawsuit risk indicators • <Link href="/disclaimer" className="text-indigo-600 hover:underline">Not legal advice</Link></span>
            </div>
            <span className="text-sm text-slate-500">{scans.length} total</span>
          </div>

          {scans.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </div>
              <h3 className="font-display text-lg text-slate-900 mb-2">No scans yet</h3>
              <p className="text-slate-600 mb-6">
                Run your first scan to see your website's compliance status
              </p>
              <button onClick={() => setShowNewScan(true)} className="btn-primary">
                <PlusIcon />
                Create Your First Scan
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="table-header">Website</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Risk Level</th>
                    <th className="table-header">Date</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((scan) => (
                    <tr key={scan.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                            </svg>
                          </div>
                          <span className="font-medium text-slate-900 truncate max-w-[200px]">
                            {scan.url.replace(/^https?:\/\//, '')}
                          </span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${getStatusStyles(scan.status)}`}>
                          {scan.status === 'running' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse mr-1.5" />
                          )}
                          {scan.status.charAt(0).toUpperCase() + scan.status.slice(1)}
                        </span>
                      </td>
                      <td className="table-cell">
                        {scan.risk_level ? (
                          <span className={`badge border ${getRiskLevelStyles(scan.risk_level)}`}>
                            {scan.risk_level.charAt(0).toUpperCase() + scan.risk_level.slice(1)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell text-slate-500">
                        {new Date(scan.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/scan/${scan.id}`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
                        >
                          View
                          <ExternalLinkIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
