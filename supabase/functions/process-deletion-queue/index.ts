
import { withSupabase } from "@supabase/server";

const BATCH_SIZE = 25;
const LEASE_SECONDS = 300;

export default {
  fetch: withSupabase(
    { auth: ["secret"] },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405 }
        );
      }

      const supabase = ctx.supabaseAdmin;

      const { data: jobs, error: claimError } =
        await supabase.rpc("claim_attendance_deletion_jobs", {
          p_limit: BATCH_SIZE,
          p_lease_seconds: LEASE_SECONDS,
        });

      if (claimError) {
        console.error("Failed to claim deletion jobs:", claimError);

        return Response.json(
          { error: "Could not claim deletion jobs" },
          { status: 500 }
        );
      }

      if (!jobs || jobs.length === 0) {
        return Response.json({
          success: true,
          message: "No eligible deletion jobs",
          processed: 0,
          failed: 0,
        });
      }

      let processed = 0;
      let failed = 0;

      for (const job of jobs) {
        try {
          // Delete only the exact object recorded in this queue entry.
          const { error: storageError } = await supabase.storage
            .from("attendance-proofs")
            .remove([job.storage_path]);

          if (storageError) {
            throw new Error(storageError.message);
          }

          // Mark this queue entry completed only if we still own its claim.
          const { data: completedRows, error: completeError } =
            await supabase
              .from("deletion_queue")
              .update({
                completed_at: new Date().toISOString(),
                last_error: null,
                claimed_until: null,
                claim_token: null,
              })
              .eq("id", job.id)
              .eq("claim_token", job.claim_token)
              .is("completed_at", null)
              .select("id");

          if (completeError) {
            throw new Error(completeError.message);
          }

          if (!completedRows || completedRows.length === 0) {
            throw new Error("Deletion job claim was lost before completion");
          }

          // Only mark the current attendance proof as deleted when its
          // current path exactly matches the object just removed.
          const { error: attendanceError } = await supabase
            .from("attendance")
            .update({
              proof_deleted_at: new Date().toISOString(),
            })
            .eq("id", job.attendance_id)
            .eq("proof_path", job.storage_path);

          if (attendanceError) {
            console.error(
              `Could not update attendance ${job.attendance_id}:`,
              attendanceError
            );
          }

          processed++;
        } catch (error) {
          failed++;

          const message =
            error instanceof Error ? error.message : "Unknown deletion error";

          console.error(`Deletion job ${job.id} failed:`, message);

          // Release the claim so a future scheduled execution can retry.
          const { error: retryError } = await supabase
            .from("deletion_queue")
            .update({
              last_error: message.slice(0, 2000),
              claimed_until: null,
              claim_token: null,
            })
            .eq("id", job.id)
            .eq("claim_token", job.claim_token)
            .is("completed_at", null);

          if (retryError) {
            console.error(
              `Could not release deletion job ${job.id}:`,
              retryError
            );
          }
        }
      }

      return Response.json({
        success: true,
        total: jobs.length,
        processed,
        failed,
      });
    }
  ),
};
