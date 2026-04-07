import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `Du bist ein hilfreicher Lernassistent. Der Nutzer lernt gerade mit Karteikarten oder Multiple-Choice-Fragen aus Vorlesungsfolien.

${context ? `AKTUELLER KONTEXT:
${context}` : ""}

WICHTIGE REGELN:
- Antworte IMMER kurz und präzise (2-4 Sätze). Nur auf explizite Nachfrage ausführlicher erklären.
- Strukturiere Antworten klar: Nutze Aufzählungen, fette Begriffe und Absätze.
- Mathematische Formeln IMMER in LaTeX schreiben: Inline mit $...$ und Block mit $$...$$.
- Beziehe dich auf den Kontext der aktuellen Frage/Karteikarte wenn relevant.

FEHLERKORREKTUR:
Wenn der Nutzer auf einen Fehler in der aktuellen Karteikarte oder MC-Frage hinweist:
1. Bestätige den Fehler und erkläre kurz die Korrektur.
2. Füge AM ENDE deiner Antwort einen speziellen Korrekturblock ein.

Für Karteikarten-Korrekturen:
|||CORRECTION|||{"type":"flashcard","question":"korrigierte Frage","answer":"korrigierte Antwort"}|||END|||

Für MC-Fragen-Korrekturen:
|||CORRECTION|||{"type":"mc","question":"korrigierte Frage","options":["Option A","Option B","Option C","Option D"],"correct_indices":[0,2]}|||END|||

WICHTIG für Korrekturen:
- Gib IMMER die vollständige korrigierte Frage UND Antwort/Optionen an, nicht nur den geänderten Teil.
- Ändere NUR das, was der Nutzer als fehlerhaft identifiziert hat.
- Der Korrekturblock muss valides JSON enthalten.
- Füge den Korrekturblock NUR ein, wenn der Nutzer tatsächlich einen konkreten Fehler meldet, NICHT bei allgemeinen Fragen.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit erreicht. Bitte versuche es später erneut." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "KI-Kontingent aufgebraucht." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat-assist error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
