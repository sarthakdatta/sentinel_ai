'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

// Icons
const WebhookIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

interface Webhook {
  id: string;
  name: string;
  type: 'slack' | 'discord' | 'generic';
  url: string;
  events: string[];
  enabled: boolean;
  failure_count: number;
  last_triggered_at: string | null;
}

const EVENT_OPTIONS = [
  { value: 'scan_complete', label: 'Scan Complete', desc: 'When a scan finishes' },
  { value: 'risk_increase', label: 'Risk Increase', desc: 'When risk score goes up' },
  { value: 'new_violation', label: 'New Violation', desc: 'When new issues are found' },
  { value: 'risk_decrease', label: 'Risk Decrease', desc: 'When risk score improves' },
];

const WEBHOOK_TYPES = [
  { value: 'slack', label: 'Slack', icon: '💬' },
  { value: 'discord', label: 'Discord', icon: '🎮' },
  { value: 'generic', label: 'Generic/Custom', icon: '🔗' },
];

export default function WebhooksPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; success: boolean } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'slack' as 'slack' | 'discord' | 'generic',
    url: '',
    events: ['scan_complete', 'risk_increase'],
  });

  useEffect(() => {
    loadWebhooks();
  }, []);

  const loadWebhooks = async () => {
    try {
      setLoading(true);
      const res = await api.request('/api/webhooks');
      setWebhooks(res.webhooks || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.name || !formData.url || formData.events.length === 0) {
      setError('Please fill in all required fields');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      await api.request('/api/webhooks', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      
      setShowCreateModal(false);
      setFormData({
        name: '',
        type: 'slack',
        url: '',
        events: ['scan_complete', 'risk_increase'],
      });
      loadWebhooks();
    } catch (err: any) {
      setError(err.message || 'Failed to create webhook');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return;

    try {
      await api.request(`/api/webhooks/${id}`, { method: 'DELETE' });
      loadWebhooks();
    } catch (err: any) {
      setError(err.message || 'Failed to delete webhook');
    }
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    setTestResult(null);

    try {
      const res = await api.request(`/api/webhooks/${id}/test`, { method: 'POST' });
      setTestResult({ id, success: res.success });
    } catch (err: any) {
      setTestResult({ id, success: false });
    } finally {
      setTesting(null);
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    try {
      await api.request(`/api/webhooks/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled: !enabled }),
      });
      loadWebhooks();
    } catch (err: any) {
      setError(err.message || 'Failed to update webhook');
    }
  };

  const toggleEvent = (event: string) => {
    setFormData(prev => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...prev.events, event],
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/dashboard/settings" className="text-sm text-sage-500 hover:text-sage-400 mb-2 block">
              ← Back to Settings
            </Link>
            <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white">
              Webhooks
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Get notified in Slack, Discord, or custom endpoints when compliance events occur
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors"
          >
            <PlusIcon />
            Add Webhook
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400">
            {error}
            <button onClick={() => setError(null)} className="float-right">×</button>
          </div>
        )}

        {/* Webhooks List */}
        {webhooks.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
              <WebhookIcon />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No webhooks configured
            </h2>
            <p className="text-slate-500 mb-6">
              Set up webhooks to get notified in Slack, Discord, or your custom endpoints.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-2 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors"
            >
              Create Your First Webhook
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {webhooks.map((webhook) => (
              <div
                key={webhook.id}
                className={`bg-white dark:bg-slate-800 rounded-xl border ${
                  webhook.enabled 
                    ? 'border-slate-200 dark:border-slate-700' 
                    : 'border-red-200 dark:border-red-800 opacity-60'
                } p-6`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                      webhook.type === 'slack' 
                        ? 'bg-purple-100 dark:bg-purple-900/30' 
                        : webhook.type === 'discord'
                        ? 'bg-indigo-100 dark:bg-indigo-900/30'
                        : 'bg-slate-100 dark:bg-slate-700'
                    }`}>
                      {webhook.type === 'slack' ? '💬' : webhook.type === 'discord' ? '🎮' : '🔗'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {webhook.name}
                        </h3>
                        {!webhook.enabled && (
                          <span className="px-2 py-0.5 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 rounded-full">
                            Disabled
                          </span>
                        )}
                        {webhook.failure_count >= 5 && (
                          <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 rounded-full">
                            {webhook.failure_count} failures
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {webhook.type.charAt(0).toUpperCase() + webhook.type.slice(1)} • {webhook.url.substring(0, 50)}...
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {webhook.events.map(event => (
                          <span
                            key={event}
                            className="px-2 py-0.5 text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full"
                          >
                            {event.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {testResult?.id === webhook.id && (
                      <span className={`flex items-center gap-1 text-sm ${
                        testResult.success ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {testResult.success ? <CheckIcon /> : <XIcon />}
                        {testResult.success ? 'Sent!' : 'Failed'}
                      </span>
                    )}
                    <button
                      onClick={() => handleTest(webhook.id)}
                      disabled={testing === webhook.id}
                      className="p-2 text-slate-400 hover:text-sage-500 transition-colors disabled:opacity-50"
                      title="Send test"
                    >
                      {testing === webhook.id ? <LoadingSpinner /> : <PlayIcon />}
                    </button>
                    <button
                      onClick={() => handleToggle(webhook.id, webhook.enabled)}
                      className={`p-2 transition-colors ${
                        webhook.enabled ? 'text-green-500' : 'text-slate-400 hover:text-green-500'
                      }`}
                      title={webhook.enabled ? 'Disable' : 'Enable'}
                    >
                      {webhook.enabled ? <CheckIcon /> : <XIcon />}
                    </button>
                    <button
                      onClick={() => handleDelete(webhook.id)}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Help Text */}
        <div className="mt-8 p-4 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <h3 className="font-medium text-slate-900 dark:text-white mb-2">Webhook Setup Guides</h3>
          <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
            <li>• <strong>Slack:</strong> Create an Incoming Webhook in your Slack workspace settings</li>
            <li>• <strong>Discord:</strong> Create a Webhook URL in your Discord channel settings</li>
            <li>• <strong>Generic:</strong> Use any HTTP endpoint that accepts POST requests with JSON</li>
          </ul>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-6">
              Create Webhook
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="My Slack Webhook"
                  className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {WEBHOOK_TYPES.map(type => (
                    <button
                      key={type.value}
                      onClick={() => setFormData(prev => ({ ...prev, type: type.value as any }))}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        formData.type === type.value
                          ? 'border-sage-500 bg-sage-500/10'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className="text-2xl">{type.icon}</span>
                      <div className="text-sm font-medium text-slate-900 dark:text-white mt-1">
                        {type.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Webhook URL
                </label>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                  placeholder={
                    formData.type === 'slack' 
                      ? 'https://hooks.slack.com/services/...'
                      : formData.type === 'discord'
                      ? 'https://discord.com/api/webhooks/...'
                      : 'https://your-endpoint.com/webhook'
                  }
                  className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Events to trigger
                </label>
                <div className="space-y-2">
                  {EVENT_OPTIONS.map(event => (
                    <button
                      key={event.value}
                      onClick={() => toggleEvent(event.value)}
                      className={`w-full p-3 rounded-xl border text-left transition-all ${
                        formData.events.includes(event.value)
                          ? 'border-sage-500 bg-sage-500/10'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-slate-900 dark:text-white">{event.label}</div>
                          <div className="text-sm text-slate-500">{event.desc}</div>
                        </div>
                        {formData.events.includes(event.value) && (
                          <CheckIcon />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || !formData.name || !formData.url || formData.events.length === 0}
                className="px-6 py-2 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {creating ? <LoadingSpinner /> : null}
                Create Webhook
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}





