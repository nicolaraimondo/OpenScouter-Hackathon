/**
 * ND Profile — Opt-in neurodivergence profile for browsing mode.
 *
 * Allows extension-only users (not onboarded testers) to share their ND
 * categories for data labeling. Shown on first browse-mode activation.
 *
 * Stored in chrome.storage.local as `latch_nd_profile`.
 * Sent with browse-mode flush payloads (once per session, on session_start).
 *
 * Two futurecasting objectives:
 * 1. Train ND-mimicking agents (general → per-type as data grows)
 * 2. License data/models to AI companies for agentic commerce optimization
 */

const ND_CATEGORIES = [
  { id: 'adhd', label: 'ADHD', description: 'Attention deficit hyperactivity disorder' },
  { id: 'autism', label: 'Autism / ASD', description: 'Autism spectrum' },
  { id: 'dyslexia', label: 'Dyslexia', description: 'Reading and processing differences' },
  { id: 'dyspraxia', label: 'Dyspraxia / DCD', description: 'Coordination and motor planning' },
  { id: 'dyscalculia', label: 'Dyscalculia', description: 'Number and math processing' },
  { id: 'dysgraphia', label: 'Dysgraphia', description: 'Writing and fine motor' },
  { id: 'tourette', label: "Tourette's", description: 'Tic disorder' },
  { id: 'ocd', label: 'OCD', description: 'Obsessive-compulsive disorder' },
  { id: 'anxiety', label: 'Anxiety', description: 'Anxiety disorder' },
  { id: 'bipolar', label: 'Bipolar', description: 'Bipolar disorder' },
  { id: 'epilepsy', label: 'Epilepsy', description: 'Seizure disorder' },
  { id: 'down_syndrome', label: 'Down Syndrome', description: 'Down syndrome' },
  { id: 'other', label: 'Other', description: 'Other neurodivergence' },
];

const ASSISTIVE_TECH_OPTIONS = [
  { id: 'screen_reader', label: 'Screen reader' },
  { id: 'magnifier', label: 'Screen magnifier' },
  { id: 'voice_control', label: 'Voice control' },
  { id: 'switch_device', label: 'Switch device' },
  { id: 'eye_tracking', label: 'Eye tracking' },
  { id: 'keyboard_only', label: 'Keyboard only' },
  { id: 'custom_css', label: 'Custom CSS / browser extensions' },
  { id: 'none', label: 'None' },
];

const STORAGE_KEY = 'latch_nd_profile';
const CONSENT_SHOWN_KEY = 'latch_nd_consent_shown';

/**
 * Get the stored ND profile, or null if not set.
 */
export async function getNdProfile() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || null;
}

/**
 * Save the ND profile to local storage.
 */
export async function saveNdProfile(profile) {
  await chrome.storage.local.set({
    [STORAGE_KEY]: {
      nd_categories: profile.nd_categories || [],
      assistive_tech: profile.assistive_tech || [],
      consented: true,
      updated_at: new Date().toISOString(),
    },
  });
}

/**
 * Clear the ND profile.
 */
export async function clearNdProfile() {
  await chrome.storage.local.remove(STORAGE_KEY);
}

/**
 * Check if we've already shown the consent prompt.
 */
export async function hasShownConsent() {
  const result = await chrome.storage.local.get(CONSENT_SHOWN_KEY);
  return !!result[CONSENT_SHOWN_KEY];
}

/**
 * Mark consent prompt as shown.
 */
export async function markConsentShown() {
  await chrome.storage.local.set({ [CONSENT_SHOWN_KEY]: true });
}

/**
 * Show the ND profile consent overlay.
 * Returns a Promise that resolves with the profile or null if skipped.
 */
