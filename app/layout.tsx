import type { Metadata } from 'next'
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { CookieConsentBanner } from './components/CookieConsentBanner'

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

export const metadata: Metadata = {
  title: 'Sentinel.ai - Legal & Accessibility Risk Intelligence',
  description: 'Automated legal and accessibility compliance scanning for websites. Identify GDPR, ADA, CalOPPA risks before they become lawsuits.',
  keywords: ['legal compliance', 'website accessibility', 'GDPR', 'ADA compliance', 'privacy law', 'website scanner'],
  authors: [{ name: 'Sentinel.ai' }],
  openGraph: {
    title: 'Sentinel.ai - Legal & Accessibility Risk Intelligence',
    description: 'Scan your website for legal compliance risks in minutes. GDPR, ADA, CalOPPA and more.',
    type: 'website',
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
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  )
}
