'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api, Website, Schedule, Scan } from '@/lib/api';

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

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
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

interface RiskHistory {
  risk_score: number;
  risk_level: string;
  created_at: string;
}

export default function WebsiteDetailPage() {
  const router = useRouter();
  const params = useParams();
  const websiteId = params.id as string;

  const [website, setWebsite] = useState<Website | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [riskHistory, setRiskHistory] = useState<RiskHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingScan, setCreatingScan] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [websiteId]);

  const loadData = async () => {
    try {
      const data = await api.getWebsite(websiteId);
      setWebsite(data.website);
      setScans(data.scans);
      setSchedule(data.schedule);
      setRiskHistory(data.risk_history || []);
    } catch (error) {
      router.push('/dashboard/websites');
    } finally {
      setLoading(false);
    }
  };

  const handleNewScan = async () => {
    if (!website) return;
    
    setCreatingScan(true);
    try {
      const result = await api.createScan(website.url);
      router.push(`/scan/${result.scan.id}`);
    } catch (error: any) {
      alert(error.message || 'Failed to create scan');
    } finally {
      setCreatingScan(false);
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
          <span>Loading website...</span>
        </div>
      </div>
    );
  }

  if (!website) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-slate-900 mb-2">Website not found</h1>
          <Link href="/dashboard/websites" className="text-sage-600 hover:text-sage-700">
            Back to websites
          </Link>
        </div>
      </div>
    );
  }

  const latestScan = scans[0];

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
          </div>
        </div>
      </nav>

      <main className="container-wide py-8">
        {/* Back Link */}
        <Link
          href="/dashboard/websites"
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeftIcon />
          Back to websites
        </Link>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl md:text-3xl text-slate-900 mb-1">
              {website.domain}
            </h1>
            <a
              href={website.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-sage-600 flex items-center gap-1"
            >
              {website.url}
              <ExternalLinkIcon />
            </a>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleNewScan}
              disabled={creatingScan}
              className="btn-primary"
            >
              {creatingScan ? <LoadingSpinner /> : <PlayIcon />}
              Run New Scan
            </button>
            <button
              onClick={() => setShowScheduleModal(true)}
              className="btn-outline"
            >
              <CalendarIcon />
              {schedule ? 'Edit Schedule' : 'Set Schedule'}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card p-5">
            <div className="text-sm text-slate-500 mb-1">Latest Risk Score</div>
            {latestScan?.risk_score !== undefined ? (
              <div className={`text-3xl font-bold ${getRiskScoreColor(latestScan.risk_score)}`}>
                {latestScan.risk_score}
              </div>
            ) : (
              <div className="text-3xl font-bold text-slate-300">—</div>
            )}
          </div>
          <div className="card p-5">
            <div className="text-sm text-slate-500 mb-1">Risk Level</div>
            {latestScan?.risk_level ? (
              <span className={`badge border ${getRiskLevelStyles(latestScan.risk_level)}`}>
                {latestScan.risk_level.charAt(0).toUpperCase() + latestScan.risk_level.slice(1)}
              </span>
            ) : (
              <span className="text-slate-400">No scan yet</span>
            )}
          </div>
          <div className="card p-5">
            <div className="text-sm text-slate-500 mb-1">Total Scans</div>
            <div className="text-3xl font-bold text-slate-900">{scans.length}</div>
          </div>
          <div className="card p-5">
            <div className="text-sm text-slate-500 mb-1">Monitoring</div>
            {schedule?.enabled ? (
              <span className="text-sage-600 font-medium">
                {schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1)}
              </span>
            ) : (
              <span className="text-slate-400">Not scheduled</span>
            )}
          </div>
        </div>

        {/* Schedule Info */}
        {schedule && (
          <div className="card p-5 mb-8 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                schedule.enabled ? 'bg-sage-100 text-sage-600' : 'bg-slate-100 text-slate-400'
              }`}>
                <CalendarIcon />
              </div>
              <div>
                <div className="font-medium text-slate-900">
                  {schedule.enabled ? 'Scheduled monitoring active' : 'Monitoring paused'}
                </div>
                <div className="text-sm text-slate-500">
                  {schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1)} at{' '}
                  {schedule.time_of_day?.slice(0, 5) || '09:00'}
                  {schedule.next_run_at && schedule.enabled && (
                    <> • Next scan: {new Date(schedule.next_run_at).toLocaleDateString()}</>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowScheduleModal(true)}
              className="text-sm text-sage-600 hover:text-sage-700 font-medium"
            >
              Configure
            </button>
          </div>
        )}

        {/* Scan History */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg text-slate-900">Scan History</h2>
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
                Run your first scan to see results here.
              </p>
              <button onClick={handleNewScan} disabled={creatingScan} className="btn-primary">
                {creatingScan ? <LoadingSpinner /> : <PlayIcon />}
                Run First Scan
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="table-header">Date</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Risk Score</th>
                    <th className="table-header">Risk Level</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((scan) => (
                    <tr key={scan.id} className="table-row">
                      <td className="table-cell">
                        {new Date(scan.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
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
                        {scan.risk_score !== undefined ? (
                          <span className={`font-bold ${getRiskScoreColor(scan.risk_score)}`}>
                            {scan.risk_score}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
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
                      <td className="table-cell text-right">
                        <Link
                          href={`/scan/${scan.id}`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-sage-600 hover:text-sage-700"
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

        {/* Risk Score Trend */}
        {riskHistory.length > 1 && (
          <div className="card p-6 mt-8">
            <h2 className="font-display text-lg text-slate-900 mb-4">Risk Score Trend</h2>
            <div className="flex items-end gap-2 h-32">
              {riskHistory.slice(0, 10).reverse().map((point, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      point.risk_level === 'high'
                        ? 'bg-red-400'
                        : point.risk_level === 'moderate'
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{
                      height: `${Math.max((point.risk_score / 50) * 100, 10)}%`,
                    }}
                  />
                  <span className="text-xs text-slate-400">
                    {new Date(point.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Schedule Modal */}
      {showScheduleModal && (
        <ScheduleModal
          websiteId={websiteId}
          schedule={schedule}
          onClose={() => setShowScheduleModal(false)}
          onSaved={loadData}
        />
      )}
    </div>
  );
}

// Schedule Modal Component
function ScheduleModal({
  websiteId,
  schedule,
  onClose,
  onSaved,
}: {
  websiteId: string;
  schedule: Schedule | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>(
    schedule?.frequency || 'weekly'
  );
  const [dayOfWeek, setDayOfWeek] = useState(schedule?.day_of_week ?? 1);
  const [timeOfDay, setTimeOfDay] = useState(schedule?.time_of_day?.slice(0, 5) || '09:00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      await api.createSchedule(websiteId, frequency, {
        day_of_week: dayOfWeek,
        time_of_day: timeOfDay + ':00',
      });
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleDisable = async () => {
    if (!schedule) return;
    setSaving(true);
    try {
      await api.disableSchedule(schedule.id);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative max-w-md w-full p-6 animate-scale-in">
        <h2 className="font-display text-xl text-slate-900 mb-6">
          {schedule ? 'Edit Schedule' : 'Set Up Monitoring'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label className="label">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
              className="input"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          {frequency === 'weekly' && (
            <div>
              <label className="label">Day of Week</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="input"
              >
                <option value={0}>Sunday</option>
                <option value={1}>Monday</option>
                <option value={2}>Tuesday</option>
                <option value={3}>Wednesday</option>
                <option value={4}>Thursday</option>
                <option value={5}>Friday</option>
                <option value={6}>Saturday</option>
              </select>
            </div>
          )}

          <div>
            <label className="label">Time of Day (UTC)</label>
            <input
              type="time"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              className="input"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          {schedule?.enabled && (
            <button
              onClick={handleDisable}
              disabled={saving}
              className="btn-outline text-red-600 border-red-200 hover:bg-red-50"
            >
              Disable
            </button>
          )}
          <button onClick={onClose} className="btn-outline flex-1 justify-center">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner /> : 'Save Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}

