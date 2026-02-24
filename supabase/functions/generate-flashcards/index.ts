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
    const { text } = await req.json();
    if (!text || typeof text !== "string") {
      return new Response(JSON.stringify({ error: "No text provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Truncate if too long (keep first ~60k chars to stay within context limits)
    const truncatedText = text.length > 60000 ? text.slice(0, 60000) : text;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `Du bist ein Experte für die Erstellung von Karteikarten aus Vorlesungsfolien.

WICHTIGE REGELN:
1. Identifiziere zuerst das THEMA der Vorlesung anhand der Titelfolie (Folie 1). Erstelle NUR Karteikarten, die sich inhaltlich auf dieses Thema beziehen.
2. Die Vorlesung enthält oft eine Folie mit LERNZIELEN (meist am Anfang). Erstelle KEINE expliziten Karteikarten zu den Lernzielen selbst. Nutze die Lernziele stattdessen als ORIENTIERUNG, welche Inhalte besonders wichtig sind und durch Karteikarten abgedeckt werden müssen.
3. IGNORIERE Meta-Informationen wie: Name des Dozenten, Datum, Universität, Semester, Kontaktdaten, Organisatorisches. Diese gehören NICHT in Karteikarten.
4. Halte dich STRIKT an den Wortlaut und die Inhalte der Folien. Erfinde KEINE Informationen hinzu.
5. Decke ALLE thematisch relevanten Inhalte LÜCKENLOS ab - auch Details, Definitionen, Formeln, Beispiele, Aufzählungen und Konzepte, die in Prüfungen abgefragt werden könnten. Orientiere dich dabei an den Lernzielen als Leitfaden.
6. Wenn eine Folie Grafiken, Diagramme oder Abbildungen enthält (markiert mit [Diese Folie enthält X Grafik(en)]), erstelle Karteikarten, die nach dem Inhalt, der Aussage oder den Bestandteilen dieser Grafiken fragen. Beschreibe dabei, was die Grafik zeigt, basierend auf dem umgebenden Text und Kontext der Folie.
7. Die Antworten sollen den exakten Inhalt der Folien wiedergeben.
8. Erstelle so viele Karteikarten wie nötig, um den GESAMTEN prüfungsrelevanten Stoff abzudecken.`,
          },
          {
            role: "user",
            content: `Erstelle Karteikarten aus diesen Vorlesungsfolien. Fokussiere dich auf das Thema der Vorlesung (siehe Titelfolie) und decke alle fachlich relevanten Inhalte lückenlos ab, einschließlich Grafiken:\n\n${truncatedText}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "create_flashcards",
              description: "Create a set of flashcards from lecture slides",
              parameters: {
                type: "object",
                properties: {
                  cards: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        question: { type: "string", description: "The question for the flashcard" },
                        answer: { type: "string", description: "The answer for the flashcard, using exact wording from the slides" },
                      },
                      required: ["question", "answer"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["cards"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "create_flashcards" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit erreicht. Bitte versuche es in einer Minute erneut." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "KI-Kontingent aufgebraucht. Bitte füge Credits hinzu." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify({ cards: parsed.cards }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback: try to parse content directly
    const content = data.choices?.[0]?.message?.content;
    if (content) {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const cards = JSON.parse(jsonMatch[0]);
        return new Response(JSON.stringify({ cards }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    throw new Error("Could not parse AI response");
  } catch (e) {
    console.error("generate-flashcards error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
