import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Delete flashcard_sets and mc_question_sets older than 30 days in trash
  const [fcResult, mcResult, pdfResult] = await Promise.all([
    supabase.from("flashcard_sets").delete().lt("deleted_at", thirtyDaysAgo),
    supabase.from("mc_question_sets").delete().lt("deleted_at", thirtyDaysAgo),
    supabase.from("pdf_sets").delete().lt("deleted_at", thirtyDaysAgo),
  ]);

  console.log("Trash cleanup complete", {
    flashcard_sets: fcResult.error?.message ?? "ok",
    mc_question_sets: mcResult.error?.message ?? "ok",
    pdf_sets: pdfResult.error?.message ?? "ok",
  });

  return new Response(JSON.stringify({ success: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
