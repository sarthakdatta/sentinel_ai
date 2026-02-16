import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Read the Terms of Service for Sentinel, the automated lawsuit-risk scanner for SaaS websites.',
  alternates: { canonical: 'https://sentinel-agency.com/terms' },
  openGraph: {
    title: 'Terms of Service | Sentinel',
    description:
      'Read the Terms of Service for Sentinel.',
    url: 'https://sentinel-agency.com/terms',
  },
};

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
              <Link href="/#waitlist" className="btn-primary btn-sm">Join Waitlist</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="container-narrow py-16">
        <div className="prose prose-slate max-w-none">
          <h1 className="font-display text-4xl text-slate-900 mb-4">Terms of Service</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 17, 2026</p>

          {/* Critical Disclaimer Box */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-8 not-prose">
            <h3 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              IMPORTANT LEGAL NOTICE – PLEASE READ CAREFULLY
            </h3>
            <p className="text-red-800 text-sm mb-3">
              <strong>Sentinel is NOT a law firm and does NOT provide legal advice.</strong> The Service provides 
              automated risk analysis and informational reports only. Our scans, reports, risk scores, and recommendations:
            </p>
            <ul className="text-red-800 text-sm list-disc list-inside space-y-1 mb-3">
              <li>Do NOT constitute legal advice or legal opinions</li>
              <li>Do NOT guarantee compliance with any law or regulation</li>
              <li>Do NOT certify that your website is legally compliant</li>
              <li>Do NOT prevent lawsuits, regulatory actions, or legal liability</li>
              <li>Are NOT a substitute for consultation with a licensed attorney</li>
            </ul>
            <p className="text-red-800 text-sm font-medium">
              You are solely responsible for your website's legal compliance. Always consult with qualified legal 
              counsel before making compliance decisions.
            </p>
          </div>

          <h2>1. Agreement to Terms</h2>
          <p>
            These Terms of Service ("Terms") constitute a legally binding agreement between you ("you," "your," 
            or "User") and Sentinel Agency ("Sentinel," "we," "us," or "our") governing your access to and use of 
            the Sentinel website, platform, and compliance scanning services (collectively, the "Service").
          </p>
          <p>
            <strong>By accessing or using the Service, you agree to be bound by these Terms.</strong> If you do 
            not agree to these Terms, you must not access or use the Service. If you are using the Service on 
            behalf of an organization, you represent and warrant that you have authority to bind that organization 
            to these Terms.
          </p>

          <h2>2. Description of Service</h2>
          <p>
            Sentinel provides automated website scanning and analysis services that identify potential 
            compliance risks related to privacy regulations, accessibility standards, and other legal requirements. 
            Our Service includes:
          </p>
          <ul>
            <li>Automated website scans for potential compliance issues</li>
            <li>Risk scoring and risk level assessments</li>
            <li>Identification of potential issues related to GDPR, ADA/WCAG, CCPA, CalOPPA, COPPA, and other regulations</li>
            <li>Remediation suggestions and guidance</li>
            <li>Scheduled monitoring and alerts</li>
            <li>Compliance reports and documentation</li>
          </ul>

          <h2>3. No Legal Advice Disclaimer</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-amber-900 mb-3">LEGAL DISCLAIMER</h3>
            <p className="text-amber-800 text-sm mb-3">
              <strong>SENTINEL IS NOT A LAW FIRM.</strong> The Service, including all scans, reports, risk 
              scores, findings, and recommendations, is provided for <strong>informational purposes only</strong> and 
              does not constitute legal advice, legal opinions, or legal services of any kind.
            </p>
            <p className="text-amber-800 text-sm mb-3">
              Our automated analysis identifies potential compliance risks based on observable website characteristics 
              and pattern matching. However:
            </p>
            <ul className="text-amber-800 text-sm list-disc list-inside space-y-1 mb-3">
              <li>We cannot guarantee that our scans will identify all potential compliance issues</li>
              <li>We cannot guarantee that issues we identify are actual legal violations</li>
              <li>Compliance requirements depend on many factors specific to your business that we cannot assess</li>
              <li>Laws and regulations change frequently, and our analysis may not reflect the latest requirements</li>
              <li>Interpretation of laws varies by jurisdiction, court, and regulatory body</li>
            </ul>
            <p className="text-amber-800 text-sm font-medium">
              <strong>YOU SHOULD ALWAYS CONSULT WITH A QUALIFIED, LICENSED ATTORNEY</strong> before making legal 
              decisions or taking action based on our Service. Reliance on our Service without legal counsel is 
              at your own risk.
            </p>
          </div>

          <h2>4. User Accounts</h2>
          <h3>4.1 Account Registration</h3>
          <p>
            To use certain features of the Service, you must register for an account. When registering, you agree to:
          </p>
          <ul>
            <li>Provide accurate, current, and complete registration information</li>
            <li>Maintain and promptly update your registration information</li>
            <li>Maintain the security of your password and account credentials</li>
            <li>Accept responsibility for all activities that occur under your account</li>
            <li>Notify us immediately of any unauthorized use of your account</li>
          </ul>

          <h3>4.2 Account Requirements</h3>
          <ul>
            <li>You must be at least 18 years of age to use the Service</li>
            <li>You must be authorized to bind your organization if using the Service on their behalf</li>
            <li>You may not use another person's account without their permission</li>
            <li>You may not transfer or assign your account to another person or entity</li>
          </ul>

          <h2>5. Acceptable Use Policy</h2>
          <p>You agree to use the Service only for lawful purposes and in accordance with these Terms. You agree NOT to:</p>
          <ul>
            <li><strong>Unauthorized Scanning:</strong> Scan websites you do not own or do not have explicit authorization to scan</li>
            <li><strong>Malicious Activity:</strong> Use the Service to attack, exploit, or compromise other systems</li>
            <li><strong>Interference:</strong> Interfere with or disrupt the Service, servers, or networks connected to the Service</li>
            <li><strong>Circumvention:</strong> Attempt to bypass security features, rate limits, or usage restrictions</li>
            <li><strong>Reverse Engineering:</strong> Reverse engineer, decompile, or attempt to extract source code from the Service</li>
            <li><strong>Automated Access:</strong> Use bots, scrapers, or automated means to access the Service beyond normal usage</li>
            <li><strong>Resale:</strong> Resell, sublicense, or commercially exploit the Service without our written consent</li>
            <li><strong>Misrepresentation:</strong> Misrepresent your identity, authorization, or affiliation</li>
            <li><strong>Harmful Content:</strong> Upload malicious code, viruses, or harmful content</li>
            <li><strong>Illegal Activity:</strong> Use the Service for any illegal purpose or in violation of any applicable laws</li>
          </ul>

          <h2>6. Subscription and Payment Terms</h2>
          <h3>6.1 Subscription Plans</h3>
          <p>
            The Service offers various subscription plans with different features and usage limits. Current plan 
            details and pricing are available on our website. We reserve the right to modify plans and pricing 
            with 30 days notice to existing subscribers.
          </p>

          <h3>6.2 Payment</h3>
          <ul>
            <li>Subscription fees are billed in advance on a monthly or annual basis</li>
            <li>All fees are stated in US dollars unless otherwise indicated</li>
            <li>You authorize us to charge your payment method for all applicable fees</li>
            <li>Payments are processed by our third-party payment processor (Stripe)</li>
          </ul>

          <h3>6.3 Automatic Renewal</h3>
          <p>
            Subscriptions automatically renew at the end of each billing period unless cancelled before the 
            renewal date. You may cancel your subscription at any time through your account settings or by 
            contacting support.
          </p>

          <h3>6.4 Refunds</h3>
          <ul>
            <li><strong>No Prorated Refunds:</strong> We do not provide prorated refunds for unused portions of subscription periods</li>
            <li><strong>Exceptions:</strong> Refunds may be granted at our sole discretion</li>
          </ul>

          <h3>6.5 Taxes</h3>
          <p>
            Fees do not include taxes. You are responsible for all applicable taxes, and we may collect taxes 
            as required by law in your jurisdiction.
          </p>

          <h2>7. User Responsibilities</h2>
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-slate-900 mb-3">YOUR RESPONSIBILITIES</h3>
            <p className="text-slate-700 text-sm mb-3">
              You acknowledge and agree that you are solely responsible for:
            </p>
            <ul className="text-slate-700 text-sm list-disc list-inside space-y-2">
              <li><strong>Legal Compliance:</strong> Ensuring your website complies with all applicable laws and regulations, regardless of what our Service reports</li>
              <li><strong>Decision Making:</strong> All decisions you make based on our scan results, including remediation actions</li>
              <li><strong>Legal Counsel:</strong> Obtaining appropriate legal advice for your specific situation</li>
              <li><strong>Verification:</strong> Independently verifying any findings or recommendations before taking action</li>
              <li><strong>Authorization:</strong> Ensuring you have proper authorization to scan any websites you submit</li>
              <li><strong>Data Accuracy:</strong> The accuracy of information you provide to us</li>
            </ul>
          </div>

          <h2>8. Intellectual Property</h2>
          <h3>8.1 Our Intellectual Property</h3>
          <p>
            The Service, including all software, algorithms, content, features, functionality, designs, and 
            documentation, is owned by Sentinel Agency and is protected by copyright, trademark, patent, trade secret, 
            and other intellectual property laws. You receive no ownership rights in the Service.
          </p>

          <h3>8.2 Limited License</h3>
          <p>
            Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license 
            to access and use the Service for your internal business purposes during your subscription period.
          </p>

          <h3>8.3 Your Content</h3>
          <p>
            You retain ownership of data you submit to the Service. By submitting URLs for scanning, you grant 
            us a limited license to access and analyze publicly available content from those URLs solely to 
            provide the Service.
          </p>

          <h2>9. Limitation of Liability</h2>
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-red-900 mb-3">LIMITATION OF LIABILITY</h3>
            <p className="text-red-800 text-sm mb-3 uppercase">
              <strong>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW:</strong>
            </p>
            <ol className="text-red-800 text-sm list-decimal list-inside space-y-3">
              <li>
                <strong>NO LIABILITY FOR INDIRECT DAMAGES:</strong> Sentinel Agency shall not be liable for any indirect, 
                incidental, special, consequential, exemplary, or punitive damages, including but not limited to 
                damages for loss of profits, goodwill, use, data, business opportunities, or other intangible losses, 
                even if we have been advised of the possibility of such damages.
              </li>
              <li>
                <strong>NO LIABILITY FOR LEGAL CONSEQUENCES:</strong> Sentinel Agency shall not be liable for any 
                lawsuits, regulatory actions, fines, penalties, legal fees, settlements, judgments, or other legal 
                consequences arising from your website's compliance status or your reliance on our Service.
              </li>
              <li>
                <strong>NO LIABILITY FOR SCAN ACCURACY:</strong> Sentinel does not guarantee that our scans 
                will identify all compliance issues or that identified issues are actual legal violations. We shall 
                not be liable for any issues our scans fail to detect or for any false positives.
              </li>
              <li>
                <strong>MAXIMUM LIABILITY CAP:</strong> In no event shall our total aggregate liability arising 
                from or related to these Terms or the Service exceed the greater of (a) the amounts you paid to 
                us in the twelve (12) months preceding the claim, or (b) one hundred US dollars ($100).
              </li>
            </ol>
          </div>

          <h2>10. Disclaimer of Warranties</h2>
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-slate-900 mb-3 uppercase">Disclaimer of Warranties</h3>
            <p className="text-slate-700 text-sm mb-3">
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS 
              OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
            </p>
            <ul className="text-slate-700 text-sm list-disc list-inside space-y-2 mb-3">
              <li>IMPLIED WARRANTIES OF MERCHANTABILITY</li>
              <li>FITNESS FOR A PARTICULAR PURPOSE</li>
              <li>NON-INFRINGEMENT</li>
              <li>ACCURACY, RELIABILITY, OR COMPLETENESS OF CONTENT</li>
              <li>AVAILABILITY OR UNINTERRUPTED ACCESS</li>
              <li>SECURITY OR ERROR-FREE OPERATION</li>
            </ul>
            <p className="text-slate-700 text-sm font-medium">
              WE DO NOT WARRANT THAT THE SERVICE WILL IDENTIFY ALL COMPLIANCE ISSUES, THAT FOLLOWING OUR 
              RECOMMENDATIONS WILL ENSURE LEGAL COMPLIANCE, OR THAT USE OF THE SERVICE WILL PREVENT LEGAL 
              LIABILITY OR LAWSUITS.
            </p>
          </div>

          <h2>11. Indemnification</h2>
          <p>
            <strong>You agree to defend, indemnify, and hold harmless</strong> Sentinel Agency and its officers, directors, 
            employees, contractors, agents, licensors, suppliers, successors, and assigns from and against any and 
            all claims, damages, obligations, losses, liabilities, costs, and expenses (including reasonable 
            attorneys' fees) arising from:
          </p>
          <ul>
            <li>Your use of the Service</li>
            <li>Your violation of these Terms</li>
            <li>Your violation of any third-party rights, including intellectual property rights</li>
            <li>Any claim that your website violates applicable laws or regulations</li>
            <li>Any claim arising from your reliance on the Service or our reports</li>
            <li>Your failure to obtain proper legal advice</li>
            <li>Your unauthorized scanning of third-party websites</li>
          </ul>
          <p>
            We reserve the right to assume exclusive defense and control of any matter subject to indemnification 
            by you, at your expense.
          </p>

          <h2>12. Termination</h2>
          <h3>12.1 Termination by You</h3>
          <p>
            You may terminate your account at any time by cancelling your subscription through your account 
            settings or by contacting support. Upon termination, your right to use the Service will cease immediately.
          </p>

          <h3>12.2 Termination by Us</h3>
          <p>
            We may suspend or terminate your account immediately, without prior notice or liability, for any 
            reason, including but not limited to:
          </p>
          <ul>
            <li>Violation of these Terms</li>
            <li>Fraudulent or illegal activity</li>
            <li>Non-payment of fees</li>
            <li>Conduct that harms other users or the Service</li>
            <li>Extended periods of inactivity</li>
          </ul>

          <h3>12.3 Effect of Termination</h3>
          <p>Upon termination:</p>
          <ul>
            <li>Your license to use the Service ends immediately</li>
            <li>We may delete your account and associated data</li>
            <li>You remain liable for all fees incurred before termination</li>
            <li>Sections 3, 7, 9, 10, 11, 14, and 15 survive termination</li>
          </ul>

          <h2>13. Modifications to Service and Terms</h2>
          <h3>13.1 Service Modifications</h3>
          <p>
            We reserve the right to modify, suspend, or discontinue the Service (or any features) at any time 
            without notice. We shall not be liable to you or any third party for any modification, suspension, 
            or discontinuation.
          </p>

          <h3>13.2 Terms Modifications</h3>
          <p>
            We may modify these Terms at any time. We will notify you of material changes by posting the updated 
            Terms on this page and updating the "Last updated" date. For significant changes, we may also provide 
            notice via email. Your continued use of the Service after changes constitutes acceptance of the 
            modified Terms.
          </p>

          <h2>14. Dispute Resolution</h2>
          <h3>14.1 Governing Law</h3>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of the State of Delaware, 
            United States, without regard to its conflict of law provisions.
          </p>

          <h3>14.2 Arbitration</h3>
          <p>
            Any dispute, claim, or controversy arising out of or relating to these Terms or the Service shall 
            be resolved by binding arbitration administered by the American Arbitration Association under its 
            Commercial Arbitration Rules. Arbitration shall take place in Wilmington, Delaware, or remotely via 
            videoconference. The arbitrator's decision shall be final and binding.
          </p>

          <h3>14.3 Class Action Waiver</h3>
          <p>
            <strong>YOU AGREE THAT ANY DISPUTE RESOLUTION PROCEEDINGS WILL BE CONDUCTED ONLY ON AN INDIVIDUAL 
            BASIS AND NOT IN A CLASS, CONSOLIDATED, OR REPRESENTATIVE ACTION.</strong> You waive any right to 
            participate in a class action lawsuit or class-wide arbitration.
          </p>

          <h3>14.4 Exceptions</h3>
          <p>
            Notwithstanding the above, either party may seek injunctive relief in any court of competent 
            jurisdiction to prevent actual or threatened infringement of intellectual property rights.
          </p>

          <h2>15. General Provisions</h2>
          <ul>
            <li><strong>Entire Agreement:</strong> These Terms, together with our Privacy Policy and any other 
            policies referenced herein, constitute the entire agreement between you and Sentinel Agency regarding 
            the Service.</li>
            <li><strong>Severability:</strong> If any provision of these Terms is found unenforceable, the 
            remaining provisions will remain in full force and effect.</li>
            <li><strong>Waiver:</strong> Our failure to enforce any provision of these Terms shall not constitute 
            a waiver of that provision or any other provision.</li>
            <li><strong>Assignment:</strong> You may not assign these Terms without our prior written consent. 
            We may assign these Terms without restriction.</li>
            <li><strong>Force Majeure:</strong> We shall not be liable for delays or failures in performance 
            resulting from causes beyond our reasonable control.</li>
            <li><strong>Notices:</strong> We may provide notices to you via email, posting on the Service, or 
            other reasonable means. You may provide notice to us at the contact information below.</li>
          </ul>

          <h2>16. Contact Information</h2>
          <p>If you have questions about these Terms, please contact us:</p>
          <ul>
            <li><strong>Email:</strong> <a href="mailto:sentinelservice00@gmail.com" className="text-sage-600 hover:text-sage-700">sentinelservice00@gmail.com</a></li>
            <li><strong>Address:</strong> Sentinel Agency, 123 Legal Street, Suite 100, Wilmington, DE 19801, USA</li>
          </ul>

          {/* Legal Review Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mt-8 not-prose">
            <p className="text-sm text-amber-800">
              <strong>Legal Review Recommended:</strong> These Terms of Service are provided for informational 
              purposes and should be reviewed by qualified legal counsel before publication to ensure compliance 
              with applicable laws and adequate protection for your specific business context.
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
              <Link href="/terms" className="text-sage-600 font-medium">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link>
              <Link href="/cookies" className="hover:text-slate-700">Cookie Policy</Link>
              <Link href="/disclaimer" className="hover:text-slate-700">Disclaimer</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
