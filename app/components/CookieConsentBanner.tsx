'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const CONSENT_KEY = 'sentinel_cookie_consent';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;
    const consent = localStorage.getItem(CONSENT_KEY);
    if (consent !== 'accepted' && consent !== 'declined') {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem(CONSENT_KEY, 'declined');
    setVisible(false);
  };

  if (!mounted || !visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6">
      <div className="container-wide mx-auto max-w-4xl">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xl p-6 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <p className="text-slate-700 text-sm md:text-base">
              We use cookies to keep you signed in, remember your preferences, and improve our service.{' '}
              <Link href="/cookies" className="text-sage-600 hover:text-sage-700 font-medium underline underline-offset-2">
                Cookie Policy
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={decline}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={accept}
              className="px-4 py-2.5 rounded-xl bg-sage-600 text-white text-sm font-medium hover:bg-sage-500 transition-colors"
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
