import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Video, FileText, FlaskConical, Users } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .single();

  const isClient = profile?.role === "client";

  if (isClient) {
    /* ───── Client Dashboard ───── */
    const clientStats = [
      {
        label: "Active Tests",
        value: 3,
        icon: FlaskConical,
      },
      {
        label: "Reports Ready",
        value: 2,
        icon: FileText,
      },
      {
        label: "Team Members",
        value: 4,
        icon: Users,
      },
    ];

    const quickActions = [
      {
        label: "Commission a Test",
        href: "/tests/new?step=1",
        icon: FlaskConical,
      },
      {
        label: "View Latest Report",
        href: "/reports",
        icon: FileText,
      },
      {
        label: "Invite Team Member",
        href: "/settings/team",
        icon: Users,
      },
    ];

    return (
      <div className="space-y-6">
        {/* Greeting */}
        <div>
          <h2 className="text-b2b-h2">
            Welcome back, {profile?.full_name?.split(" ")[0]}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Here&apos;s your accessibility overview
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {clientStats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-foreground">
                      {stat.value}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <stat.icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {quickActions.map((action) => (
                <Link key={action.label} href={action.href}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                    <CardContent className="p-5 flex flex-col items-center justify-center text-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <action.icon className="h-5 w-5 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{action.label}</span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ───── Tester Dashboard (original) ───── */

  // Fetch stats
  const [
    { count: sessionCount },
    { count: jobCount },
    { count: reportCount },
  ] = await Promise.all([
    supabase
      .from("sessions")
      .select("*", { count: "exact", head: true })
      .eq("tester_id", user!.id),
    supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("reports")
      .select("*", { count: "exact", head: true }),
  ]);

  const stats = [
    {
      label: "Open Jobs",
      value: jobCount ?? 0,
      icon: Briefcase,
      variant: "default" as const,
    },
    {
      label: "My Sessions",
      value: sessionCount ?? 0,
      icon: Video,
      variant: "default" as const,
    },
    {
      label: "Reports",
      value: reportCount ?? 0,
      icon: FileText,
      variant: "default" as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h2 className="text-b2b-h2">
          Welcome back, {profile?.full_name?.split(" ")[0]}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Here&apos;s your testing overview
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <stat.icon className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 bg-success" />
                <span className="text-sm">No recent activity yet</span>
              </div>
              <Badge variant="secondary">New</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
