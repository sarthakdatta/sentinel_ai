'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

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
      scrolled ? 'bg-white/80 backdrop-blur-xl shadow-soft' : 'bg-transparent'
    }`}>
      <div className="container-wide">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center">
              <ShieldIcon />
            </div>
            <span className="font-display text-xl text-slate-900">Sentinel</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="nav-link">Features</a>
            <a href="#how-it-works" className="nav-link">How It Works</a>
            <a href="#pricing" className="nav-link">Pricing</a>
            <a href="#faq" className="nav-link">FAQ</a>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">Sign In</Link>
            <Link href="/register" className="btn-primary btn-sm">
              Start Free Scan
            </Link>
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
          We&apos;re working on a walkthrough. Check back later or start a free scan to explore.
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

// Hero Section
function HeroSection() {
  const [url, setUrl] = useState('');
  const [showDemoModal, setShowDemoModal] = useState(false);

  return (
    <section className="relative min-h-screen flex items-center gradient-hero overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 pattern-dots opacity-50" />
      
      {/* Floating Elements */}
      <div className="absolute top-1/4 left-[10%] w-64 h-64 bg-sage-500/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-1/4 right-[10%] w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-float animation-delay-300" />
      
      <div className="container-wide relative pt-24 pb-16 md:pt-32 md:pb-24">
        <div className="max-w-4xl mx-auto text-center">
          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-sm border border-slate-200/60 mb-8 animate-fade-in">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sage-500 animate-pulse" />
              <span className="text-sm font-medium text-slate-600">500+ websites scanned this week</span>
            </span>
          </div>
          
          {/* Headline */}
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-slate-900 mb-6 animate-fade-in-up text-balance">
            Know Your Legal Risk
            <span className="block text-sage-600">Before the Lawsuit Does</span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto mb-10 animate-fade-in-up animation-delay-100">
            Sentinel scans your website for GDPR, ADA, CalOPPA and privacy compliance issues. 
            Get actionable insights in minutes, not months.
          </p>
          
          {/* CTA Section */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8 animate-fade-in-up animation-delay-200">
            <Link href="/register" className="btn-primary btn-lg group w-full sm:w-auto">
              Start Your Free Scan
              <ArrowRightIcon />
            </Link>
            <button
              type="button"
              onClick={() => setShowDemoModal(true)}
              className="btn-outline btn-lg group w-full sm:w-auto"
            >
              <PlayIcon />
              Watch Demo
            </button>
            <DemoVideoModal isOpen={showDemoModal} onClose={() => setShowDemoModal(false)} />
          </div>
          
          {/* Trust Signals */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500 animate-fade-in-up animation-delay-300">
            <span className="flex items-center gap-2">
              <CheckIcon />
              No credit card required
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon />
              Results in 2 minutes
            </span>
            <span className="flex items-center gap-2">
              <CheckIcon />
              Covers US & EU laws
            </span>
          </div>
        </div>
        
        {/* Hero Visual - Mockup */}
        <div className="mt-16 md:mt-20 relative animate-fade-in-up animation-delay-400">
          <div className="relative max-w-5xl mx-auto">
            {/* Browser Frame */}
            <div className="bg-slate-900 rounded-2xl shadow-2xl overflow-hidden">
              {/* Browser Top Bar */}
              <div className="flex items-center gap-2 px-4 py-3 bg-slate-800 border-b border-slate-700">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-green-400" />
                </div>
                <div className="flex-1 flex justify-center">
                  <div className="px-4 py-1 rounded-md bg-slate-700/50 text-slate-400 text-sm font-mono">
                    sentinel.ai/dashboard
                  </div>
                </div>
              </div>
              
              {/* Dashboard Preview */}
              <div className="p-6 bg-slate-50">
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-sm text-slate-500 mb-1">Risk Score</div>
                    <div className="text-3xl font-bold text-amber-600">24</div>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-sm text-slate-500 mb-1">Risk Level</div>
                    <div className="text-2xl font-bold text-amber-600">Moderate</div>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-sm text-slate-500 mb-1">Findings</div>
                    <div className="text-3xl font-bold text-slate-900">12</div>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-sm text-slate-500 mb-1">Laws Checked</div>
                    <div className="text-3xl font-bold text-slate-900">5</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 bg-white rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                        <span className="text-red-600 text-sm font-bold">!</span>
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">Missing Cookie Consent</div>
                        <div className="text-sm text-slate-500">GDPR • High Risk</div>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full w-3/4 bg-gradient-to-r from-amber-500 to-red-500 rounded-full" />
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="text-sm text-slate-500 mb-2">Applicable Laws</div>
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium">GDPR</span>
                      <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium">ADA</span>
                      <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium">CalOPPA</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Glow Effect */}
            <div className="absolute -inset-4 bg-gradient-to-r from-sage-500/20 via-transparent to-amber-500/20 rounded-3xl blur-2xl -z-10" />
          </div>
        </div>
      </div>
    </section>
  );
}

// Logos/Trust Section
function LogosSection() {
  const laws = [
    { name: 'GDPR', desc: 'EU Privacy' },
    { name: 'ADA', desc: 'Accessibility' },
    { name: 'CalOPPA', desc: 'California' },
    { name: 'CCPA', desc: 'California' },
    { name: 'COPPA', desc: 'Children\'s Privacy' },
  ];

  return (
    <section className="py-16 bg-white border-y border-slate-100">
      <div className="container-wide">
        <p className="text-center text-sm font-medium text-slate-500 mb-8">
          COMPLIANCE FRAMEWORKS WE CHECK
        </p>
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
          {laws.map((law) => (
            <div key={law.name} className="text-center group">
              <div className="text-2xl font-display text-slate-400 group-hover:text-sage-600 transition-colors">
                {law.name}
              </div>
              <div className="text-xs text-slate-400 mt-1">{law.desc}</div>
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
      title: 'Intelligent Scanning',
      description: 'Our crawler analyzes your homepage, privacy policy, forms, cookies, and scripts to identify potential legal risks.',
    },
    {
      icon: <LawIcon />,
      title: 'Law-Mapped Findings',
      description: 'Every issue is linked to specific legal requirements—GDPR Article 7, ADA Section 508, CalOPPA—not generic checklists.',
    },
    {
      icon: <AlertIcon />,
      title: 'Continuous Monitoring',
      description: 'Set up automated scans and get instant alerts when new compliance risks are detected on your website.',
    },
    {
      icon: <ShieldIcon />,
      title: 'Remediation Guidance',
      description: 'Clear, actionable steps to fix each issue. Know exactly what to change and why it matters legally.',
    },
  ];

  return (
    <section id="features" className="section bg-slate-50">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-sm font-semibold text-sage-600 tracking-wide uppercase mb-4 block">
            Features
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-slate-900 mb-6 text-balance">
            Everything you need to stay compliant
          </h2>
          <p className="text-lg text-slate-600">
            From scanning to remediation, Sentinel gives you complete visibility into your website's legal risk profile.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="card-hover p-8 group"
            >
              <div className="w-12 h-12 rounded-xl bg-sage-100 text-sage-600 flex items-center justify-center mb-6 group-hover:bg-sage-500 group-hover:text-white transition-colors">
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
      title: 'Enter Your URL',
      description: 'Simply paste your website URL. No code installation or technical setup required.',
    },
    {
      number: '02',
      title: 'We Scan Everything',
      description: 'Our engine crawls your pages, analyzes cookies, scripts, forms, and accessibility features.',
    },
    {
      number: '03',
      title: 'Get Your Report',
      description: 'Receive a detailed breakdown of findings, risk scores, and specific remediation steps.',
    },
  ];

  return (
    <section id="how-it-works" className="section bg-white">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-sm font-semibold text-sage-600 tracking-wide uppercase mb-4 block">
            How It Works
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-slate-900 mb-6">
            Three steps to compliance clarity
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-8 left-[60%] w-full h-0.5 bg-gradient-to-r from-sage-300 to-transparent" />
              )}
              
              <div className="relative z-10">
                <div className="text-5xl font-display text-sage-200 mb-4">{step.number}</div>
                <h3 className="font-display text-xl text-slate-900 mb-3">{step.title}</h3>
                <p className="text-slate-600">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="text-center mt-12">
          <Link href="/register" className="btn-primary btn-lg">
            Start Your Free Scan
            <ArrowRightIcon />
          </Link>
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
      price: { monthly: 29.99, annual: 299.90 },
      description: 'Entry-level ADA risk protection',
      features: [
        '2 scans per month',
        'Up to 50 pages per scan',
        'ADA risk detection',
        'Critical pages scanned',
        'Risk score dashboard',
      ],
      cta: 'Get Basic',
      highlighted: false,
      color: 'green',
    },
    {
      name: 'Pro',
      price: { monthly: 79.99, annual: 799.90 },
      description: 'Full compliance monitoring for real businesses',
      features: [
        '4 scans per month (weekly)',
        'Up to 200 pages per scan',
        'ADA + Privacy risk detection',
        'Jurisdiction law mapping',
        'Risk score trends',
        'PDF reports & email alerts',
      ],
      cta: 'Get Pro',
      highlighted: true,
      color: 'blue',
    },
    {
      name: 'Agency',
      price: { monthly: 199, annual: 1990 },
      description: 'Compliance infrastructure for multiple clients',
      features: [
        '10 scans per month',
        'Up to 500 pages per site',
        'Up to 10 websites',
        'ADA + Privacy scans',
        'Client-ready reports',
        'Team access & alerts',
      ],
      cta: 'Get Agency',
      highlighted: false,
      color: 'purple',
    },
  ];

  return (
    <section id="pricing" className="section bg-slate-50">
      <div className="container-wide">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-sm font-semibold text-sage-600 tracking-wide uppercase mb-4 block">
            Pricing
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-slate-900 mb-6">
            Simple, transparent pricing
          </h2>
          <p className="text-lg text-slate-600 mb-8">
            Start free, upgrade when you need more. No hidden fees.
          </p>
          
          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-4 p-1.5 bg-white rounded-full border border-slate-200">
            <button
              onClick={() => setAnnual(false)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                !annual ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                annual ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                annual ? 'bg-sage-500 text-white' : 'bg-sage-100 text-sage-700'
              }`}>
                Save 17%
              </span>
            </button>
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative rounded-2xl ${
                plan.highlighted
                  ? 'bg-slate-900 text-white ring-2 ring-sage-500 scale-105'
                  : 'bg-white border border-slate-200'
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="px-4 py-1.5 bg-sage-500 text-white text-sm font-medium rounded-full">
                    Most Popular
                  </span>
                </div>
              )}
              
              <div className="p-8">
                <h3 className={`font-display text-xl mb-2 ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                  {plan.name}
                </h3>
                <p className={`text-sm mb-6 ${plan.highlighted ? 'text-slate-400' : 'text-slate-600'}`}>
                  {plan.description}
                </p>
                
                <div className="mb-6">
                  <span className={`text-4xl font-display ${plan.highlighted ? 'text-white' : 'text-slate-900'}`}>
                    ${annual ? Math.floor(plan.price.annual / 12) : plan.price.monthly}
                  </span>
                  <span className={plan.highlighted ? 'text-slate-400' : 'text-slate-500'}>
                    /month
                  </span>
                  {annual && plan.price.annual > 0 && (
                    <div className={`text-sm mt-1 ${plan.highlighted ? 'text-sage-400' : 'text-sage-600'}`}>
                      Billed annually (${plan.price.annual.toFixed(2)}/year)
                    </div>
                  )}
                </div>
                
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, fIndex) => (
                    <li key={fIndex} className="flex items-start gap-3">
                      <CheckIcon />
                      <span className={`text-sm ${plan.highlighted ? 'text-slate-300' : 'text-slate-600'}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
                
                <Link
                  href="/register"
                  className={`block w-full text-center py-3 rounded-xl font-medium transition-all ${
                    plan.highlighted
                      ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-white hover:from-amber-400 hover:to-amber-500 shadow-lg'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </div>
          ))}
        </div>
        
        {/* Enterprise CTA */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-3 px-6 py-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <span className="text-lg">🏢</span>
            </div>
            <div className="text-left">
              <p className="font-medium text-slate-900">Need Enterprise?</p>
              <p className="text-sm text-slate-500">Unlimited pages, custom frequency, API access</p>
            </div>
            <a href="mailto:sentinelservice00@gmail.com" className="ml-4 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
              Contact Us
            </a>
          </div>
        </div>

        {/* Pricing Disclaimer */}
        <p className="mt-8 text-center text-xs text-slate-500 max-w-2xl mx-auto">
          All plans include automated risk scanning only. Sentinel.ai does not provide legal advice, legal services, 
          or guarantee compliance with any law. <Link href="/disclaimer" className="text-sage-600 hover:underline">Read our full disclaimer</Link>.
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
      question: 'Is Sentinel a replacement for legal advice?',
      answer: 'No. Sentinel provides automated risk indicators for informational purposes only. It identifies potential compliance issues based on observable signals but does not constitute legal advice. We recommend consulting with a qualified attorney for legal matters.',
    },
    {
      question: 'What laws and regulations does Sentinel check?',
      answer: 'Currently, Sentinel checks for GDPR (EU), CalOPPA (California), ADA/WCAG accessibility requirements, ePrivacy cookie rules, and COPPA indicators. We\'re continuously expanding our coverage.',
    },
    {
      question: 'How long does a scan take?',
      answer: 'Most scans complete within 2-3 minutes. Larger websites with more pages may take slightly longer. You\'ll receive a notification when your scan is complete.',
    },
    {
      question: 'Can I scan competitor websites?',
      answer: 'You can scan any publicly accessible website. However, our terms of service require that you only use scan results responsibly and ethically. We don\'t encourage using scans for competitive intelligence gathering.',
    },
    {
      question: 'What happens when I hit my scan limit?',
      answer: 'You\'ll be notified when approaching your limit. You can upgrade your plan anytime to get more scans. Unused scans don\'t roll over to the next month.',
    },
    {
      question: 'Do you offer refunds?',
      answer: 'Yes, we offer a 14-day money-back guarantee on all paid plans. If you\'re not satisfied, contact our support team for a full refund.',
    },
  ];

  return (
    <section id="faq" className="section bg-white">
      <div className="container-narrow">
        <div className="text-center mb-12">
          <span className="text-sm font-semibold text-sage-600 tracking-wide uppercase mb-4 block">
            FAQ
          </span>
          <h2 className="font-display text-3xl md:text-4xl text-slate-900">
            Common questions
          </h2>
        </div>
        
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="border border-slate-200 rounded-xl overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
              >
                <span className="font-medium text-slate-900">{faq.question}</span>
                <svg
                  className={`w-5 h-5 text-slate-500 transition-transform ${
                    openIndex === index ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {openIndex === index && (
                <div className="px-6 pb-6">
                  <p className="text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Final CTA Section
function FinalCTASection() {
  return (
    <section className="section bg-slate-900 text-white relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-sage-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl" />
      </div>
      
      <div className="container-narrow relative text-center">
        <h2 className="font-display text-3xl md:text-4xl lg:text-5xl mb-6 text-balance">
          Don't wait for a lawsuit to discover your compliance gaps
        </h2>
        <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
          Join thousands of businesses that use Sentinel to proactively manage their legal risk.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register" className="btn-primary btn-lg">
            Start Your Free Scan
            <ArrowRightIcon />
          </Link>
          <Link href="/login" className="btn-ghost text-white hover:bg-white/10">
            Sign in to existing account
          </Link>
        </div>
      </div>
    </section>
  );
}

// Footer
function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 py-16">
      <div className="container-wide">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-xl text-white">Sentinel</span>
            </div>
            <p className="text-sm leading-relaxed">
              Automated legal and accessibility risk intelligence for websites.
            </p>
          </div>
          
          <div>
            <h4 className="font-medium text-white mb-4">Product</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
              <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium text-white mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
              <li><Link href="/disclaimer" className="hover:text-white transition-colors">Disclaimer</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium text-white mb-4">Contact</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="mailto:sentinelservice00@gmail.com" className="hover:text-white transition-colors">sentinelservice00@gmail.com</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Twitter</a></li>
              <li><a href="#" className="hover:text-white transition-colors">LinkedIn</a></li>
            </ul>
          </div>
        </div>
        
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm">
            © {new Date().getFullYear()} Sentinel.ai. All rights reserved.
          </p>
          <p className="text-xs text-slate-500 max-w-lg text-center md:text-right">
            Sentinel.ai provides automated risk indicators for informational purposes only. We are not a law firm and do not provide legal advice. <Link href="/disclaimer" className="text-slate-400 hover:text-white underline">Full disclaimer</Link>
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