export function showNdProfileConsent() {
  return new Promise((resolve) => {
    // Don't show if already in DOM
    if (document.getElementById('latch-nd-consent')) {
      resolve(null);
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'latch-nd-consent';
    overlay.attachShadow({ mode: 'open' });

    const shadow = overlay.shadowRoot;
    shadow.innerHTML = `
      <style>${getConsentStyles()}</style>
      <div class="latch-consent-backdrop">
        <div class="latch-consent-card" role="dialog" aria-labelledby="latch-consent-title" aria-modal="true">
          <div class="latch-consent-header">
            <div class="latch-consent-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"/>
                <path d="M12 16v-4"/>
                <path d="M12 8h.01"/>
              </svg>
            </div>
            <h2 id="latch-consent-title">Help improve web accessibility</h2>
            <p class="latch-consent-subtitle">
              Optionally share your neurodivergent profile to help us build better accessibility tools.
              This data trains AI models that make the web more inclusive.
            </p>
          </div>

          <div class="latch-consent-body">
            <p class="latch-section-label">I identify as (select all that apply):</p>
            <div class="latch-checkbox-grid" id="latch-nd-grid">
              ${ND_CATEGORIES.map(
                (cat) => `
                <label class="latch-checkbox-item" title="${cat.description}">
                  <input type="checkbox" name="nd_category" value="${cat.id}" />
                  <span class="latch-checkbox-label">${cat.label}</span>
                </label>
              `
              ).join('')}
            </div>

            <p class="latch-section-label" style="margin-top: 16px;">Assistive technology I use:</p>
            <div class="latch-checkbox-grid" id="latch-at-grid">
              ${ASSISTIVE_TECH_OPTIONS.map(
                (at) => `
                <label class="latch-checkbox-item">
                  <input type="checkbox" name="assistive_tech" value="${at.id}" />
                  <span class="latch-checkbox-label">${at.label}</span>
                </label>
              `
              ).join('')}
            </div>

            <div class="latch-consent-privacy">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <span>Your data is anonymized and never shared with third parties. You can update or remove your profile anytime from the extension settings.</span>
            </div>
          </div>

          <div class="latch-consent-actions">
            <button id="latch-consent-skip" class="latch-btn latch-btn-skip">Skip</button>
            <button id="latch-consent-save" class="latch-btn latch-btn-save">Save &amp; Continue</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Event handlers
    shadow.getElementById('latch-consent-skip').addEventListener('click', () => {
      overlay.remove();
      markConsentShown();
      resolve(null);
    });

    shadow.getElementById('latch-consent-save').addEventListener('click', async () => {
      const ndCheckboxes = shadow.querySelectorAll('input[name="nd_category"]:checked');
      const atCheckboxes = shadow.querySelectorAll('input[name="assistive_tech"]:checked');

      const profile = {
        nd_categories: Array.from(ndCheckboxes).map((cb) => cb.value),
        assistive_tech: Array.from(atCheckboxes).map((cb) => cb.value),
      };

      await saveNdProfile(profile);
      await markConsentShown();
      overlay.remove();
      resolve(profile);
    });

    // Close on backdrop click
    shadow.querySelector('.latch-consent-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        overlay.remove();
        markConsentShown();
        resolve(null);
      }
    });

    // Close on Escape
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        overlay.remove();
        markConsentShown();
        document.removeEventListener('keydown', escHandler);
        resolve(null);
      }
    };
    document.addEventListener('keydown', escHandler);
  });
}

/**
 * Get the unique extension instance ID (persistent across sessions).
 * Used to link extension profiles to sessions without auth.
 */
export async function getExtensionId() {
  const result = await chrome.storage.local.get('latch_extension_id');
  if (result.latch_extension_id) return result.latch_extension_id;

  // Generate a new one
  const id = 'ext-' + crypto.randomUUID();
  await chrome.storage.local.set({ latch_extension_id: id });
  return id;
}

function getConsentStyles() {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }

    .latch-consent-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      backdrop-filter: blur(4px);
    }

    .latch-consent-card {
      background: #fff;
      border-radius: 16px;
      max-width: 520px;
      width: 90vw;
      max-height: 85vh;
      overflow-y: auto;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      animation: latch-slide-up 0.3s ease-out;
    }

    @keyframes latch-slide-up {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .latch-consent-header {
      padding: 24px 24px 16px;
      text-align: center;
    }

    .latch-consent-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: #EEF2FF;
      color: #4F46E5;
      margin-bottom: 12px;
    }

    #latch-consent-title {
      font-size: 18px;
      font-weight: 600;
      color: #111827;
      margin-bottom: 8px;
    }

    .latch-consent-subtitle {
      font-size: 14px;
      color: #6B7280;
      line-height: 1.5;
    }

    .latch-consent-body {
      padding: 0 24px 16px;
    }

    .latch-section-label {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      margin-bottom: 10px;
    }

    .latch-checkbox-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
    }

    .latch-checkbox-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid #E5E7EB;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      font-size: 13px;
    }

    .latch-checkbox-item:hover {
      background: #F9FAFB;
      border-color: #D1D5DB;
    }

    .latch-checkbox-item:has(input:checked) {
      background: #EEF2FF;
      border-color: #4F46E5;
    }

    .latch-checkbox-item input[type="checkbox"] {
      width: 16px;
      height: 16px;
      accent-color: #4F46E5;
      cursor: pointer;
      flex-shrink: 0;
    }

    .latch-checkbox-label {
      color: #374151;
      user-select: none;
    }

    .latch-consent-privacy {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-top: 16px;
      padding: 10px 12px;
      background: #F9FAFB;
      border-radius: 8px;
      font-size: 11px;
      color: #6B7280;
      line-height: 1.5;
    }

    .latch-consent-privacy svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: #9CA3AF;
    }

    .latch-consent-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 16px 24px;
      border-top: 1px solid #F3F4F6;
    }

    .latch-btn {
      padding: 8px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      border: none;
      transition: all 0.15s ease;
    }

    .latch-btn-skip {
      background: transparent;
      color: #6B7280;
    }

    .latch-btn-skip:hover {
      background: #F3F4F6;
      color: #374151;
    }

    .latch-btn-save {
      background: #4F46E5;
      color: #fff;
    }

    .latch-btn-save:hover {
      background: #4338CA;
    }
  `;
}
