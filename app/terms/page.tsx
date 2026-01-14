import Link from 'next/link';

// Icons
const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

export default function TermsOfServicePage() {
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
          <h1 className="font-display text-4xl text-slate-900 mb-4">Terms of Service</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 1, 2026</p>

          <h2>1. Agreement to Terms</h2>
          <p>
            By accessing or using Sentinel.ai ("Service"), you agree to be bound by these Terms of Service 
            ("Terms"). If you disagree with any part of the terms, you may not access the Service.
          </p>

          <h2>2. Description of Service</h2>
          <p>
            Sentinel.ai provides automated legal and accessibility risk scanning and monitoring services for 
            websites. The Service analyzes websites for potential compliance issues related to various laws 
            and regulations, including but not limited to GDPR, ADA, CalOPPA, and COPPA.
          </p>

          <h2>3. Important Disclaimer</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 my-6">
            <p className="font-semibold text-amber-800 mb-2">Legal Disclaimer</p>
            <p className="text-amber-700 mb-0">
              Sentinel.ai provides automated risk indicators for informational purposes only. The Service 
              does not constitute legal advice, does not declare legal violations, and does not certify 
              compliance. The Service is not a substitute for consultation with a licensed attorney. We 
              strongly recommend that users consult with qualified legal counsel for compliance guidance.
            </p>
          </div>

          <h2>4. User Accounts</h2>
          <p>
            When you create an account with us, you must provide accurate, complete, and current information. 
            You are responsible for safeguarding the password you use to access the Service and for any 
            activities or actions under your account.
          </p>
          <ul>
            <li>You must be at least 18 years of age to use this Service</li>
            <li>You are responsible for maintaining the confidentiality of your account credentials</li>
            <li>You agree to notify us immediately of any unauthorized use of your account</li>
            <li>You may not use another user's account without permission</li>
          </ul>

          <h2>5. Acceptable Use</h2>
          <p>You agree not to use the Service to:</p>
          <ul>
            <li>Violate any applicable laws or regulations</li>
            <li>Scan websites you do not own or have authorization to scan</li>
            <li>Interfere with or disrupt the Service or servers connected to the Service</li>
            <li>Attempt to gain unauthorized access to any part of the Service</li>
            <li>Use the Service to harass, abuse, or harm others</li>
            <li>Use automated means to access the Service beyond normal usage</li>
            <li>Reverse engineer or attempt to extract source code from the Service</li>
          </ul>

          <h2>6. Subscription and Payment</h2>
          <p>
            Some features of the Service require a paid subscription. By subscribing, you agree to pay all 
            applicable fees. Subscription fees are billed in advance on a monthly or annual basis and are 
            non-refundable except as required by law or as explicitly stated in our refund policy.
          </p>
          <ul>
            <li>We offer a 14-day money-back guarantee for new subscribers</li>
            <li>Subscriptions automatically renew unless cancelled before the renewal date</li>
            <li>You can cancel your subscription at any time from your account settings</li>
            <li>We reserve the right to modify pricing with 30 days notice</li>
          </ul>

          <h2>7. Intellectual Property</h2>
          <p>
            The Service and its original content, features, and functionality are owned by Sentinel.ai and 
            are protected by international copyright, trademark, patent, trade secret, and other intellectual 
            property laws.
          </p>

          <h2>8. Data and Privacy</h2>
          <p>
            Your use of the Service is subject to our <Link href="/privacy" className="text-sage-600 hover:text-sage-700">Privacy Policy</Link>, 
            which explains how we collect, use, and protect your information. By using the Service, you 
            consent to the collection and use of information as described in the Privacy Policy.
          </p>

          <h2>9. Scan Data</h2>
          <p>
            When you scan a website, we collect and analyze publicly available information from that website. 
            Scan results are stored in your account and may be retained for service improvement purposes. 
            We do not share your scan results with third parties except as necessary to provide the Service.
          </p>

          <h2>10. Limitation of Liability</h2>
          <p>
            To the maximum extent permitted by law, Sentinel.ai shall not be liable for any indirect, 
            incidental, special, consequential, or punitive damages, including but not limited to loss of 
            profits, data, or business opportunities, arising from your use of the Service.
          </p>
          <p>
            The Service is provided "as is" without warranties of any kind. We do not guarantee that the 
            Service will identify all compliance issues or that following our recommendations will ensure 
            legal compliance.
          </p>

          <h2>11. Indemnification</h2>
          <p>
            You agree to indemnify and hold harmless Sentinel.ai and its officers, directors, employees, 
            and agents from any claims, damages, losses, or expenses arising from your use of the Service 
            or violation of these Terms.
          </p>

          <h2>12. Termination</h2>
          <p>
            We may terminate or suspend your account immediately, without prior notice, for conduct that we 
            believe violates these Terms or is harmful to other users or the Service. Upon termination, your 
            right to use the Service will immediately cease.
          </p>

          <h2>13. Changes to Terms</h2>
          <p>
            We reserve the right to modify these Terms at any time. We will provide notice of material 
            changes by posting the updated Terms on this page and updating the "Last updated" date. Your 
            continued use of the Service after changes constitutes acceptance of the modified Terms.
          </p>

          <h2>14. Governing Law</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of the State of 
            Delaware, United States, without regard to its conflict of law provisions.
          </p>

          <h2>15. Contact Us</h2>
          <p>
            If you have questions about these Terms, please contact us at:
          </p>
          <ul>
            <li>Email: legal@sentinel.ai</li>
            <li>Address: 123 Legal Street, Suite 100, Wilmington, DE 19801</li>
          </ul>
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
              <Link href="/terms" className="text-sage-600 font-medium">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link>
              <Link href="/cookies" className="hover:text-slate-700">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}






