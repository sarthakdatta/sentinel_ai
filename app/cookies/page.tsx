import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description:
    'Learn about the cookies used on sentinel-agency.com, including essential, analytics, and preference cookies.',
  alternates: { canonical: 'https://sentinel-agency.com/cookies' },
  openGraph: {
    title: 'Cookie Policy | Sentinel',
    description:
      'Learn about the cookies used on sentinel-agency.com.',
    url: 'https://sentinel-agency.com/cookies',
  },
};

// Icons
const ShieldIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

export default function CookiePolicyPage() {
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
          <h1 className="font-display text-4xl text-slate-900 mb-4">Cookie Policy</h1>
          <p className="text-slate-500 text-lg mb-8">Last updated: January 1, 2026</p>

          <h2>1. What Are Cookies?</h2>
          <p>
            Cookies are small text files that are stored on your device when you visit a website. They help 
            websites remember your preferences, understand how you use the site, and provide personalized 
            experiences.
          </p>

          <h2>2. How We Use Cookies</h2>
          <p>
            Sentinel uses cookies and similar technologies for various purposes:
          </p>

          <h3>2.1 Essential Cookies</h3>
          <p>
            These cookies are necessary for the website to function properly. They enable core functionality 
            like security, authentication, and accessibility.
          </p>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-3 text-left">Cookie Name</th>
                <th className="border border-slate-200 p-3 text-left">Purpose</th>
                <th className="border border-slate-200 p-3 text-left">Duration</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-200 p-3 font-mono text-sm">auth_token</td>
                <td className="border border-slate-200 p-3">User authentication and session management</td>
                <td className="border border-slate-200 p-3">7 days</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3 font-mono text-sm">session_id</td>
                <td className="border border-slate-200 p-3">Session identification</td>
                <td className="border border-slate-200 p-3">Session</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3 font-mono text-sm">csrf_token</td>
                <td className="border border-slate-200 p-3">Security - prevents cross-site request forgery</td>
                <td className="border border-slate-200 p-3">Session</td>
              </tr>
            </tbody>
          </table>

          <h3>2.2 Functional Cookies</h3>
          <p>
            These cookies enable enhanced functionality and personalization, such as remembering your 
            preferences and settings.
          </p>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-3 text-left">Cookie Name</th>
                <th className="border border-slate-200 p-3 text-left">Purpose</th>
                <th className="border border-slate-200 p-3 text-left">Duration</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-200 p-3 font-mono text-sm">theme_preference</td>
                <td className="border border-slate-200 p-3">Remembers your preferred color theme</td>
                <td className="border border-slate-200 p-3">1 year</td>
              </tr>
              <tr>
                <td className="border border-slate-200 p-3 font-mono text-sm">locale</td>
                <td className="border border-slate-200 p-3">Stores your language/region preference</td>
                <td className="border border-slate-200 p-3">1 year</td>
              </tr>
            </tbody>
          </table>

          <h3>2.3 Analytics Cookies</h3>
          <p>
            We may use analytics cookies to understand how visitors interact with our website. This helps 
            us improve our service.
          </p>
          <div className="bg-sage-50 border border-sage-200 rounded-xl p-6 my-6">
            <p className="text-sage-800 mb-0">
              <strong>Note:</strong> As of our current version, Sentinel does not use third-party 
              analytics services or tracking cookies. We prioritize your privacy and only collect data 
              necessary to provide our service.
            </p>
          </div>

          <h2>3. Third-Party Cookies</h2>
          <p>
            When you use our service, certain third-party services may set their own cookies:
          </p>
          <ul>
            <li>
              <strong>Stripe (Payment Processing):</strong> Sets cookies necessary for secure payment 
              processing. See <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Stripe's Privacy Policy</a>.
            </li>
            <li>
              <strong>Google OAuth (Optional Login):</strong> If you sign in with Google, Google may 
              set cookies for authentication. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Google's Privacy Policy</a>.
            </li>
          </ul>

          <h2>4. Local Storage</h2>
          <p>
            In addition to cookies, we use your browser's local storage to store:
          </p>
          <ul>
            <li>Authentication tokens for keeping you logged in</li>
            <li>User interface preferences</li>
            <li>Cached data for improved performance</li>
          </ul>

          <h2>5. Managing Cookies</h2>
          <p>
            You have control over cookies. You can:
          </p>

          <h3>5.1 Browser Settings</h3>
          <p>
            Most web browsers allow you to manage cookies through their settings. You can typically:
          </p>
          <ul>
            <li>View and delete existing cookies</li>
            <li>Block all cookies or certain types of cookies</li>
            <li>Set preferences for specific websites</li>
          </ul>
          <p>
            Note that blocking essential cookies may affect the functionality of our service.
          </p>

          <h3>5.2 Browser-Specific Instructions</h3>
          <ul>
            <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Google Chrome</a></li>
            <li><a href="https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Mozilla Firefox</a></li>
            <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Safari</a></li>
            <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Microsoft Edge</a></li>
          </ul>

          <h2>6. Do Not Track</h2>
          <p>
            Some browsers have a "Do Not Track" feature that signals to websites that you don't want to 
            have your online activity tracked. We respect Do Not Track signals and do not track users 
            who have enabled this feature.
          </p>

          <h2>7. Updates to This Policy</h2>
          <p>
            We may update this Cookie Policy from time to time to reflect changes in technology, legislation, 
            or our practices. We will post the updated policy on this page with a new "Last updated" date.
          </p>

          <h2>8. Contact Us</h2>
          <p>
            If you have questions about our use of cookies, please contact us at:
          </p>
          <ul>
            <li>Email: sentinelservice00@gmail.com</li>
            <li>Address: 123 Legal Street, Suite 100, Wilmington, DE 19801</li>
          </ul>

          <h2>9. More Information</h2>
          <p>
            For more information about cookies and how to manage them, visit:
          </p>
          <ul>
            <li><a href="https://www.allaboutcookies.org/" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">All About Cookies</a></li>
            <li><a href="https://www.youronlinechoices.com/" target="_blank" rel="noopener noreferrer" className="text-sage-600 hover:text-sage-700">Your Online Choices</a></li>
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
              <Link href="/terms" className="hover:text-slate-700">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link>
              <Link href="/cookies" className="text-sage-600 font-medium">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}






