"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, XCircle, Mic, Monitor, AlertTriangle } from "lucide-react";

type CheckStatus = "pending" | "granted" | "denied";

export default function PreTestBriefingPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.id as string;

  const [micStatus, setMicStatus] = useState<CheckStatus>("pending");
  const [screenStatus, setScreenStatus] = useState<CheckStatus>("pending");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [urlReachable, _setUrlReachable] = useState(true);

  // Mock test data
  const testData = {
    title: "Checkout flow for a fintech app",
    duration: "15-25 minutes",
    recorded: "Screen, mouse movements, and think-aloud audio. No webcam.",
    url: "https://demo.openscouter.com/checkout",
  };

  useEffect(() => {
    // Check microphone permission
    async function checkMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setMicStatus("granted");
      } catch {
        setMicStatus("denied");
      }
    }

    // Check screen recording capability
    async function checkScreen() {
      if (navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices) {
        setScreenStatus("granted");
      } else {
        setScreenStatus("denied");
      }
    }

    checkMic();
    checkScreen();
  }, []);

  const canStart = screenStatus !== "denied";

  function StatusIcon({ status }: { status: CheckStatus }) {
    if (status === "granted") return <CheckCircle2 className="h-5 w-5 text-success" />;
    if (status === "denied") return <XCircle className="h-5 w-5 text-destructive" />;
    return <div className="h-5 w-5 rounded-full border-2 border-border animate-pulse" />;
  }

  function handleStart() {
    router.push(`/session/${sessionId}/live`);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg space-y-6">
        {/* Logo */}
        <div className="flex flex-col items-center space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-sm">
            OS
          </div>
          <h1 className="text-lg font-semibold">Pre-Test Briefing</h1>
        </div>

        {/* Briefing card */}
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What you&apos;ll test</p>
              <p className="text-sm font-medium">{testData.title}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Duration</p>
              <p className="text-sm">{testData.duration}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What&apos;s recorded</p>
              <p className="text-sm">{testData.recorded}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">How to pause or stop</p>
              <p className="text-sm">Use the floating toolbar at the bottom of the screen. You can pause, take a break, or stop at any time.</p>
            </div>
          </CardContent>
        </Card>

        {/* Equipment checks */}
        <Card>
          <CardContent className="space-y-3 pt-6">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Equipment Check</p>

            <div className="flex items-center gap-3">
              <StatusIcon status={micStatus} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Microphone</span>
                </div>
                {micStatus === "denied" && (
                  <p className="text-xs text-amber-500 mt-0.5">
                    Audio is off. Your test is still valid but think-aloud comments add extra value.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <StatusIcon status={screenStatus} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Screen Recording</span>
                </div>
                {screenStatus === "denied" && (
                  <p className="text-xs text-destructive mt-0.5">
                    Screen recording is required. Please allow screen recording in your browser settings and refresh this page.
                  </p>
                )}
              </div>
            </div>

            {!urlReachable && (
              <div className="flex items-start gap-2 bg-destructive/10 border border-destructive/25 rounded-lg px-3 py-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">
                  We can&apos;t reach the test website right now. This is not your fault. Try again in a few minutes, or contact support.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reminder */}
        <div className="bg-primary/5 border border-primary/20 rounded-lg px-4 py-3">
          <p className="text-sm text-foreground">
            There are no right or wrong answers. Just use the website normally and say what you notice.
          </p>
        </div>

        {/* CTA */}
        <Button
          className="w-full"
          size="lg"
          onClick={handleStart}
          disabled={!canStart}
        >
          I understand, let&apos;s start
        </Button>
      </div>
    </div>
  );
}
