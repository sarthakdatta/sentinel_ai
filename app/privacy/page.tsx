import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how Sentinel collects, uses, and protects your data. Our privacy policy covers GDPR, CCPA, and other data protection requirements.',
  alternates: { canonical: 'https://sentinel-agency.com/privacy' },
  openGraph: {
    title: 'Privacy Policy | Sentinel',
    description:
      'Learn how Sentinel collects, uses, and protects your data.',
    url: 'https://sentinel-agency.com/privacy',
  },
};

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
              <Link href="/#waitlist" className="btn-primary btn-sm">Join Waitlist</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="container-narrow py-16">
        <div className="prose prose-slate max-w-none">
          <h1 className="font-display text-4xl text-slate-900 mb-4">Privacy Policy</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 17, 2026</p>

          {/* Important Notice Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-8 not-prose">
            <p className="text-sm text-slate-600">
              <strong className="text-slate-900">Important:</strong> This Privacy Policy describes how Sentinel 
              ("Sentinel," "we," "us," or "our") collects, uses, and shares information in connection with your 
              use of our website compliance scanning services. Please read this policy carefully. By using our 
              Service, you acknowledge that you have read and understood this Privacy Policy.
            </p>
          </div>

          <h2>1. Introduction</h2>
          <p>
            Sentinel is a compliance-scanning Software-as-a-Service (SaaS) platform that helps businesses 
            identify potential privacy, accessibility, and regulatory compliance risks on their websites. We are 
            committed to protecting the privacy and security of all information we collect. This Privacy Policy 
            explains our data practices and your rights regarding your personal information.
          </p>
          <p>
            <strong>Note:</strong> Sentinel is a B2B service intended for use by businesses and their authorized 
            representatives. We do not knowingly collect personal information directly from consumers of our 
            customers' websites through our scanning services.
          </p>

          <h2>2. Information We Collect</h2>

          <h3>2.1 Account Information</h3>
          <p>When you register for an account, we collect:</p>
          <ul>
            <li><strong>Registration Data:</strong> Email address, name, company name, password (stored using industry-standard bcrypt encryption)</li>
            <li><strong>Profile Information:</strong> Company location, business type, job title (if provided)</li>
            <li><strong>Communication Preferences:</strong> Email notification settings, marketing opt-in/opt-out choices</li>
          </ul>

          <h3>2.2 Payment and Billing Information</h3>
          <p>
            If you subscribe to a paid plan, we collect billing information through our payment processor, Stripe. 
            We do not store complete credit card numbers on our servers. We may receive and store:
          </p>
          <ul>
            <li>Last four digits of payment card</li>
            <li>Card type (Visa, Mastercard, etc.)</li>
            <li>Billing name and address</li>
            <li>Transaction history and invoice records</li>
          </ul>

          <h3>2.3 Website Scan Data</h3>
          <p>When you use our scanning service, we collect and analyze:</p>
          <ul>
            <li><strong>URL Information:</strong> Website URLs you submit for scanning</li>
            <li><strong>Publicly Available Data:</strong> HTML content, cookies, JavaScript files, forms, images (alt text), and other publicly accessible elements from scanned websites</li>
            <li><strong>Scan Results:</strong> Compliance findings, risk scores, risk levels, and detected issues</li>
            <li><strong>Scan Metadata:</strong> Timestamps, scan duration, pages scanned, and error logs</li>
            <li><strong>Scheduled Scan Settings:</strong> Frequency, timing, and notification preferences</li>
          </ul>

          <h3>2.4 Automatically Collected Information</h3>
          <p>When you access our Service, we automatically collect:</p>
          <ul>
            <li><strong>Log Data:</strong> IP address, browser type, operating system, referring URLs, access times</li>
            <li><strong>Device Information:</strong> Device type, screen resolution, unique device identifiers</li>
            <li><strong>Usage Data:</strong> Pages viewed, features used, clicks, time spent on pages, navigation patterns</li>
            <li><strong>Cookies and Similar Technologies:</strong> Session cookies, persistent cookies, and local storage (see our <Link href="/cookies" className="text-sage-600 hover:text-sage-700">Cookie Policy</Link>)</li>
          </ul>

          <h2>3. How We Use Your Information</h2>
          <p>We use the information we collect for the following purposes:</p>
          
          <h3>3.1 Service Delivery</h3>
          <ul>
            <li>Provide, maintain, and improve our compliance scanning services</li>
            <li>Process and complete website scans</li>
            <li>Generate compliance reports and risk assessments</li>
            <li>Send scan results, alerts, and notifications</li>
            <li>Manage scheduled scans and monitoring</li>
          </ul>

          <h3>3.2 Account Management</h3>
          <ul>
            <li>Create and manage your account</li>
            <li>Process payments and subscriptions</li>
            <li>Provide customer support</li>
            <li>Verify your identity when necessary</li>
          </ul>

          <h3>3.3 Service Improvement</h3>
          <ul>
            <li>Analyze usage patterns to improve our Service</li>
            <li>Develop new features and functionality</li>
            <li>Train and improve our scanning algorithms (using aggregated, de-identified data)</li>
            <li>Conduct research and analytics</li>
          </ul>

          <h3>3.4 Communication</h3>
          <ul>
            <li>Send transactional emails (scan results, account notifications)</li>
            <li>Send marketing communications (with your consent, where required)</li>
            <li>Respond to your inquiries and requests</li>
            <li>Provide important service updates</li>
          </ul>

          <h3>3.5 Security and Compliance</h3>
          <ul>
            <li>Detect and prevent fraud, abuse, and security threats</li>
            <li>Enforce our Terms of Service and other policies</li>
            <li>Comply with legal obligations</li>
            <li>Protect our rights and the rights of others</li>
          </ul>

          <h2>4. Legal Basis for Processing (GDPR)</h2>
          <p>If you are located in the European Economic Area (EEA), United Kingdom, or Switzerland, our legal bases for processing your personal data include:</p>
          <ul>
            <li><strong>Contract Performance:</strong> Processing necessary to provide you with the Service you requested</li>
            <li><strong>Legitimate Interests:</strong> Processing necessary for our legitimate business interests, such as improving our Service, preventing fraud, and ensuring security, where these interests are not overridden by your rights</li>
            <li><strong>Consent:</strong> Processing based on your explicit consent, such as for marketing communications</li>
            <li><strong>Legal Obligations:</strong> Processing necessary to comply with applicable laws and regulations</li>
          </ul>

          <h2>5. Information Sharing and Disclosure</h2>
          <p>
            <strong>We do not sell, rent, or trade your personal information to third parties.</strong> We may share 
            information in the following limited circumstances:
          </p>

          <h3>5.1 Service Providers</h3>
          <p>We share information with third-party service providers who perform services on our behalf:</p>
          <table className="w-full border-collapse not-prose">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-3 text-left text-sm font-semibold">Service</th>
                <th className="border border-slate-200 p-3 text-left text-sm font-semibold">Purpose</th>
                <th className="border border-slate-200 p-3 text-left text-sm font-semibold">Data Shared</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              <tr>
                <td className="border border-slate-200 p-3">Stripe</td>
                <td className="border border-slate-200 p-3">Payment processing</td>
                <td className="border border-slate-200 p-3">Payment details, billing address, transaction data</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3">Email Provider (SMTP)</td>
                <td className="border border-slate-200 p-3">Transactional email delivery</td>
                <td className="border border-slate-200 p-3">Email address, message content</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3">Fly.io</td>
                <td className="border border-slate-200 p-3">Cloud infrastructure hosting</td>
                <td className="border border-slate-200 p-3">All service data (encrypted at rest)</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3">Sentry (if enabled)</td>
                <td className="border border-slate-200 p-3">Error monitoring</td>
                <td className="border border-slate-200 p-3">Error logs, stack traces (anonymized)</td>
              </tr>
            </tbody>
          </table>

          <h3>5.2 Legal Requirements</h3>
          <p>We may disclose your information if required to do so by law or in response to:</p>
          <ul>
            <li>Subpoenas, court orders, or legal process</li>
            <li>Requests from government agencies or law enforcement</li>
            <li>Requirements under applicable laws or regulations</li>
          </ul>

          <h3>5.3 Protection of Rights</h3>
          <p>We may disclose information when we believe it is necessary to:</p>
          <ul>
            <li>Protect our rights, property, or safety</li>
            <li>Protect the rights, property, or safety of our users or others</li>
            <li>Investigate potential violations of our Terms of Service</li>
            <li>Detect, prevent, or address fraud, security, or technical issues</li>
          </ul>

          <h3>5.4 Business Transfers</h3>
          <p>
            In the event of a merger, acquisition, reorganization, bankruptcy, or sale of all or a portion of our 
            assets, your information may be transferred as part of that transaction. We will notify you of any 
            such change and any choices you may have regarding your information.
          </p>

          <h3>5.5 With Your Consent</h3>
          <p>We may share your information for any other purpose with your explicit consent.</p>

          <h2>6. Data Retention</h2>
          <p>We retain your information for as long as necessary to fulfill the purposes described in this Privacy Policy:</p>
          <ul>
            <li><strong>Account Data:</strong> Retained for the duration of your account plus 30 days after deletion, unless legal retention requirements apply</li>
            <li><strong>Scan Data:</strong> Retained for the duration of your subscription. Upon cancellation or account deletion, scan data is deleted within 30 days</li>
            <li><strong>Payment Records:</strong> Retained for 7 years after the transaction for legal, tax, and accounting purposes</li>
            <li><strong>Log Data:</strong> Generally retained for 90 days, unless longer retention is required for security investigations</li>
            <li><strong>Marketing Data:</strong> Retained until you unsubscribe or request deletion</li>
          </ul>
          <p>
            You may request deletion of your personal data at any time (see Section 7). Certain data may be retained 
            longer if required by law or necessary to establish, exercise, or defend legal claims.
          </p>

          <h2>7. Your Rights and Choices</h2>
          <p>Depending on your location, you may have the following rights regarding your personal information:</p>

          <h3>7.1 All Users</h3>
          <ul>
            <li><strong>Access:</strong> Request a copy of your personal data</li>
            <li><strong>Correction:</strong> Request correction of inaccurate or incomplete data</li>
            <li><strong>Deletion:</strong> Request deletion of your personal data</li>
            <li><strong>Data Export:</strong> Request your data in a portable, machine-readable format</li>
            <li><strong>Marketing Opt-Out:</strong> Unsubscribe from marketing communications at any time</li>
          </ul>

          <h3>7.2 EEA/UK/Swiss Residents (GDPR)</h3>
          <p>In addition to the rights above, you have the right to:</p>
          <ul>
            <li><strong>Restriction:</strong> Request restriction of processing in certain circumstances</li>
            <li><strong>Objection:</strong> Object to processing based on legitimate interests</li>
            <li><strong>Withdraw Consent:</strong> Withdraw consent at any time where processing is based on consent</li>
            <li><strong>Lodge Complaint:</strong> Lodge a complaint with your local data protection authority</li>
          </ul>

          <h3>7.3 California Residents (CCPA/CPRA)</h3>
          <p>California residents have the right to:</p>
          <ul>
            <li>Know what personal information we collect and how we use it</li>
            <li>Request deletion of personal information</li>
            <li>Opt-out of the sale or sharing of personal information (Note: We do not sell personal information)</li>
            <li>Non-discrimination for exercising your privacy rights</li>
          </ul>

          <h3>7.4 How to Exercise Your Rights</h3>
          <p>
            To exercise any of these rights, please contact us at <a href="mailto:sentinelservice00@gmail.com" className="text-sage-600 hover:text-sage-700">sentinelservice00@gmail.com</a>. 
            We will respond to your request within 30 days (or as required by applicable law). We may need to verify 
            your identity before processing your request.
          </p>

          <h2>8. Data Security</h2>
          <p>We implement comprehensive technical and organizational security measures to protect your information:</p>
          <ul>
            <li><strong>Encryption in Transit:</strong> All data transmitted between your browser and our servers is encrypted using TLS/HTTPS</li>
            <li><strong>Encryption at Rest:</strong> Sensitive data is encrypted at rest using AES-256 encryption</li>
            <li><strong>Password Security:</strong> Passwords are hashed using bcrypt with appropriate salt rounds</li>
            <li><strong>Access Controls:</strong> Strict access controls limit employee access to personal data</li>
            <li><strong>Infrastructure Security:</strong> Hosted on secure cloud infrastructure with regular security updates</li>
            <li><strong>Security Monitoring:</strong> Continuous monitoring for security threats and anomalies</li>
            <li><strong>Regular Assessments:</strong> Periodic security reviews and vulnerability assessments</li>
          </ul>
          <p>
            While we strive to protect your information, no method of transmission or storage is 100% secure. 
            If you have reason to believe that your interaction with us is no longer secure, please contact us immediately.
          </p>

          <h2>9. International Data Transfers</h2>
          <p>
            Your information may be transferred to and processed in countries other than your country of residence, 
            including the United States. These countries may have data protection laws that differ from those in your country.
          </p>
          <p>
            When we transfer personal data from the EEA, UK, or Switzerland to other countries, we use appropriate 
            safeguards to ensure your information remains protected, including:
          </p>
          <ul>
            <li>Standard Contractual Clauses approved by the European Commission</li>
            <li>Transfers to countries recognized as providing adequate data protection</li>
            <li>Other legally approved mechanisms</li>
          </ul>

          <h2>10. Children's Privacy</h2>
          <p>
            Our Service is a B2B platform intended for use by businesses and professionals. It is not directed at 
            individuals under the age of 18, and we do not knowingly collect personal information from children. 
            If you believe we have inadvertently collected information from a child under 18, please contact us 
            immediately at <a href="mailto:sentinelservice00@gmail.com" className="text-sage-600 hover:text-sage-700">sentinelservice00@gmail.com</a>, 
            and we will take steps to delete such information.
          </p>

          <h2>11. Third-Party Links</h2>
          <p>
            Our Service may contain links to third-party websites or services. We are not responsible for the 
            privacy practices of these third parties. We encourage you to read the privacy policies of any 
            third-party websites you visit.
          </p>

          <h2>12. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time to reflect changes in our practices, technology, 
            legal requirements, or other factors. If we make material changes, we will:
          </p>
          <ul>
            <li>Post the updated policy on this page with a new "Last updated" date</li>
            <li>Notify you by email (for material changes affecting your rights)</li>
            <li>Provide notice through the Service where appropriate</li>
          </ul>
          <p>
            Your continued use of the Service after any changes indicates your acceptance of the updated Privacy Policy.
          </p>

          <h2>13. Contact Us</h2>
          <p>
            If you have questions, concerns, or requests regarding this Privacy Policy or our privacy practices, 
            please contact us:
          </p>
          <ul>
            <li><strong>Email:</strong> <a href="mailto:sentinelservice00@gmail.com" className="text-sage-600 hover:text-sage-700">sentinelservice00@gmail.com</a></li>
            <li><strong>Address:</strong> Sentinel Agency, 123 Legal Street, Suite 100, Wilmington, DE 19801, USA</li>
          </ul>
          <p>
            For EEA/UK residents: If you have concerns about our data processing that we have not satisfactorily 
            addressed, you have the right to lodge a complaint with your local data protection supervisory authority.
          </p>

          {/* Legal Review Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mt-8 not-prose">
            <p className="text-sm text-amber-800">
              <strong>Legal Review Recommended:</strong> This Privacy Policy is provided for informational purposes 
              and should be reviewed by qualified legal counsel before publication to ensure compliance with 
              applicable laws in your specific jurisdiction and business context.
            </p>
          </div>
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
              <Link href="/disclaimer" className="hover:text-slate-700">Disclaimer</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
