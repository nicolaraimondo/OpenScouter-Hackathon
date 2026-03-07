/**
 * FaceTracker — Stream 3: Facial emotion analysis via DeepFace API.
 *
 * Captures webcam frames every 2 seconds, encodes as base64 JPEG,
 * and POSTs to the cloud DeepFace server (default: deepface.openscouter.com/analyze).
 * Override with chrome.storage.local `latch_deepface_url` for local dev.
 *
 * Returns 7 emotion scores (angry, disgust, fear, happy, sad, surprise, neutral)
 * plus the dominant emotion. Each signal is tagged with the DOM element
 * under the cursor for element-level correlation.
 *
 * Raw webcam frames are sent for processing but never stored.
 */

import { getElementSelector } from './element-context.js';
import { pushFaceSignal } from './event-buffer.js';
import { sessionTime, isPaused } from './session-clock.js';

const CAPTURE_INTERVAL_MS = 2000;

let videoElement = null;
let videoStream = null;
let canvasElement = null;
let canvasCtx = null;
let captureTimer = null;
let isRunning = false;
let isAnalyzing = false;

export async function start() {
  // Pre-flight: check if DeepFace is configured and reachable via background worker
  // (content scripts can't fetch localhost due to page CSP restrictions)
  const pingResult = await new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'DEEPFACE_PING' }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ success: false, error: chrome.runtime.lastError.message });
      } else {
        resolve(resp || { success: false, error: 'No response' });
      }
    });
  });
  if (!pingResult.success) {
    console.warn('Latch: DeepFace not available — emotion tracking disabled:', pingResult.error);
    return;
  }
  console.log('Latch: DeepFace server reachable, starting face tracking');

  // 1. Create hidden video element for webcam
  videoElement = document.createElement('video');
  videoElement.setAttribute('autoplay', '');
  videoElement.setAttribute('playsinline', '');
  videoElement.style.cssText =
    'position:fixed;top:-9999px;left:-9999px;width:320px;height:240px;pointer-events:none;';
  document.body.appendChild(videoElement);

  videoStream = await navigator.mediaDevices.getUserMedia({
    video: { width: 320, height: 240 },
  });
  videoElement.srcObject = videoStream;
  await videoElement.play();

  // 2. Create hidden canvas for frame capture
  canvasElement = document.createElement('canvas');
  canvasElement.width = 320;
  canvasElement.height = 240;
  canvasCtx = canvasElement.getContext('2d');

  // 3. Start capture loop
  isRunning = true;
  captureTimer = setInterval(captureAndAnalyze, CAPTURE_INTERVAL_MS);
}

async function captureAndAnalyze() {
  if (!isRunning || isPaused() || isAnalyzing) return;
  if (!videoElement || videoElement.readyState < 2) return;

  isAnalyzing = true;

  try {
    // Draw current frame to canvas and encode as JPEG
    canvasCtx.drawImage(videoElement, 0, 0, 320, 240);
    const base64 = canvasElement.toDataURL('image/jpeg', 0.7);

    // Route through background worker to bypass CORS restrictions
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { type: 'DEEPFACE_ANALYZE', img: base64 },
        (resp) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (!resp?.success) {
            reject(new Error(resp?.error || 'DeepFace request failed'));
          } else {
            resolve(resp.data);
          }
        }
      );
    });

    // DeepFace returns results as an array; extract first face
    const face = Array.isArray(response) ? response[0] : response;
    const emotions = face?.emotion;
    const dominant = face?.dominant_emotion;

    if (emotions && dominant) {
      pushFaceSignal({
        timestamp: sessionTime() / 1000, // convert ms to seconds
        emotions,
        dominant_emotion: dominant,
        element_selector: getElementSelector(),
      });
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn('Latch: deepface_unavailable (timeout)');
    } else {
      console.warn('Latch: deepface_unavailable:', err.message);
    }
    // Skip this frame — never block other capture streams
  } finally {
    isAnalyzing = false;
  }
}

export function stop() {
  isRunning = false;
  if (captureTimer) {
    clearInterval(captureTimer);
    captureTimer = null;
  }
  videoStream?.getTracks().forEach((t) => t.stop());
  videoElement?.remove();
  videoElement = null;
  videoStream = null;
  canvasElement = null;
  canvasCtx = null;
}

export function isActive() {
  return isRunning;
}
