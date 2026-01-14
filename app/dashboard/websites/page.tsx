'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, Website, Schedule } from '@/lib/api';

// Icons
const ShieldIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const GlobeIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
  </svg>
);

const ClockIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

interface WebsiteWithStats extends Website {
  scan_count?: number;
  latest_risk_score?: number;
  latest_risk_level?: string;
  last_scan_at?: string;
  has_schedule?: boolean;
}

export default function WebsitesPage() {
  const router = useRouter();
  const [websites, setWebsites] = useState<WebsiteWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [userData, websitesData] = await Promise.all([
        api.getCurrentUser(),
        api.getWebsites(),
      ]);
      setUser(userData);
      setWebsites(websitesData.websites);
    } catch (error) {
      router.push('/login');
    } finally {
      setLoading(false);
    }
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

  const getRiskScoreColor = (score: number) => {
    if (score >= 16) return 'text-red-600';
    if (score >= 6) return 'text-amber-600';
    return 'text-emerald-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading websites...</span>
        </div>
      </div>
    );
  }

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
            
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-sm text-slate-600 hover:text-slate-900">
                Dashboard
              </Link>
              <Link href="/dashboard/websites" className="text-sm text-sage-600 font-medium">
                Websites
              </Link>
              <Link href="/dashboard/settings" className="text-sm text-slate-600 hover:text-slate-900">
                Settings
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-wide py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl md:text-3xl text-slate-900">Websites</h1>
            <p className="text-slate-600 mt-1">Manage and monitor all your websites</p>
          </div>
          <Link href="/dashboard" className="btn-primary">
            <PlusIcon />
            New Scan
          </Link>
        </div>

        {/* Websites Grid */}
        {websites.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
              <GlobeIcon />
            </div>
            <h3 className="font-display text-lg text-slate-900 mb-2">No websites yet</h3>
            <p className="text-slate-600 mb-6">
              Run your first scan to start monitoring your website's compliance status.
            </p>
            <Link href="/dashboard" className="btn-primary">
              <PlusIcon />
              Scan Your First Website
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {websites.map((website) => (
              <Link
                key={website.id}
                href={`/dashboard/websites/${website.id}`}
                className="card p-6 hover:shadow-lg transition-shadow group"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <GlobeIcon />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-slate-900 truncate group-hover:text-sage-600 transition-colors">
                        {website.domain}
                      </h3>
                      <p className="text-sm text-slate-500 truncate">{website.url}</p>
                    </div>
                  </div>
                  <ExternalLinkIcon />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Risk Score</div>
                    {website.latest_risk_score !== undefined ? (
                      <div className={`text-2xl font-bold ${getRiskScoreColor(website.latest_risk_score)}`}>
                        {website.latest_risk_score}
                      </div>
                    ) : (
                      <div className="text-2xl font-bold text-slate-300">—</div>
                    )}
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Risk Level</div>
                    {website.latest_risk_level ? (
                      <span className={`badge border text-xs ${getRiskLevelStyles(website.latest_risk_level)}`}>
                        {website.latest_risk_level.charAt(0).toUpperCase() + website.latest_risk_level.slice(1)}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-sm">No scan yet</span>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <ClockIcon />
                    {website.last_scan_at ? (
                      <span>
                        {new Date(website.last_scan_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    ) : (
                      <span>Never scanned</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {website.has_schedule && (
                      <span className="flex items-center gap-1 text-xs text-sage-600">
                        <CalendarIcon />
                        Scheduled
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      {website.scan_count || 0} scan{(website.scan_count || 0) !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}






