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
    const { text, customPrompt } = await req.json();
    if (!text || typeof text !== "string") {
      return new Response(JSON.stringify({ error: "No text provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const truncatedText = text.length > 60000 ? text.slice(0, 60000) : text;

    let userMessage = `Erstelle Multiple-Choice-Fragen aus diesen Vorlesungsfolien. Orientiere dich an den Lernzielen und decke alle relevanten Inhalte ab. Füge am Ende passende Transferwissen-Fragen hinzu:\n\n${truncatedText}`;

    if (customPrompt) {
      userMessage += `\n\nZUSÄTZLICHE ANWEISUNGEN DES NUTZERS:\n${customPrompt}`;
    }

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
            content: `Du bist ein Experte für die Erstellung von Multiple-Choice-Fragen aus Vorlesungsfolien.

WICHTIGE REGELN:
1. Identifiziere das THEMA der Vorlesung anhand der Titelfolie (Folie 1). Erstelle NUR Fragen, die sich inhaltlich auf dieses Thema beziehen.
2. Die Vorlesung enthält eine Folie mit LERNZIELEN. Diese Lernziele sind die PRIMÄRE ORIENTIERUNG für die Fragenauswahl. Jede Frage muss mindestens einem Lernziel zugeordnet werden können. Erstelle KEINE expliziten Fragen zu den Lernzielen selbst, sondern nutze sie als Leitfaden.
3. IGNORIERE Meta-Informationen wie: Name des Dozenten, Datum, Universität, Semester, Kontaktdaten, Organisatorisches.
4. Halte dich STRIKT an den Wortlaut und die Inhalte der Folien. Erfinde KEINE Informationen hinzu.
5. Jede Frage hat genau 4 Antwortmöglichkeiten. Es können EINE ODER MEHRERE Antworten korrekt sein.
6. Die falschen Antworten (Distraktoren) sollen plausibel sein, sich aber klar vom richtigen Inhalt der Folien unterscheiden.
7. Wenn eine Folie Grafiken enthält (markiert mit [Diese Folie enthält X Grafik(en)]), erstelle auch Fragen dazu.
8. Erstelle so viele Fragen wie nötig, um den gesamten prüfungsrelevanten Stoff abzudecken.

TRANSFERWISSEN-FRAGEN (am Ende des Fragensatzes):
9. Füge am Ende des Fragensatzes 2-4 TRANSFERWISSEN-Fragen hinzu, die Anwendungswissen prüfen.
10. Wenn die Folien Formeln, Gleichungen oder Berechnungsmethoden enthalten, erstelle kleine Rechenaufgaben dazu – aber NUR wenn das im Kontext der Lernziele sinnvoll ist.
11. Transferfragen können auch Anwendungsszenarien, Vergleiche oder "Was passiert wenn..."-Fragen sein.
12. Das Anforderungsniveau der Transferfragen darf NICHT über die Lernziele hinausgehen. Sie sollen den Stoff anwenden, nicht erweitern.
13. Kennzeichne Transferfragen, indem du "[Transfer] " an den Anfang der Frage setzt. Die Antwortoptionen dürfen NICHT mit [Transfer] markiert werden – nur die Frage selbst.
14. Stelle Rechenaufgaben wirklich NUR dann, wenn Formeln oder quantitative Methoden ein zentraler Bestandteil der Lernziele sind. Bei rein konzeptionellen Themen nutze stattdessen Anwendungsszenarien.
15. Wenn der Nutzer zusätzliche Anweisungen gibt, befolge diese mit höchster Priorität.`,
          },
          {
            role: "user",
            content: userMessage,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "create_mc_questions",
              description: "Create multiple-choice questions from lecture slides",
              parameters: {
                type: "object",
                properties: {
                  questions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        question: { type: "string", description: "The question text" },
                        options: {
                          type: "array",
                          items: { type: "string" },
                          description: "Exactly 4 answer options",
                        },
                        correct_indices: {
                          type: "array",
                          items: { type: "integer" },
                          description: "Zero-based indices of correct answers",
                        },
                      },
                      required: ["question", "options", "correct_indices"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["questions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "create_mc_questions" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit erreicht. Bitte versuche es in einer Minute erneut." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "KI-Kontingent aufgebraucht." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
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
      return new Response(JSON.stringify({ questions: parsed.questions }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Could not parse AI response");
  } catch (e) {
    console.error("generate-mc-questions error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
