
import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders,
  });
}

function getErrorStatus(code?: string): number {
  switch (code) {
    case "28000":
      return 401;
    case "42501":
      return 403;
    case "P0002":
      return 404;
    case "55000":
      return 409;
    case "22023":
      return 400;
    default:
      return 500;
  }
}

Deno.serve(async (req: Request) => {
  // CORS preflight.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { success: false, error: "Method not allowed" },
      405,
    );
  }

  try {
    // 1. Read required Supabase environment variables.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey =
      Deno.env.get("SUPABASE_ANON_KEY") ??
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase URL or API key configuration.");

      return jsonResponse(
        { success: false, error: "Server configuration error" },
        500,
      );
    }

    // 2. Require a Bearer access token.
    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse(
        { success: false, error: "Authentication required" },
        401,
      );
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      return jsonResponse(
        { success: false, error: "Invalid access token" },
        401,
      );
    }

    // 3. Create a caller-scoped Supabase client.
    // Never use the service-role key for this operation.
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });

    // 4. Verify the access token with Supabase Auth.
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return jsonResponse(
        { success: false, error: "Invalid or expired session" },
        401,
      );
    }

    // 5. Validate request content type and body size.
    const contentType = req.headers.get("Content-Type") ?? "";

    if (!contentType.toLowerCase().includes("application/json")) {
      return jsonResponse(
        { success: false, error: "Content-Type must be application/json" },
        415,
      );
    }

    const contentLength = Number(req.headers.get("Content-Length") ?? 0);

    if (contentLength > 16_384) {
      return jsonResponse(
        { success: false, error: "Request body is too large" },
        413,
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        { success: false, error: "Invalid JSON request body" },
        400,
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return jsonResponse(
        { success: false, error: "Invalid request body" },
        400,
      );
    }

    const payload = body as Record<string, unknown>;

    const attendanceId = payload.attendanceId;
    const decision = payload.decision;
    const reason = payload.reason ?? null;

    // 6. Validate attendance ID.
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      typeof attendanceId !== "string" ||
      !uuidPattern.test(attendanceId)
    ) {
      return jsonResponse(
        { success: false, error: "A valid attendance ID is required" },
        400,
      );
    }

    // 7. Validate decision.
    if (decision !== "approved" && decision !== "rejected") {
      return jsonResponse(
        { success: false, error: "Decision must be approved or rejected" },
        400,
      );
    }

    // 8. Validate rejection reason.
    if (reason !== null && typeof reason !== "string") {
      return jsonResponse(
        { success: false, error: "Invalid rejection reason" },
        400,
      );
    }

    if (decision === "rejected" && (
      typeof reason !== "string" ||
      reason.trim().length === 0
    )) {
      return jsonResponse(
        { success: false, error: "A rejection reason is required" },
        400,
      );
    }

    if (decision === "approved" && typeof reason === "string" &&
      reason.trim().length > 0) {
      return jsonResponse(
        { success: false, error: "Approved attendance cannot have a rejection reason" },
        400,
      );
    }

    // 9. Invoke the atomic database transaction.
    // auth.uid() inside PostgreSQL resolves to the verified caller.
    const { data, error: rpcError } = await supabase.rpc(
      "review_attendance",
      {
        p_attendance_id: attendanceId,
        p_decision: decision,
        p_reason: reason,
      },
    );

    if (rpcError) {
      console.error("Attendance review RPC failed:", {
        code: rpcError.code,
        message: rpcError.message,
      });

      const status = getErrorStatus(rpcError.code);

      const safeMessages: Record<string, string> = {
        "42501": "You are not authorized to review attendance",
        "P0002": "Attendance record not found",
        "55000": "Attendance has already been reviewed",
        "22023": "Invalid attendance review request",
        "28000": "Authentication required",
      };

      return jsonResponse(
        {
          success: false,
          error: safeMessages[rpcError.code] ??
            "Unable to complete attendance review",
        },
        status,
      );
    }

    // 10. Return the database confirmation.
    return jsonResponse({
      success: true,
      message: "Attendance reviewed successfully",
      result: data,
    });
  } catch (error) {
    console.error("Unexpected review-attendance error:", error);

    return jsonResponse(
      { success: false, error: "Internal server error" },
      500,
    );
  }
});
