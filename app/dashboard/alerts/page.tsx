'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Alert {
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

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

export default function AlertsPage() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await api.getUnreadAlerts();
      setAlerts(data.alerts);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (alertId: string) => {
    try {
      await api.markAlertRead(alertId);
      setAlerts(alerts.filter((a) => a.id !== alertId));
    } catch (error) {
      console.error('Failed to mark alert as read:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAlertsRead();
      setAlerts([]);
    } catch (error) {
      console.error('Failed to mark all alerts as read:', error);
    }
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'high':
        return {
          border: 'border-l-red-500',
          bg: 'bg-red-50',
          badge: 'badge-danger',
          icon: '🚨',
        };
      case 'medium':
        return {
          border: 'border-l-amber-500',
          bg: 'bg-amber-50',
          badge: 'badge-warning',
          icon: '⚠️',
        };
      default:
        return {
          border: 'border-l-blue-500',
          bg: 'bg-blue-50',
          badge: 'badge-info',
          icon: 'ℹ️',
        };
    }
  };

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'risk_increase':
        return '📈';
      case 'new_violation':
        return '⚠️';
      case 'ada':
        return '♿';
      case 'privacy':
        return '🔒';
      default:
        return '🔔';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <LoadingSpinner />
          <span>Loading alerts...</span>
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
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="nav-link">Dashboard</Link>
              <Link href="/dashboard/settings" className="nav-link">Settings</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="container-default py-8">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display text-2xl md:text-3xl text-slate-900">Alerts</h1>
              <p className="text-slate-600 mt-1">
                {alerts.length === 0
                  ? 'No unread alerts'
                  : `${alerts.length} unread alert${alerts.length > 1 ? 's' : ''}`}
              </p>
            </div>
            {alerts.length > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="btn-ghost text-slate-600"
              >
                <CheckIcon />
                Mark All Read
              </button>
            )}
          </div>

          {/* Empty State */}
          {alerts.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-emerald-100 flex items-center justify-center">
                <span className="text-4xl">✅</span>
              </div>
              <h2 className="font-display text-2xl text-slate-900 mb-3">All Clear!</h2>
              <p className="text-slate-600 max-w-md mx-auto">
                You don't have any unread alerts. We'll notify you when new compliance risks are detected on your websites.
              </p>
              <Link href="/dashboard" className="btn-outline mt-6">
                Back to Dashboard
              </Link>
            </div>
          ) : (
            /* Alerts List */
            <div className="space-y-4">
              {alerts.map((alert) => {
                const styles = getSeverityStyles(alert.severity);
                
                return (
                  <div
                    key={alert.id}
                    className={`card p-6 border-l-4 ${styles.border} ${styles.bg} hover:shadow-elevated transition-all`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-2xl">{getAlertIcon(alert.alert_type)}</span>
                          <h3 className="font-display text-lg text-slate-900">{alert.title}</h3>
                          <span className={styles.badge}>
                            {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                          </span>
                        </div>
                        
                        <p className="text-slate-700 mb-3">{alert.description}</p>
                        
                        {alert.domain && (
                          <div className="flex items-center gap-2 mb-2">
                            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                            </svg>
                            <span className="text-sm text-slate-600 font-medium">{alert.domain}</span>
                          </div>
                        )}
                        
                        <p className="text-xs text-slate-500">
                          {new Date(alert.created_at).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => handleMarkRead(alert.id)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white/50 rounded-lg transition-colors"
                        title="Mark as read"
                      >
                        <CheckIcon />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
