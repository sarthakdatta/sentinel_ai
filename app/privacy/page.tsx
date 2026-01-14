import Link from 'next/link';

// Icons
const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-slate-200 sticky top-0 bg-white z-50">
        <div className="container-wide">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-xl text-slate-900">Sentinel</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-sm text-slate-600 hover:text-slate-900">Sign In</Link>
              <Link href="/register" className="btn-primary btn-sm">Get Started</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="container-narrow py-16">
        <div className="prose prose-slate max-w-none">
          <h1 className="font-display text-4xl text-slate-900 mb-4">Privacy Policy</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 1, 2026</p>

          <h2>1. Introduction</h2>
          <p>
            Sentinel.ai ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy 
            explains how we collect, use, disclose, and safeguard your information when you use our website 
            compliance scanning service.
          </p>

          <h2>2. Information We Collect</h2>
          
          <h3>2.1 Personal Information</h3>
          <p>When you register for an account, we collect:</p>
          <ul>
            <li><strong>Account Information:</strong> Email address, name, password (encrypted)</li>
            <li><strong>Profile Information:</strong> Company name, company location</li>
            <li><strong>Payment Information:</strong> Billing address, payment method details (processed securely by Stripe)</li>
          </ul>

          <h3>2.2 Scan Data</h3>
          <p>When you scan a website, we collect and store:</p>
          <ul>
            <li>Website URLs you submit for scanning</li>
            <li>Publicly available information from scanned websites (HTML content, cookies, scripts)</li>
            <li>Scan results, findings, and risk scores</li>
            <li>Scan history and scheduling preferences</li>
          </ul>

          <h3>2.3 Automatically Collected Information</h3>
          <ul>
            <li><strong>Usage Data:</strong> Pages visited, features used, time spent on the service</li>
            <li><strong>Device Information:</strong> Browser type, operating system, IP address</li>
            <li><strong>Cookies and Similar Technologies:</strong> See our <Link href="/cookies" className="text-sage-600 hover:text-sage-700">Cookie Policy</Link></li>
          </ul>

          <h2>3. How We Use Your Information</h2>
          <p>We use your information to:</p>
          <ul>
            <li>Provide and maintain our Service</li>
            <li>Process scans and generate compliance reports</li>
            <li>Send scan results, alerts, and notifications</li>
            <li>Process payments and manage subscriptions</li>
            <li>Respond to your requests and provide customer support</li>
            <li>Improve and optimize our Service</li>
            <li>Detect and prevent fraud or security issues</li>
            <li>Comply with legal obligations</li>
          </ul>

          <h2>4. Legal Basis for Processing (GDPR)</h2>
          <p>If you are in the European Economic Area (EEA), our legal bases for processing your data include:</p>
          <ul>
            <li><strong>Contract Performance:</strong> Processing necessary to provide you with the Service</li>
            <li><strong>Legitimate Interests:</strong> Improving our Service, preventing fraud, ensuring security</li>
            <li><strong>Consent:</strong> Marketing communications (where applicable)</li>
            <li><strong>Legal Obligations:</strong> Compliance with applicable laws</li>
          </ul>

          <h2>5. Information Sharing and Disclosure</h2>
          <p>We do not sell your personal information. We may share information with:</p>
          <ul>
            <li><strong>Service Providers:</strong> Third parties that help us operate our business (payment processing, email delivery, hosting)</li>
            <li><strong>Legal Requirements:</strong> When required by law, court order, or government request</li>
            <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
            <li><strong>With Your Consent:</strong> For any other purpose with your explicit consent</li>
          </ul>

          <h3>Third-Party Services We Use</h3>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-3 text-left">Service</th>
                <th className="border border-slate-200 p-3 text-left">Purpose</th>
                <th className="border border-slate-200 p-3 text-left">Data Shared</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-200 p-3">Stripe</td>
                <td className="border border-slate-200 p-3">Payment processing</td>
                <td className="border border-slate-200 p-3">Payment details, billing address</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3">SMTP Provider</td>
                <td className="border border-slate-200 p-3">Email delivery</td>
                <td className="border border-slate-200 p-3">Email address, message content</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3">PostgreSQL/Fly.io</td>
                <td className="border border-slate-200 p-3">Database hosting</td>
                <td className="border border-slate-200 p-3">All service data</td>
              </tr>
            </tbody>
          </table>

          <h2>6. Data Retention</h2>
          <p>We retain your information for as long as necessary to:</p>
          <ul>
            <li>Provide you with the Service</li>
            <li>Comply with legal obligations</li>
            <li>Resolve disputes and enforce agreements</li>
          </ul>
          <p>
            Scan data is retained for the duration of your subscription plus 30 days. Account data is 
            retained for 7 years after account closure for legal and accounting purposes.
          </p>

          <h2>7. Your Rights</h2>
          <p>Depending on your location, you may have the right to:</p>
          <ul>
            <li><strong>Access:</strong> Request a copy of your personal data</li>
            <li><strong>Rectification:</strong> Correct inaccurate or incomplete data</li>
            <li><strong>Erasure:</strong> Request deletion of your personal data</li>
            <li><strong>Restriction:</strong> Request restriction of processing</li>
            <li><strong>Portability:</strong> Receive your data in a portable format</li>
            <li><strong>Objection:</strong> Object to certain types of processing</li>
            <li><strong>Withdraw Consent:</strong> Withdraw consent where processing is based on consent</li>
          </ul>
          <p>
            To exercise these rights, please contact us at privacy@sentinel.ai. We will respond within 30 days.
          </p>

          <h2>8. Data Security</h2>
          <p>We implement appropriate technical and organizational measures to protect your data, including:</p>
          <ul>
            <li>Encryption of data in transit (HTTPS/TLS) and at rest</li>
            <li>Secure password hashing (bcrypt)</li>
            <li>Regular security assessments and updates</li>
            <li>Access controls and authentication</li>
            <li>Secure hosting infrastructure</li>
          </ul>

          <h2>9. International Data Transfers</h2>
          <p>
            Your information may be transferred to and processed in countries other than your own. We ensure 
            appropriate safeguards are in place for such transfers, including Standard Contractual Clauses 
            approved by the European Commission.
          </p>

          <h2>10. Children's Privacy</h2>
          <p>
            Our Service is not intended for children under 18 years of age. We do not knowingly collect 
            personal information from children. If you believe we have collected information from a child, 
            please contact us immediately.
          </p>

          <h2>11. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of material changes by 
            posting the updated policy on this page and updating the "Last updated" date. Your continued use 
            of the Service constitutes acceptance of the updated policy.
          </p>

          <h2>12. Contact Us</h2>
          <p>
            For questions about this Privacy Policy or to exercise your rights, contact us at:
          </p>
          <ul>
            <li>Email: privacy@sentinel.ai</li>
            <li>Address: 123 Legal Street, Suite 100, Wilmington, DE 19801</li>
          </ul>
          <p>
            If you are in the EEA and have concerns about our data processing, you may also lodge a complaint 
            with your local data protection authority.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8">
        <div className="container-wide">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center text-white">
                <ShieldIcon />
              </div>
              <span className="font-display text-slate-900">Sentinel</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-500">
              <Link href="/terms" className="hover:text-slate-700">Terms of Service</Link>
              <Link href="/privacy" className="text-sage-600 font-medium">Privacy Policy</Link>
              <Link href="/cookies" className="hover:text-slate-700">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}






