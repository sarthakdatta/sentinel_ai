import type { Metadata, Viewport } from 'next'
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { CookieConsentBanner } from './components/CookieConsentBanner'
import { OrganizationJsonLd, WebsiteJsonLd, SoftwareApplicationJsonLd, FAQJsonLd } from './components/JsonLd'

const SITE_URL = 'https://sentinel-agency.com'
const SITE_NAME = 'Sentinel'
const SITE_DESCRIPTION =
  'Automated lawsuit-risk scanner for SaaS websites. Find ADA violations, GDPR privacy leaks, CCPA gaps, and regulatory risks that could cost you $50k-$500k in legal fees — before lawyers do.'

// Display font - elegant, authoritative headers
const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

// Body font - clean, precise, modern
const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

// Mono font - technical elements
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
}

export const metadata: Metadata = {
  // ── Core metadata ──
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sentinel — Lawsuit-Risk Scanner for SaaS Websites',
    template: '%s | Sentinel',
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'sentinel',
    'sentinel agency',
    'sentinel-agency',
    'lawsuit risk scanner',
    'website compliance scanner',
    'ADA compliance checker',
    'WCAG accessibility scanner',
    'GDPR compliance tool',
    'CCPA compliance checker',
    'CalOPPA scanner',
    'website legal risk',
    'SaaS compliance',
    'accessibility lawsuit prevention',
    'privacy compliance scanner',
    'cookie consent checker',
    'legal compliance automation',
    'website accessibility audit',
    'regulatory risk detection',
    'demand letter prevention',
    'ADA violation detector',
    'website lawsuit risk',
    'compliance monitoring tool',
    'legal risk intelligence',
  ],
  authors: [{ name: 'Sentinel', url: SITE_URL }],
  creator: 'Sentinel',
  publisher: 'Sentinel',

  // ── Canonical & Alternates ──
  alternates: {
    canonical: SITE_URL,
  },

  // ── Robots ──
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // ── Open Graph ──
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'Sentinel — Find Lawsuit Risks on Your SaaS Website Before Lawyers Do',
    description: SITE_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'Sentinel — Lawsuit-Risk Scanner for SaaS Websites',
        type: 'image/png',
      },
    ],
  },

  // ── Twitter Card ──
  twitter: {
    card: 'summary_large_image',
    title: 'Sentinel — Lawsuit-Risk Scanner for SaaS Websites',
    description:
      'Find ADA violations, GDPR privacy leaks, and regulatory gaps on your SaaS website. Get estimated lawsuit costs in 2 minutes.',
    images: [`${SITE_URL}/og-image.png`],
    creator: '@sentinelagency',
  },

  // ── Icons & Manifest ──
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.webmanifest',

  // ── Verification (add your IDs when ready) ──
  // verification: {
  //   google: 'your-google-site-verification-id',
  //   yandex: 'your-yandex-verification-id',
  // },

  // ── App metadata ──
  applicationName: SITE_NAME,
  category: 'technology',
  classification: 'Business/Legal Technology',

  // ── Other ──
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'apple-mobile-web-app-title': SITE_NAME,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${instrumentSerif.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="font-body antialiased">
        <OrganizationJsonLd />
        <WebsiteJsonLd />
        <SoftwareApplicationJsonLd />
        <FAQJsonLd />
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  )
}
