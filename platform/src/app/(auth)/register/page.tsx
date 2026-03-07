"use client";

import { useState, useMemo, useRef } from "react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import Link from "next/link";
import { OpenScouterIcon } from "@/components/marketing/logo";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";

const PERSONAL_EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com"];

function getPasswordStrength(pw: string): { level: number; label: string; color: string } {
  if (pw.length === 0) return { level: 0, label: "", color: "bg-border" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { level: 1, label: "Weak", color: "bg-destructive" };
  if (score <= 2) return { level: 2, label: "Fair", color: "bg-warning" };
  if (score <= 3) return { level: 3, label: "Good", color: "bg-warning" };
  return { level: 4, label: "Strong", color: "bg-success" };
}

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [role, setRole] = useState<"tester" | "client">("tester");
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const errorRef = useRef<HTMLDivElement>(null);
  const captchaRef = useRef<HCaptcha>(null);

  const isPersonalEmail = PERSONAL_EMAIL_DOMAINS.some((domain) =>
    email.toLowerCase().endsWith(`@${domain}`)
  );

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleGoogleOAuth() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
    if (error) {
      setError(error.message);
      setTimeout(() => errorRef.current?.focus(), 0);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const metadata: Record<string, string> = {
      full_name: fullName,
      role,
    };

    if (role === "client") {
      metadata.company_name = companyName;
      metadata.job_title = jobTitle;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        captchaToken,
      },
    });

    captchaRef.current?.resetCaptcha();

    if (error) {
      setError(error.message);
      setTimeout(() => errorRef.current?.focus(), 0);
      setLoading(false);
      return;
    }

    router.push("/onboarding");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm space-y-6 p-6">
        {/* Logo */}
        <div className="flex flex-col items-center space-y-3">
          <OpenScouterIcon className="h-12 w-12" />
          <div className="text-center">
            <h1 className="text-xl font-semibold tracking-tight">
              Join OpenScouter
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {role === "tester"
                ? "You already notice what\u2019s broken on the web. Now you can get paid for it."
                : "Your first neurodivergent test report in 48 hours. No procurement cycle, no contracts."}
            </p>
          </div>
        </div>

        {/* Google OAuth */}
        <button
          type="button"
          onClick={handleGoogleOAuth}
          className="w-full flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-secondary transition-colors"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">or</span>
          </div>
        </div>

        {/* Role selector */}
        <div className="flex gap-2" role="group" aria-label="Account type">
          <button
            type="button"
            onClick={() => setRole("tester")}
            aria-pressed={role === "tester"}
            className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
              role === "tester"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/50"
            }`}
          >
            Tester
          </button>
          <button
            type="button"
            onClick={() => setRole("client")}
            aria-pressed={role === "client"}
            className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
              role === "client"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/50"
            }`}
          >
            Client
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="fullName" className="text-sm font-medium text-muted-foreground">
              {role === "tester" ? "First Name" : "Full Name"}
            </label>
            <Input
              id="fullName"
              type="text"
              placeholder={role === "tester" ? "Jane" : "Jane Doe"}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          {/* Client-only fields */}
          {role === "client" && (
            <>
              <div className="space-y-2">
                <label htmlFor="companyName" className="text-sm font-medium text-muted-foreground">
                  Company Name
                </label>
                <Input
                  id="companyName"
                  type="text"
                  placeholder="Acme Inc."
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  autoComplete="organization"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="jobTitle" className="text-sm font-medium text-muted-foreground">
                  Job Title
                </label>
                <Input
                  id="jobTitle"
                  type="text"
                  placeholder="Product Manager"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  required
                  autoComplete="organization-title"
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-muted-foreground">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              aria-describedby={error ? "register-error" : undefined}
            />
            {role === "tester" && email && (
              <p className="text-xs text-muted-foreground">
                We&apos;ll send a verification link.
              </p>
            )}
            {role === "client" && isPersonalEmail && (
              <p className="text-xs text-amber-500">
                We recommend using your work email for team features.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="pr-10"
                aria-describedby="password-requirements"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p id="password-requirements" className="text-xs text-muted-foreground">
              Minimum 8 characters. Mix uppercase, lowercase, numbers and symbols for a stronger password.
            </p>
            {/* Strength indicator */}
            {password.length > 0 && (
              <div className="space-y-1">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        i <= strength.level ? strength.color : "bg-border"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground" aria-live="polite" aria-atomic="true">
                  {strength.label}
                  {strength.level <= 2 && ". Try adding numbers or making it longer."}
                </p>
              </div>
            )}
          </div>

          {/* Age confirmation (testers) */}
          {role === "tester" && (
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-input accent-primary"
                required
              />
              <span className="text-sm text-muted-foreground">
                I am 18 or older
              </span>
            </label>
          )}

          <HCaptcha
            ref={captchaRef}
            sitekey="f91811e6-d73a-4790-b46e-6c345cd0deb4"
            onVerify={(token) => {
              setCaptchaToken(token);
            }}
          />

          {error && (
            <div id="register-error" ref={errorRef} tabIndex={-1} className="bg-destructive/10 border border-destructive/25 rounded-lg px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={loading || (role === "tester" && !ageConfirmed)}
            aria-busy={loading}
          >
            {loading ? "Creating account..." : "Create account"}
          </Button>

          {role === "tester" && !ageConfirmed && (
            <p className="text-xs text-center text-muted-foreground">
              You must be 18 or older to test.
            </p>
          )}
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
