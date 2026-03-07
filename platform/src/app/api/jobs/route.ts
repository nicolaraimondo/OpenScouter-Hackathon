import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/jobs — Create a new job for the authenticated user's organization.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify user is an org member (use admin client to bypass RLS on org_members)
  const admin = createAdminClient();

  const { data: membership } = await admin
    .from("org_members")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    // Also allow admins
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const body = await request.json();

  const {
    title,
    description,
    target_url,
    tasks,
    max_testers,
    pay_per_session,
    deadline,
    required_nd_categories,
    target_demographics,
  } = body;

  if (!title || !description || !target_url) {
    return NextResponse.json(
      { error: "Title, description, and target URL are required" },
      { status: 400 }
    );
  }

  const organizationId = membership?.organization_id || body.organization_id;

  if (!organizationId) {
    return NextResponse.json(
      { error: "Organization ID required" },
      { status: 400 }
    );
  }

  const { data: job, error } = await admin
    .from("jobs")
    .insert({
      organization_id: organizationId,
      title,
      description,
      target_url,
      tasks: tasks || [],
      required_nd_categories: required_nd_categories || [],
      target_demographics: target_demographics || null,
      max_testers: max_testers || 5,
      pay_per_session: pay_per_session || 2500,
      status: "open",
      deadline: deadline || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ job });
}
