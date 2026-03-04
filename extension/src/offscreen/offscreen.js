/**
 * Offscreen Document — Audio recording via MediaRecorder.
 *
 * Manifest V3 service workers cannot access MediaRecorder.
 * This offscreen document handles audio recording in 30-second chunks,
 * sending audio blobs back to the background worker for upload.
 */

let mediaRecorder = null;
let audioStream = null;
let chunks = [];
let chunkInterval = null;

const CHUNK_DURATION_MS = 30000; // 30 seconds

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_AUDIO_RECORDING') {
    startRecording().then(() => sendResponse({ success: true })).catch((err) => {
      console.warn('Latch offscreen: Failed to start recording:', err.message);
      sendResponse({ success: false });
    });
    return true;
  }

  if (message.type === 'STOP_AUDIO_RECORDING') {
    stopRecording();
    sendResponse({ success: true });
  }
});

async function startRecording() {
  audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

  mediaRecorder = new MediaRecorder(audioStream, {
    mimeType: 'audio/webm;codecs=opus',
  });

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  mediaRecorder.onstop = () => {
    if (chunks.length > 0) {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      chunks = [];
      // Send blob as array buffer to background for upload
      blob.arrayBuffer().then((buffer) => {
        chrome.runtime.sendMessage({
          type: 'AUDIO_CHUNK_READY',
          buffer: Array.from(new Uint8Array(buffer)),
          mimeType: 'audio/webm',
          timestamp: Date.now(),
        });
      });
    }
  };

  mediaRecorder.start();

  // Stop and restart every 30 seconds to create chunks
  chunkInterval = setInterval(() => {
    if (mediaRecorder?.state === 'recording') {
      mediaRecorder.stop();
      mediaRecorder.start();
    }
  }, CHUNK_DURATION_MS);
}

function stopRecording() {
  clearInterval(chunkInterval);
  if (mediaRecorder?.state === 'recording') {
    mediaRecorder.stop();
  }
  audioStream?.getTracks().forEach((t) => t.stop());
  mediaRecorder = null;
  audioStream = null;
}
