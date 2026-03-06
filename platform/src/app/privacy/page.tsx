import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — OpenScouter',
  description: 'Privacy policy for the OpenScouter platform and Latch browser extension.',
};

export default function PrivacyPolicyPage() {
  return (
    <main id="main-content" className="min-h-screen bg-[#0A0E1A] text-[#E5E9F0] px-6 py-16 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-2">Privacy Policy</h1>
      <p className="text-sm text-[#6B7B8D] mb-10">Last updated: 5 March 2026</p>

      <div className="space-y-8 text-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">1. Who We Are</h2>
          <p>
            OpenScouter is a B2B accessibility testing platform that connects businesses with
            neurodivergent testers. The &ldquo;Latch&rdquo; browser extension is the companion
            tool testers use during managed testing sessions.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">2. When We Collect Data</h2>
          <p>
            The Latch extension only collects data during managed testing sessions that the tester
            explicitly consents to. When no session is active, the extension is completely dormant
            and collects no data whatsoever. The extension&apos;s content script is only injected
            into the page being tested, not into any other websites.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">3. What Data We Collect</h2>
          <p className="mb-3">During an active testing session, the following data may be collected:</p>

          <h3 className="font-semibold text-white mt-4 mb-2">Interaction Data (always collected)</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Mouse cursor position and movement velocity</li>
            <li>Click events with page element identifiers (CSS selectors, tag names)</li>
            <li>Rage click detection (repeated rapid clicks)</li>
            <li>Hover duration on page elements</li>
            <li>Scroll position and depth percentage</li>
            <li>Keyboard tab navigation events</li>
            <li>Input focus events (element type only, not values entered)</li>
            <li>Page URLs visited during the testing session</li>
            <li>SPA navigation events (route changes)</li>
            <li>JavaScript errors encountered on the tested page</li>
          </ul>

          <h3 className="font-semibold text-white mt-4 mb-2">Voice Data (opt-in, requires microphone permission)</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Voice transcripts via the browser&apos;s built-in Speech Recognition API</li>
            <li>Audio recordings in 30-second segments</li>
            <li>Transcript confidence scores</li>
          </ul>

          <h3 className="font-semibold text-white mt-4 mb-2">Facial Emotion Data (opt-in, requires camera permission and local AI server)</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Emotion scores (angry, disgust, fear, happy, sad, surprise, neutral) computed locally</li>
            <li>Dominant emotion classification</li>
            <li>Raw webcam frames are processed locally and never stored or transmitted — only the resulting emotion scores are sent to our servers</li>
          </ul>

          <h3 className="font-semibold text-white mt-4 mb-2">Screenshots (user-initiated only)</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Screenshots are captured only when the tester explicitly clicks the &ldquo;Flag&rdquo; button to report an accessibility issue</li>
            <li>The tester can preview the screenshot before submission</li>
          </ul>

          <h3 className="font-semibold text-white mt-4 mb-2">Session Metadata</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Session duration</li>
            <li>Browser user agent string</li>
            <li>Viewport dimensions</li>
            <li>Which capture streams were active (cursor, voice, face)</li>
            <li>Post-session feedback (rating, comments, willingness to repeat)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">4. What We Do NOT Collect</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Form input values, passwords, or personal data entered on pages</li>
            <li>Keystroke data (only Tab navigation is tracked)</li>
            <li>Clipboard content</li>
            <li>Cookies or authentication tokens from the tested website</li>
            <li>Browsing history outside of the testing session</li>
            <li>Any data when no testing session is active</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">5. How We Use Your Data</h2>
          <p>
            All collected data is used exclusively for accessibility analysis of the tested website.
            The data is provided to the business that commissioned the accessibility test to help
            them identify and fix accessibility barriers on their website or application.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">6. Data Sharing</h2>
          <p>
            Session data is shared only with the business that commissioned the testing session.
            We do not sell, rent, or share your data with any other third parties. We do not use
            your data for advertising or profiling purposes.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">7. Data Storage and Security</h2>
          <p>
            All data is transmitted over HTTPS and stored securely in our database with
            row-level security policies. Session tokens are used for authentication and are
            ephemeral — they exist only for the duration of the testing session.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">8. Data Retention</h2>
          <p>
            Testing session data is retained for the duration needed by the commissioning business
            to complete their accessibility review. Testers may request deletion of their data at
            any time by contacting us.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">9. Your Rights</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>You can opt out of voice and facial capture before each session</li>
            <li>You can take a break at any time, which pauses all recording</li>
            <li>You can end any session at any time</li>
            <li>You can request deletion of your data by contacting us at privacy@openscouter.com</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">10. Contact</h2>
          <p>
            For privacy-related questions or data deletion requests, contact us at{' '}
            <a href="mailto:privacy@openscouter.com" className="text-[#00D4AA] hover:underline">
              privacy@openscouter.com
            </a>.
          </p>
        </section>
      </div>
    </main>
  );
}
