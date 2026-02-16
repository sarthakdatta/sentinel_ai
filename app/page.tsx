'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

// Icons as components for cleaner code
const CheckIcon = () => (
  <svg className="w-5 h-5 text-sage-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const ScanIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const LawIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.97zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.97z" />
  </svg>
);

const AlertIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

// Navigation Component
function Navigation() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white/95 backdrop-blur-xl shadow-sm border-b border-slate-100' : 'bg-white/80 backdrop-blur-sm'
    }`}>
      <div className="container-wide">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
              <ShieldIcon />
            </div>
            <span className="font-display text-xl text-slate-900">Sentinel</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">How It Works</a>
            <a href="#pricing" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Pricing</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">FAQ</a>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:inline-flex text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors px-4 py-2">
              Sign In
            </Link>
            <a href="#waitlist" className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-all shadow-sm hover:shadow-md">
              Join Waitlist
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
}

// Demo Video Modal
function DemoVideoModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-sm w-full p-8 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-sage-100 text-sage-600 flex items-center justify-center">
          <PlayIcon />
        </div>
        <h3 className="font-display text-xl text-slate-900 mb-2">Demo video coming soon</h3>
        <p className="text-slate-600 text-sm mb-6">
          We&apos;re working on a walkthrough. Join the waitlist to get early access as soon as spots open.
        </p>
        <button
          onClick={onClose}
          className="w-full px-6 py-3 rounded-xl bg-sage-600 text-white font-medium hover:bg-sage-500 transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

// Hero Section with Direct Scan Input
function HeroSection() {
  const [url, setUrl] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [waitlistMessage, setWaitlistMessage] = useState('');
  const [waitlistError, setWaitlistError] = useState('');

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !email) return;

    setLoading(true);
    setWaitlistError('');
    setWaitlistMessage('');

    try {
      await api.joinWaitlist({
        email,
        website_url: url,
        company_name: companyName,
      });
      setWaitlistMessage("You're on the list — we'll reach out as soon as pre-launch access opens.");
      setCompanyName('');
    } catch (err: any) {
      setWaitlistError(err.message || 'Unable to join waitlist right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative min-h-screen flex items-center bg-white overflow-hidden">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 pattern-dots opacity-[0.02]" />
      
      {/* Minimal Floating Elements */}
      <div className="absolute top-1/4 left-[5%] w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-[5%] w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
      
      <div className="container-wide relative pt-32 pb-20 md:pt-40 md:pb-28">
        <div className="max-w-3xl mx-auto text-center">
          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 border border-red-200 mb-8 animate-fade-in">
            <span className="flex items-center gap-2">
              <span className="text-red-600 font-bold">⚠️</span>
              <span className="text-sm font-semibold text-red-700">Automated ADA + privacy risk checks for SaaS websites</span>
            </span>
          </div>
          
          {/* Headline */}
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl text-slate-900 mb-6 animate-fade-in-up text-balance leading-tight">
            Catch compliance risks on your SaaS website
            <span className="block text-indigo-600">before they become expensive problems</span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10 animate-fade-in-up animation-delay-100 leading-relaxed">
            Sentinel scans your public pages for accessibility and privacy risks, then gives your team clear, technical fix steps.
          </p>
          
          {/* Waitlist Form - The Main CTA */}
          <div id="waitlist" className="max-w-2xl mx-auto mb-8 animate-fade-in-up animation-delay-200">
            <form onSubmit={handleWaitlistSubmit} className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
              <div className="space-y-4">
                <div>
                  <label htmlFor="website-url" className="block text-left text-sm font-medium text-slate-700 mb-2">
                    Website URL
                  </label>
                  <input
                    id="website-url"
                    type="text"
                    placeholder="yourwebsite.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-slate-900 placeholder:text-slate-400"
                    required
                  />
                  <p className="mt-1.5 text-xs text-slate-500 text-left">
                    Enter your website URL (with or without https://)
                  </p>
                </div>
                
                <div>
                  <label htmlFor="waitlist-email" className="block text-left text-sm font-medium text-slate-700 mb-2">
                    Work email
                  </label>
                  <input
                    id="waitlist-email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="company-name" className="block text-left text-sm font-medium text-slate-700 mb-2">
                    Company name <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    placeholder="Acme Inc"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full px-8 py-4 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 active:bg-indigo-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                >
                  {loading ? 'Joining…' : 'Join Waitlist →'}
                </button>

                {waitlistMessage && <p className="text-sm text-emerald-700 text-left">{waitlistMessage}</p>}
                {waitlistError && <p className="text-sm text-red-600 text-left">{waitlistError}</p>}
              </div>
            </form>
          </div>
          
          {/* Trust Signals */}
          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-slate-500 animate-fade-in-up animation-delay-300">
            <span className="flex items-center gap-2">
              <CheckIcon />
              <span className="font-medium">Pre-launch waitlist</span>
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon />
              <span className="font-medium">Priority onboarding</span>
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon />
              <span className="font-medium">Built for SaaS teams</span>
            </span>
          </div>
        </div>
        
        {/* Hero Visual - Risk Dashboard Preview */}
        <div className="mt-20 md:mt-24 relative animate-fade-in-up animation-delay-400">
          <div className="relative max-w-5xl mx-auto">
            {/* Clean Browser Frame */}
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
              {/* Browser Top Bar */}
              <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-400/80" />
                  <div className="w-3 h-3 rounded-full bg-green-400/80" />
                </div>
                <div className="flex-1 flex justify-center">
                  <div className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 text-sm font-mono">
                    sentinel-agency.com/dashboard
                  </div>
                </div>
              </div>
              
              {/* Dashboard Preview - Clean and Focused */}
              <div className="p-8 bg-slate-50/50">
                {/* Risk Score Card */}
                <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-6 mb-6 border border-red-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-red-900 uppercase tracking-wide mb-1">Risk Score</h3>
                      <div className="flex items-baseline gap-3">
                        <span className="text-5xl font-bold text-red-600">68</span>
                        <span className="text-lg font-medium text-red-700">/ 100</span>
                      </div>
                      <p className="text-sm text-red-700 mt-2 font-medium">Prioritized by severity and impact</p>
                    </div>
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-lg">
                      <span className="text-3xl">⚠️</span>
                    </div>
                  </div>
                  <div className="h-3 bg-white/50 rounded-full overflow-hidden">
                    <div className="h-full w-[68%] bg-gradient-to-r from-red-500 to-orange-500 rounded-full" />
                  </div>
                </div>
                
                {/* Category Cards */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center text-lg">
                        ⚖️
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-500">ADA Violations</div>
                        <div className="text-2xl font-bold text-slate-900">12</div>
                      </div>
                    </div>
                    <div className="text-xs text-red-600 font-semibold">High priority</div>
                  </div>
                  
                  <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-lg">
                        🔓
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-500">Privacy Leaks</div>
                        <div className="text-2xl font-bold text-slate-900">8</div>
                      </div>
                    </div>
                    <div className="text-xs text-red-600 font-semibold">Medium priority</div>
                  </div>
                  
                  <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-lg">
                        📋
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-500">Regulatory Gaps</div>
                        <div className="text-2xl font-bold text-slate-900">15</div>
                      </div>
                    </div>
                    <div className="text-xs text-red-600 font-semibold">Medium priority</div>
                  </div>
                </div>
                
                {/* Blurred Details Hint */}
                <div className="mt-6 relative">
                  <div className="bg-white rounded-xl p-6 border border-slate-200">
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-red-600 text-sm font-bold">!</span>
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900 mb-1">Missing Cookie Consent Banner</div>
                        <div className="text-sm text-slate-500 mb-2">GDPR Article 7 • High Risk • Est. $20k-$40k per violation</div>
                        <div className="text-sm text-slate-600 line-clamp-2 blur-sm select-none">
                          Your website collects cookies without explicit user consent. This violates GDPR requirements...
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-xl">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-slate-900 mb-2">🔒 Unlock Full Report</div>
                      <button className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-500 transition-colors shadow-lg">
                        Create free account →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Subtle Glow Effect */}
            <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500/10 via-blue-500/10 to-purple-500/10 rounded-3xl blur-3xl -z-10" />
          </div>
        </div>
      </div>
    </section>
  );
}

// Logos/Trust Section
function LogosSection() {
  const stats = [
    { value: '40+', label: 'Risk signals checked' },
    { value: '2–5 min', label: 'Average scan time' },
    { value: 'Step-by-step', label: 'Fix guidance included' },
  ];

  return (
    <section className="py-16 bg-white border-y border-slate-100">
      <div className="container-wide">
        <p className="text-center text-xs font-semibold text-slate-400 tracking-widest uppercase mb-10">
          Built for SaaS Companies
        </p>
        <div className="flex flex-wrap items-center justify-center gap-16 md:gap-24">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-3xl font-bold text-slate-900 mb-1">{stat.value}</div>
              <div className="text-sm text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Features Section
function FeaturesSection() {
  const features = [
    {
      icon: <ScanIcon />,
      title: 'Automated Lawsuit-Risk Detection',
      description: 'Scan for ADA violations, GDPR privacy leaks, and regulatory gaps that trigger lawsuits. Get estimated liability costs for each risk.',
    },
    {
      icon: <LawIcon />,
      title: 'Risk Prioritization That Engineers Can Use',
      description: 'Every finding includes severity, affected pages, and exact remediation guidance so your team can ship fixes quickly.',
    },
    {
      icon: <AlertIcon />,
      title: 'Continuous Monitoring',
      description: 'Run recurring scans as pages change. Get alerts when new accessibility, consent, or policy risks appear.',
    },
    {
      icon: <ShieldIcon />,
      title: 'Fix-First Workflows',
      description: 'Every issue includes plain-English + technical fix instructions, so PMs and engineers can resolve blockers fast.',
    },
  ];

  return (
    <section id="features" className="section bg-slate-50">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-sm font-semibold text-indigo-600 mb-4">
            Why SaaS Companies Choose Sentinel
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-slate-900 mb-6 text-balance">
            Find and fix website compliance risks faster
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed">
            Built for SaaS founders and product teams who want practical risk visibility without compliance theater.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl p-8 border border-slate-200 hover:border-indigo-200 hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                {feature.icon}
              </div>
              <h3 className="font-display text-xl text-slate-900 mb-3">
                {feature.title}
              </h3>
              <p className="text-slate-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// How It Works Section
function HowItWorksSection() {
  const steps = [
    {
      number: '01',
      title: 'Scan Your Site',
      description: 'Enter your URL. We scan for 40+ types of lawsuit risks across ADA, GDPR, CCPA, and more.',
      icon: '🔍',
    },
    {
      number: '02',
      title: 'See Your Liability',
      description: 'Get a clear risk score and a prioritized list of findings with affected pages.',
      icon: '⚖️',
    },
    {
      number: '03',
      title: 'Fix Before Lawyers Call',
      description: 'Developer-friendly fix instructions for each risk. Most can be fixed by your team in one sprint.',
      icon: '✅',
    },
  ];

  return (
    <section id="how-it-works" className="section bg-white">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-sm font-semibold text-indigo-600 mb-4">
            How It Works
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-slate-900 mb-6 text-balance">
            From URL to action plan in minutes
          </h2>
          <p className="text-lg text-slate-600">
            See what needs fixing, where, and why
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-[60%] w-full h-0.5 bg-gradient-to-r from-indigo-200 to-transparent" />
              )}
              
              <div className="relative z-10 text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-indigo-50 flex items-center justify-center text-4xl">
                  {step.icon}
                </div>
                <div className="text-sm font-bold text-indigo-600 mb-2 tracking-wide">STEP {step.number}</div>
                <h3 className="font-display text-xl text-slate-900 mb-3">{step.title}</h3>
                <p className="text-slate-600 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="text-center mt-16">
          <Link href="#waitlist" className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-500 transition-all shadow-lg hover:shadow-xl">
            Join the Waitlist
            <ArrowRightIcon />
          </Link>
          <p className="mt-4 text-sm text-slate-500">Pre-launch access • Waitlist open • Built for SaaS</p>
        </div>
      </div>
    </section>
  );
}

// Social Proof Section
/*
function SocialProofSection() {
  const stats = [
    { value: '10,000+', label: 'Websites Scanned' },
    { value: '98%', label: 'Issue Detection Rate' },
    { value: '< 3 min', label: 'Average Scan Time' },
    { value: '$50k+', label: 'Potential Fines Avoided' },
  ];

  const testimonials = [
    {
      quote: "Sentinel caught a GDPR cookie consent issue that our dev team missed. Saved us from a potential €20M fine situation.",
      author: "Sarah Chen",
      role: "CTO, TechFlow",
    },
    {
      quote: "We run scans monthly now. It's peace of mind knowing our accessibility compliance is being monitored automatically.",
      author: "Marcus Johnson",
      role: "Operations Lead, RetailPlus",
    },
    {
      quote: "As an agency, we scan client sites before launch. Sentinel has become a non-negotiable part of our QA process.",
      author: "Elena Rodriguez",
      role: "Founder, Digital Harbor",
    },
  ];

  return (
    <section className="section bg-slate-900 text-white overflow-hidden relative">

      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0 pattern-grid" style={{ backgroundSize: '64px 64px' }} />
      </div>
      
      <div className="container-wide relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-20">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="font-display text-4xl md:text-5xl text-sage-400 mb-2">{stat.value}</div>
              <div className="text-slate-400">{stat.label}</div>
            </div>
          ))}
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 border border-slate-700/50"
            >
              <blockquote className="text-lg text-slate-300 mb-6 leading-relaxed">
                "{testimonial.quote}"
              </blockquote>
              <div>
                <div className="font-medium text-white">{testimonial.author}</div>
                <div className="text-sm text-slate-400">{testimonial.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

*/
// Pricing Section
function PricingSection() {
  const [annual, setAnnual] = useState(true);

  const plans = [
    {
      name: 'Basic',
      price: { monthly: 29, annual: 290 },
      description: 'For early-stage SaaS',
      features: [
        '2 scans per month',
        'Up to 50 pages scanned',
        'ADA/WCAG violation detection',
        'Lawsuit-risk score dashboard',
        'Estimated liability costs',
      ],
      cta: 'Get Started',
      highlighted: false,
    },
    {
      name: 'Pro',
      price: { monthly: 79, annual: 790 },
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
  ];

  return (
    <section id="pricing" className="section bg-slate-50">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-sm font-semibold text-indigo-600 mb-4">
            Pricing
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-slate-900 mb-6 text-balance">
            Simple pricing for continuous risk monitoring
          </h2>
          <p className="text-lg text-slate-600 mb-8">
            Start free, then upgrade for recurring scans and team workflows.
          </p>
          
          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-2 p-1 bg-white rounded-full border border-slate-200 shadow-sm">
            <button
              onClick={() => setAnnual(false)}
              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                !annual ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                annual ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual
              <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                annual ? 'bg-white/20 text-white' : 'bg-green-100 text-green-700'
              }`}>
                Save 17%
              </span>
            </button>
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-12">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative rounded-2xl ${
                plan.highlighted
                  ? 'bg-indigo-600 text-white ring-2 ring-indigo-500 shadow-xl scale-[1.05] md:scale-110'
                  : 'bg-white border border-slate-200'
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="px-4 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-full shadow-lg uppercase tracking-wide">
                    Most Popular
                  </span>
                </div>
              )}
              
              <div className="p-8">
                <h3 className={`font-display text-2xl mb-2 ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                  {plan.name}
                </h3>
                <p className={`text-sm mb-6 ${plan.highlighted ? 'text-indigo-100' : 'text-slate-600'}`}>
                  {plan.description}
                </p>
                
                <div className="mb-6">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className={`text-5xl font-bold ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                      ${annual ? Math.floor(plan.price.annual / 12) : plan.price.monthly}
                    </span>
                    <span className={`text-lg ${plan.highlighted ? 'text-indigo-100' : 'text-slate-500'}`}>
                      /month
                    </span>
                  </div>
                  {annual && plan.price.annual > 0 && (
                    <div className={`text-sm ${plan.highlighted ? 'text-indigo-200' : 'text-slate-500'}`}>
                      ${plan.price.annual.toFixed(2)} billed annually
                    </div>
                  )}
                </div>
                
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, fIndex) => (
                    <li key={fIndex} className="flex items-start gap-3">
                      <svg className={`w-5 h-5 flex-shrink-0 mt-0.5 ${plan.highlighted ? 'text-indigo-200' : 'text-indigo-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span className={`text-sm ${plan.highlighted ? 'text-indigo-50' : 'text-slate-600'}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
                
                <Link
                  href="#waitlist"
                  className={`block w-full text-center py-3.5 rounded-xl font-semibold transition-all ${
                    plan.highlighted
                      ? 'bg-white text-indigo-600 hover:bg-indigo-50 shadow-lg'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
        
        {/* Free Scan Callout */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-8 border border-indigo-100 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white shadow-lg flex items-center justify-center text-3xl">
              🎯
            </div>
            <h3 className="font-display text-2xl text-slate-900 mb-3">
              See your lawsuit risks for free
            </h3>
            <p className="text-slate-600 mb-6 max-w-2xl mx-auto">
              Run a one-time scan and get a practical list of what to fix first.
            </p>
            <Link
              href="#waitlist"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-500 transition-all shadow-lg"
            >
              Join Waitlist →
            </Link>
          </div>
        </div>
        
        {/* Enterprise CTA */}
        <div className="text-center">
          <div className="inline-flex items-center gap-4 px-8 py-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center text-2xl">
              🏢
            </div>
            <div className="text-left">
              <p className="font-semibold text-slate-900">Need Enterprise?</p>
              <p className="text-sm text-slate-500">Unlimited scans, custom frequency, API access</p>
            </div>
            <a href="mailto:support@sentinel-agency.com" className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors">
              Contact Sales
            </a>
          </div>
        </div>

        {/* Pricing Disclaimer */}
        <p className="mt-8 text-center text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">
          Sentinel provides automated risk scanning and remediation guidance. We are not a law firm and do not provide legal advice. 
          <Link href="/disclaimer" className="text-indigo-600 hover:underline ml-1">Read full disclaimer</Link>.
        </p>
      </div>
    </section>
  );
}

// FAQ Section
function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'How is Sentinel different from a checklist?',
      answer: 'Checklists are static. Sentinel scans your real pages, finds concrete issues, and gives prioritized fixes your team can execute.',
    },
    {
      question: 'What kinds of risks do you detect?',
      answer: 'Accessibility issues (WCAG/ADA signals), cookie/consent gaps, privacy-policy mismatches, and common GDPR/CCPA risk patterns.',
    },
    {
      question: 'Do you provide legal advice?',
      answer: 'No. Sentinel surfaces technical and policy risk indicators to help your team prioritize fixes. For legal interpretation, consult qualified counsel.',
    },
    {
      question: 'How fast are scans?',
      answer: 'Most SaaS sites scan in 2–5 minutes. Larger sites can take longer depending on page count and complexity.',
    },
    {
      question: 'What happens after a scan?',
      answer: 'You get a risk score, issue list, and remediation steps. Paid plans unlock recurring scans, alerts, and team features.',
    },
    {
      question: 'Who is Sentinel for?',
      answer: 'SaaS founders, product teams, agencies, and growth teams that need practical risk visibility without heavyweight compliance tooling.',
    },
  ];

  return (
    <section id="faq" className="section bg-white">
      <div className="container-narrow">
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-sm font-semibold text-indigo-600 mb-4">
            FAQ
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-slate-900 mb-4 text-balance">
            Common questions
          </h2>
          <p className="text-lg text-slate-600">
            Everything you need to know about Sentinel
          </p>
        </div>
        
        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-indigo-200 transition-colors"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
              >
                <span className="font-semibold text-slate-900 pr-8">{faq.question}</span>
                <svg
                  className={`w-5 h-5 text-indigo-600 transition-transform flex-shrink-0 ${
                    openIndex === index ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {openIndex === index && (
                <div className="px-6 pb-6 border-t border-slate-100">
                  <p className="text-slate-600 leading-relaxed pt-4">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <p className="text-slate-600 mb-4">Need help evaluating your site?</p>
          <a
            href="mailto:support@sentinel-agency.com"
            className="inline-flex items-center gap-2 text-indigo-600 font-semibold hover:text-indigo-500 transition-colors"
          >
            Contact our team →
          </a>
        </div>
      </div>
    </section>
  );
}

// Final CTA Section
function FinalCTASection() {
  return (
    <section className="section bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-700 text-white relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl" />
      </div>
      
      <div className="container-narrow relative text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-8">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-sm font-medium">Fast setup • No credit card required</span>
        </div>
        
        <h2 className="font-display text-4xl md:text-5xl lg:text-6xl mb-6 text-balance">
          Ship safer releases with less compliance guesswork
        </h2>
        <p className="text-xl text-indigo-100 mb-10 max-w-2xl mx-auto leading-relaxed">
          Join the waitlist to get a prioritized remediation plan as soon as pre-launch access opens.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="#waitlist" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-indigo-600 font-semibold rounded-xl hover:bg-indigo-50 transition-all shadow-xl hover:shadow-2xl">
            Run Free Risk Scan
            <ArrowRightIcon />
          </Link>
          <Link href="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-xl hover:bg-white/20 transition-all border border-white/20">
            Sign In
          </Link>
        </div>
        <p className="mt-6 text-sm text-indigo-200">Pre-launch waitlist • Early access invites • Built for SaaS</p>
      </div>
    </section>
  );
}

// Footer
function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 py-16 border-t border-slate-900">
      <div className="container-wide">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-xl text-white">Sentinel</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Risk monitoring for SaaS websites. Scan, prioritize, and fix accessibility + privacy issues faster.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Product</h4>
            <ul className="space-y-3 text-sm">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
              <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              <li><Link href="#waitlist" className="hover:text-white transition-colors">Join Waitlist</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Legal</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
              <li><Link href="/disclaimer" className="hover:text-white transition-colors">Disclaimer</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Contact</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a href="mailto:support@sentinel-agency.com" className="hover:text-white transition-colors">
                  support@sentinel-agency.com
                </a>
              </li>
              <li>
                <a href="https://x.com" className="hover:text-white transition-colors">X / Twitter</a>
              </li>
              <li>
                <a href="https://www.linkedin.com" className="hover:text-white transition-colors">LinkedIn</a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="pt-8 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Sentinel. All rights reserved.
          </p>
          <p className="text-xs text-slate-600 max-w-lg text-center md:text-right leading-relaxed">
            Sentinel provides automated risk indicators for informational purposes only. We are not a law firm and do not provide legal advice. 
            <Link href="/disclaimer" className="text-slate-500 hover:text-white underline ml-1">Full disclaimer</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

// Main Page Component
export default function Home() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <HeroSection />
      <LogosSection />
      <FeaturesSection />
      <HowItWorksSection />
      {/* <SocialProofSection /> */}
      <PricingSection />
      <FAQSection />
      <FinalCTASection />
      <Footer />
    </div>
  );
}
