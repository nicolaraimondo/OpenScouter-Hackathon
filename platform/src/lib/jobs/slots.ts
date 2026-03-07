import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Check whether a job still has available tester slots.
 * Counts sessions in scheduled/in_progress/completed status.
 */
export async function checkJobSlots(
  supabase: SupabaseClient,
  jobId: string
): Promise<{ available: boolean; remaining: number }> {
  const { data: job } = await supabase
    .from("jobs")
    .select("max_testers")
    .eq("id", jobId)
    .single();

  if (!job) return { available: false, remaining: 0 };

  const { count } = await supabase
    .from("sessions")
    .select("id", { count: "exact", head: true })
    .eq("job_id", jobId)
    .in("status", ["scheduled", "in_progress", "completed"]);

  const remaining = job.max_testers - (count || 0);
  return { available: remaining > 0, remaining };
}
