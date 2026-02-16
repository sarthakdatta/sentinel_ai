'use client';

import Link from 'next/link';

const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center">
        <div className="w-12 h-12 mx-auto rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center mb-4">
          <ShieldIcon />
        </div>
        <h1 className="font-display text-3xl text-slate-900 mb-3">Pre-launch access is invite-only</h1>
        <p className="text-slate-600 mb-6">
          Sentinel is currently in pre-launch. New signups are paused while we onboard early teams from the waitlist.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/#waitlist" className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition-colors">
            Join the waitlist
          </Link>
          <Link href="/login" className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
