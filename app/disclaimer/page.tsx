import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description:
    'Important legal disclaimers about Sentinel. Sentinel is not a law firm and does not provide legal advice. Read our full disclaimer.',
  alternates: { canonical: 'https://sentinel-agency.com/disclaimer' },
  openGraph: {
    title: 'Disclaimer | Sentinel',
    description:
      'Important legal disclaimers about Sentinel.',
    url: 'https://sentinel-agency.com/disclaimer',
  },
};

// Icons
const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const AlertIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
  </svg>
);

export default function DisclaimerPage() {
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
          <h1 className="font-display text-4xl text-slate-900 mb-4">Legal Disclaimer</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 17, 2026</p>

          {/* Primary Disclaimer Banner */}
          <div className="bg-red-50 border-2 border-red-300 rounded-xl p-8 mb-10 not-prose">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertIcon />
              </div>
              <div>
                <h2 className="text-xl font-bold text-red-900 mb-3">
                  SENTINEL IS NOT A LAW FIRM
                </h2>
                <p className="text-red-800 mb-4">
                  Sentinel provides automated compliance risk analysis for informational purposes only. 
                  <strong> We do not provide legal advice, legal services, or legal opinions of any kind.</strong>
                </p>
                <p className="text-red-800 font-medium">
                  Nothing on this website or within our Service creates an attorney-client relationship between 
                  you and Sentinel Agency or any of its employees, contractors, or affiliates.
                </p>
              </div>
            </div>
          </div>

          <h2>1. No Legal Advice</h2>
          <p>
            The information, content, reports, scan results, risk scores, findings, recommendations, and any other 
            output provided by Sentinel (collectively, "Information") is provided for <strong>general informational 
            purposes only</strong>. This Information:
          </p>
          <ul>
            <li>Does NOT constitute legal advice</li>
            <li>Does NOT constitute a legal opinion</li>
            <li>Does NOT create an attorney-client relationship</li>
            <li>Is NOT a substitute for the advice of a qualified, licensed attorney</li>
            <li>Should NOT be relied upon as the sole basis for making legal or compliance decisions</li>
          </ul>
          <p>
            <strong>Always consult with a licensed attorney</strong> in your jurisdiction before taking any action 
            based on our Information. Legal advice must be tailored to the specific circumstances of each case, 
            and laws vary significantly between jurisdictions.
          </p>

          <h2>2. No Guarantee of Compliance</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-amber-900 mb-3">COMPLIANCE DISCLAIMER</h3>
            <p className="text-amber-800 text-sm mb-3">
              <strong>Using Sentinel does NOT guarantee compliance</strong> with any law, regulation, standard, 
              or legal requirement, including but not limited to:
            </p>
            <ul className="text-amber-800 text-sm list-disc list-inside space-y-1 mb-3">
              <li>General Data Protection Regulation (GDPR)</li>
              <li>Americans with Disabilities Act (ADA)</li>
              <li>Web Content Accessibility Guidelines (WCAG)</li>
              <li>California Consumer Privacy Act (CCPA/CPRA)</li>
              <li>California Online Privacy Protection Act (CalOPPA)</li>
              <li>Children's Online Privacy Protection Act (COPPA)</li>
              <li>ePrivacy Directive / Cookie Laws</li>
              <li>Any other federal, state, local, or international law or regulation</li>
            </ul>
            <p className="text-amber-800 text-sm">
              Even if our Service reports "no issues found" or a "low risk score," this does NOT mean your website 
              is legally compliant or immune from lawsuits or regulatory action.
            </p>
          </div>

          <h2>3. Limitations of Automated Scanning</h2>
          <p>
            Our automated scanning technology has inherent limitations. You acknowledge and understand that:
          </p>
          <ul>
            <li>
              <strong>Incomplete Detection:</strong> Our scans may not detect all compliance issues on your website. 
              Absence of reported issues does not mean absence of actual issues.
            </li>
            <li>
              <strong>False Positives:</strong> Our scans may identify potential issues that are not actual 
              compliance violations in your specific context.
            </li>
            <li>
              <strong>False Negatives:</strong> Our scans may fail to identify issues that do constitute compliance 
              violations.
            </li>
            <li>
              <strong>Context Limitations:</strong> Our automated analysis cannot assess the full legal context 
              of your business, including contracts, business relationships, user base, geographic scope, or 
              industry-specific requirements.
            </li>
            <li>
              <strong>Temporal Limitations:</strong> Laws and regulations change frequently. Our scanning criteria 
              may not reflect the most current legal requirements at any given time.
            </li>
            <li>
              <strong>Technical Limitations:</strong> Some website elements may not be accessible to our scanner 
              due to technical restrictions, authentication requirements, or dynamic content.
            </li>
          </ul>

          <h2>4. No Guarantee Against Lawsuits</h2>
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-slate-900 mb-3">LAWSUIT DISCLAIMER</h3>
            <p className="text-slate-700 text-sm mb-3">
              <strong>Using Sentinel does NOT protect you from lawsuits, regulatory actions, or legal liability.</strong>
            </p>
            <p className="text-slate-700 text-sm mb-3">
              ADA accessibility lawsuits, GDPR enforcement actions, CCPA violations, and other legal claims may be 
              filed regardless of whether you use our Service. Our Service:
            </p>
            <ul className="text-slate-700 text-sm list-disc list-inside space-y-1">
              <li>Does NOT prevent lawsuits or legal claims from being filed against you</li>
              <li>Does NOT serve as a legal defense in any lawsuit or proceeding</li>
              <li>Does NOT reduce your legal exposure or liability</li>
              <li>Does NOT constitute evidence of good faith compliance efforts in legal proceedings</li>
              <li>Cannot be used to certify compliance to courts, regulators, or third parties</li>
            </ul>
          </div>

          <h2>5. Risk Scores and Risk Levels</h2>
          <p>
            Our risk scores, risk levels, and similar metrics are <strong>proprietary indicators</strong> based on 
            our internal algorithms and heuristics. These metrics:
          </p>
          <ul>
            <li>Are relative assessments, not absolute measures of legal risk</li>
            <li>Do not correlate directly to the likelihood of lawsuits or regulatory action</li>
            <li>Should not be interpreted as predictions of legal outcomes</li>
            <li>May differ from assessments by legal professionals, courts, or regulatory bodies</li>
            <li>Should be used as one input among many in your compliance evaluation</li>
          </ul>
          <p>
            A "low" risk score does not mean low legal risk, and a "high" risk score does not mean a lawsuit is imminent.
          </p>

          <h2>6. Third-Party Information</h2>
          <p>
            Our Service may reference or link to third-party laws, regulations, standards, and guidelines. We do not:
          </p>
          <ul>
            <li>Guarantee the accuracy of our interpretation of these materials</li>
            <li>Provide official or authoritative interpretations of any law</li>
            <li>Warrant that our information reflects current legal requirements</li>
            <li>Endorse or take responsibility for any third-party content</li>
          </ul>
          <p>
            Always refer to official government and regulatory sources and consult with legal counsel for authoritative 
            information about laws and regulations.
          </p>

          <h2>7. User Responsibility</h2>
          <p>
            <strong>You are solely responsible</strong> for your website's compliance with applicable laws and 
            regulations. This includes responsibility for:
          </p>
          <ul>
            <li>Determining which laws apply to your business and website</li>
            <li>Implementing appropriate compliance measures</li>
            <li>Obtaining legal advice from qualified attorneys</li>
            <li>Verifying any findings from our Service before taking action</li>
            <li>Making informed decisions about remediation steps</li>
            <li>Ongoing monitoring and maintenance of compliance</li>
          </ul>

          <h2>8. Professional Advice Recommended</h2>
          <div className="bg-sage-50 border border-sage-200 rounded-xl p-6 my-6 not-prose">
            <h3 className="font-semibold text-sage-900 mb-3">WE STRONGLY RECOMMEND</h3>
            <p className="text-sage-800 text-sm mb-3">
              Before relying on any information from Sentinel, you should:
            </p>
            <ol className="text-sage-800 text-sm list-decimal list-inside space-y-2">
              <li>
                <strong>Consult a licensed attorney</strong> who specializes in privacy law, accessibility law, 
                or the relevant area of compliance
              </li>
              <li>
                <strong>Engage a qualified accessibility consultant</strong> (such as a Certified Professional 
                in Web Accessibility) for ADA/WCAG matters
              </li>
              <li>
                <strong>Conduct a comprehensive legal audit</strong> with professional assistance
              </li>
              <li>
                <strong>Establish an ongoing compliance program</strong> with legal oversight
              </li>
              <li>
                <strong>Document your compliance efforts</strong> with guidance from legal counsel
              </li>
            </ol>
          </div>

          <h2>9. Jurisdictional Variations</h2>
          <p>
            Laws and regulations vary significantly between:
          </p>
          <ul>
            <li>Countries (e.g., EU GDPR vs. US privacy laws)</li>
            <li>States (e.g., California CCPA vs. other US states)</li>
            <li>Industries (e.g., healthcare HIPAA, financial GLBA)</li>
            <li>Business sizes and types</li>
          </ul>
          <p>
            Our Service provides general analysis that may not account for all jurisdictional variations applicable 
            to your specific situation. Legal requirements in your jurisdiction may differ from our general assessments.
          </p>

          <h2>10. No Certification</h2>
          <p>
            Sentinel does not:
          </p>
          <ul>
            <li>Certify websites as compliant with any law or standard</li>
            <li>Issue compliance badges or seals that have legal significance</li>
            <li>Provide documentation that can substitute for legal compliance certification</li>
            <li>Offer insurance or indemnification against compliance claims</li>
          </ul>
          <p>
            Our reports should not be presented to courts, regulators, or third parties as evidence of compliance 
            without appropriate legal context and professional verification.
          </p>

          <h2>11. Changes and Updates</h2>
          <p>
            We may update this Disclaimer at any time. Continued use of our Service after changes constitutes 
            acceptance of the updated Disclaimer. We encourage you to review this page periodically.
          </p>

          <h2>12. Contact</h2>
          <p>
            If you have questions about this Disclaimer, please contact us:
          </p>
          <ul>
            <li><strong>Email:</strong> <a href="mailto:sentinelservice00@gmail.com" className="text-sage-600 hover:text-sage-700">sentinelservice00@gmail.com</a></li>
            <li><strong>Address:</strong> Sentinel Agency, 123 Legal Street, Suite 100, Wilmington, DE 19801, USA</li>
          </ul>

          {/* Final Summary Box */}
          <div className="bg-slate-900 text-white rounded-xl p-8 mt-10 not-prose">
            <h3 className="text-lg font-semibold mb-4">Summary</h3>
            <p className="text-slate-300 text-sm mb-4">
              Sentinel is a helpful tool for identifying potential compliance issues, but it is not a substitute 
              for professional legal advice. Our automated scans have limitations and cannot guarantee compliance 
              or prevent legal action.
            </p>
            <p className="text-white font-medium">
              For legal matters, always work with qualified attorneys who can assess your specific situation.
            </p>
          </div>

          {/* Legal Review Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mt-8 not-prose">
            <p className="text-sm text-amber-800">
              <strong>Legal Review Recommended:</strong> This Disclaimer is provided for informational purposes 
              and should be reviewed by qualified legal counsel before publication to ensure it provides adequate 
              protection for your specific business context.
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
              <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link>
              <Link href="/cookies" className="hover:text-slate-700">Cookie Policy</Link>
              <Link href="/disclaimer" className="text-sage-600 font-medium">Disclaimer</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
