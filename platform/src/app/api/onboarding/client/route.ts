import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/onboarding/client — Create organization + org_members for a new client.
 * Uses the admin client (service role key) to bypass RLS on organizations/org_members.
 */
export async function POST(request: NextRequest) {
  // 1. Authenticate via cookie session
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { companyWebsite, industry, companySize, primaryGoal } = body;

  const companyName = user.user_metadata?.company_name ?? "My Company";

  // 2. Use admin client to bypass RLS
  const admin = createAdminClient();

  // Check if user already has an org (idempotent)
  const { data: existing } = await admin
    .from("org_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({
      success: true,
      organizationId: existing.organization_id,
    });
  }

  // 3. Create organization
  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({
      name: companyName,
      website: companyWebsite || null,
      industry: industry || null,
      company_size: companySize || null,
      primary_goal: primaryGoal || null,
    })
    .select("id")
    .single();

  if (orgError || !org) {
    console.error("Failed to create organization:", orgError?.message);
    return NextResponse.json(
      { error: orgError?.message || "Failed to create organization" },
      { status: 500 }
    );
  }

  // 4. Add user as org admin
  const { error: memberError } = await admin.from("org_members").insert({
    user_id: user.id,
    organization_id: org.id,
    role: "admin",
  });

  if (memberError) {
    console.error("Failed to create org membership:", memberError.message);
    return NextResponse.json(
      { error: memberError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, organizationId: org.id });
}
