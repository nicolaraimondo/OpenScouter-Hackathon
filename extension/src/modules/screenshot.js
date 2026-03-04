/**
 * Screenshot — Captures visible tab screenshot via background service worker.
 * Returns a base64 data URL for use in flag workflow.
 */

export function captureScreenshot() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'CAPTURE_SCREENSHOT' }, (response) => {
      if (chrome.runtime.lastError || !response?.dataUrl) {
        resolve(null);
      } else {
        resolve(response.dataUrl);
      }
    });
  });
}
