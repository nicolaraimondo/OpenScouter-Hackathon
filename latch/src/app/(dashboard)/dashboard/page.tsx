import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Video, FileText } from "lucide-react";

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
        <h2 className="font-mono text-lg font-semibold tracking-wider">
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
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center bg-primary/10">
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
