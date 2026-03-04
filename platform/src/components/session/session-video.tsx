"use client";

import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Monitor, Camera, CameraOff } from "lucide-react";

interface SessionVideoProps {
  targetUrl?: string;
  isRecording: boolean;
}

export function SessionVideo({ targetUrl, isRecording }: SessionVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const webcamRef = useRef<HTMLVideoElement>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const [showWebcam, setShowWebcam] = useState(true);
  const [isSharing, setIsSharing] = useState(false);

  // Stop all media tracks on unmount
  useEffect(() => {
    return () => {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function startScreenShare() {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      screenStreamRef.current = stream;
      setIsSharing(true);

      // Start webcam for facial tracking
      const webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 320, height: 240 },
        audio: true,
      });
      if (webcamRef.current) {
        webcamRef.current.srcObject = webcamStream;
      }
      webcamStreamRef.current = webcamStream;
    } catch (err) {
      console.error("Screen share failed:", err);
    }
  }

  return (
    <div className="relative h-full bg-black/50 flex items-center justify-center">
      {/* Main video — screen share */}
      {isSharing ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex flex-col items-center gap-4">
          <Monitor className="h-16 w-16 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {targetUrl
              ? `Share your screen to start testing: ${targetUrl}`
              : "Waiting for session to start..."}
          </p>
          {isRecording && (
            <Button onClick={startScreenShare}>
              <Monitor className="h-4 w-4 mr-2" />
              Share Screen
            </Button>
          )}
        </div>
      )}

      {/* Webcam overlay — picture-in-picture */}
      {showWebcam && (
        <div className="absolute bottom-4 right-4 h-32 w-44 border border-border bg-black overflow-hidden">
          <video
            ref={webcamRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Webcam toggle */}
      <button
        onClick={() => setShowWebcam(!showWebcam)}
        className="absolute bottom-4 right-52 flex h-8 w-8 items-center justify-center bg-background/80 text-foreground hover:bg-background transition-colors"
        aria-label={showWebcam ? "Hide webcam" : "Show webcam"}
      >
        {showWebcam ? (
          <Camera className="h-4 w-4" />
        ) : (
          <CameraOff className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}
