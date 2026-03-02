"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/utils";
import type { Profile, TesterProfile } from "@/types/database";

export default function SettingsPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [testerProfile, setTesterProfile] = useState<TesterProfile | null>(null);
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: p }, { data: tp }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("tester_profiles").select("*").eq("user_id", user.id).single(),
      ]);

      if (p) {
        setProfile(p as Profile);
        setFullName(p.full_name);
      }
      if (tp) setTesterProfile(tp as TesterProfile);
    }
    loadProfile();
  }, [supabase]);

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    await supabase
      .from("profiles")
      .update({ full_name: fullName, updated_at: new Date().toISOString() })
      .eq("id", profile.id);
    setSaving(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="font-mono text-lg font-semibold tracking-wider">
        SETTINGS
      </h2>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Full Name
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Email
            </label>
            <Input value={profile?.email ?? ""} disabled />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Role
            </span>
            <Badge>{profile?.role}</Badge>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </CardContent>
      </Card>

      {/* Tester info */}
      {testerProfile && (
        <Card>
          <CardHeader>
            <CardTitle>Tester Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                Neurodivergent Categories
              </p>
              <div className="flex flex-wrap gap-1">
                {testerProfile.nd_categories?.map((cat: string) => (
                  <Badge key={cat} variant="outline">
                    {humanize(cat)}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                Assistive Tech
              </p>
              <div className="flex flex-wrap gap-1">
                {testerProfile.assistive_tech?.map((tech: string) => (
                  <Badge key={tech} variant="secondary">
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Sessions: {testerProfile.total_sessions}</span>
              {testerProfile.rating && (
                <span>Rating: {testerProfile.rating}/5</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Danger zone */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleSignOut}>
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
