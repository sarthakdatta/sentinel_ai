'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

const ShieldIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

function TeamInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [invite, setInvite] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (token) {
      loadInvite();
    } else {
      setError('Invalid invite link');
      setLoading(false);
    }
  }, [token]);

  const loadInvite = async () => {
    try {
      const res = await api.request(`/api/teams/invites/${token}`);
      setInvite(res.invite);
    } catch (err: any) {
      setError(err.message || 'Invalid or expired invite');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!token) return;

    setAccepting(true);
    setError(null);

    try {
      await api.request(`/api/teams/invites/${token}/accept`, {
        method: 'POST',
      });
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard/team');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to accept invite');
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-sage-500/20 flex items-center justify-center text-sage-400">
            <ShieldIcon />
          </div>

          {success ? (
            <>
              <h1 className="text-2xl font-display font-bold text-white mb-4">
                Welcome to the Team!
              </h1>
              <p className="text-slate-300 mb-6">
                You've successfully joined {invite?.team_name}. Redirecting to your dashboard...
              </p>
              <div className="flex justify-center">
                <LoadingSpinner />
              </div>
            </>
          ) : error ? (
            <>
              <h1 className="text-2xl font-display font-bold text-white mb-4">
                Invalid Invite
              </h1>
              <p className="text-slate-300 mb-6">{error}</p>
              <button
                onClick={() => router.push('/dashboard')}
                className="px-6 py-3 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors"
              >
                Go to Dashboard
              </button>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-display font-bold text-white mb-4">
                Team Invitation
              </h1>
              <p className="text-slate-300 mb-6">
                You've been invited to join <strong className="text-white">{invite?.team_name}</strong> as a <strong className="text-white">{invite?.role}</strong>.
              </p>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6 text-left">
                <div className="text-sm text-slate-400 mb-1">Invited as</div>
                <div className="text-white">{invite?.email}</div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleAccept}
                  disabled={accepting}
                  className="w-full px-6 py-3 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {accepting ? <LoadingSpinner /> : null}
                  Accept Invitation
                </button>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="w-full px-6 py-3 text-slate-400 hover:text-white transition-colors"
                >
                  Decline
                </button>
              </div>

              <p className="text-sm text-slate-500 mt-4">
                Expires {new Date(invite?.expires_at).toLocaleDateString()}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TeamInvitePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    }>
      <TeamInviteContent />
    </Suspense>
  );
}

