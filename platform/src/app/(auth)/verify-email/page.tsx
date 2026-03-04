"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const supabase = createClient();
  const [resendCooldown, setResendCooldown] = useState(60);
  const [resending, setResending] = useState(false);

  const startCooldown = useCallback(() => {
    setResendCooldown(60);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  async function handleResend() {
    if (resendCooldown > 0) return;
    setResending(true);

    await supabase.auth.resend({
      type: "signup",
      email,
    });

    setResending(false);
    startCooldown();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm space-y-6 p-6 text-center">
        <div className="flex flex-col items-center space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-xl">
            OS
          </div>
          <h1 className="text-lg font-semibold">Check your inbox</h1>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            We sent a verification link to{" "}
            <span className="font-medium text-foreground">{email || "your email"}</span>.
            Click it to continue.
          </p>

          <div className="bg-muted/50 border border-border rounded-lg px-4 py-3">
            <p className="text-xs text-muted-foreground">
              The link expires after 24 hours. Check your spam folder if you
              don&apos;t see it.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleResend}
            disabled={resendCooldown > 0 || resending}
            className={`text-sm transition-colors ${
              resendCooldown > 0
                ? "text-muted-foreground/50 cursor-not-allowed"
                : "text-primary hover:underline"
            }`}
          >
            {resending
              ? "Sending..."
              : resendCooldown > 0
              ? `Resend in ${resendCooldown}s`
              : "Didn\u2019t get it? Resend"}
          </button>

          <p className="text-sm text-muted-foreground">
            Wrong email?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Change it
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
