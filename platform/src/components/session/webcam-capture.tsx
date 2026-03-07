"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Camera, CameraOff } from "lucide-react";
import type { FaceSignal } from "@/lib/web-tracker/types";

interface WebcamCaptureProps {
  isActive: boolean;
  /** Called when a facial emotion signal is ready */
  onFaceSignal: (signal: FaceSignal) => void;
  /** Current element selector from iframe tracker */
  currentElement: string;
  /** Current session time in ms */
  sessionTime: () => number;
}

const CAPTURE_INTERVAL_MS = 2000; // Every 2 seconds (same as extension)
const JPEG_QUALITY = 0.7;

/**
 * WebcamCapture — Facial emotion capture via webcam + DeepFace.
 *
 * Port of extension/src/modules/face-tracker.js.
 * Captures webcam frames, sends base64 JPEG to /api/proxy/deepface,
 * receives 7-emotion scores and tags with current element selector.
 *
 * Shows a small PiP webcam preview with toggle to hide.
 */
export function WebcamCapture({
  isActive,
  onFaceSignal,
  currentElement,
  sessionTime,
}: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAnalyzingRef = useRef(false);
  const [showPreview, setShowPreview] = useState(true);
  const [hasPermission, setHasPermission] = useState(false);

  // Start webcam
  const startWebcam = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 320, height: 240 },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasPermission(true);

      // Start frame capture interval
      intervalRef.current = setInterval(captureFrame, CAPTURE_INTERVAL_MS);
    } catch (err) {
      console.warn("[webcam-capture] Camera permission denied:", err);
      setHasPermission(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop webcam
  const stopWebcam = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setHasPermission(false);
  }, []);

  // Capture a frame and send to DeepFace
  const captureFrame = useCallback(async () => {
    if (isAnalyzingRef.current) return; // Skip if previous analysis still running
    if (!videoRef.current || videoRef.current.readyState < 2) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 320;
    canvas.height = 240;
    ctx.drawImage(video, 0, 0, 320, 240);

    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const base64 = dataUrl.split(",")[1];
    if (!base64) return;

    isAnalyzingRef.current = true;

    try {
      const response = await fetch("/api/proxy/deepface", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          img: base64,
          session_id: "web", // Validated server-side via token
          token: "web",
        }),
      });

      if (!response.ok) {
        isAnalyzingRef.current = false;
        return;
      }

      const result = await response.json();

      if (result.emotions) {
        const signal: FaceSignal = {
          timestamp: sessionTime() / 1000, // Convert ms to seconds
          emotions: result.emotions,
          dominant_emotion: result.dominant_emotion || "neutral",
          element_selector: currentElement || "",
        };
        onFaceSignal(signal);
      }
    } catch {
      // DeepFace unavailable — silently skip
    }

    isAnalyzingRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentElement, sessionTime, onFaceSignal]);

  // React to isActive changes
  useEffect(() => {
    if (isActive) {
      startWebcam();
    } else {
      stopWebcam();
    }

    return () => {
      stopWebcam();
    };
  }, [isActive, startWebcam, stopWebcam]);

  if (!isActive) return null;

  return (
    <>
      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* PiP webcam preview */}
      {hasPermission && (
        <div className="absolute bottom-14 right-4 z-30">
          {showPreview && (
            <div className="h-24 w-32 overflow-hidden rounded-lg border border-white/10 bg-black shadow-lg">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="mt-1 flex h-6 w-6 items-center justify-center rounded bg-white/10 text-white/50 hover:text-white/80 transition-colors"
            aria-label={showPreview ? "Hide webcam preview" : "Show webcam preview"}
          >
            {showPreview ? (
              <CameraOff className="h-3 w-3" />
            ) : (
              <Camera className="h-3 w-3" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
