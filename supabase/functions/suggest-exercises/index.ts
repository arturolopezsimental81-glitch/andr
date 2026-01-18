import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const requestSchema = z.object({
  userProfile: z.object({
    goal: z.enum(['lose_weight', 'build_muscle', 'maintain', 'improve_health']).optional(),
    experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    focusAreas: z.array(z.string().max(50)).max(10).optional(),
  }).optional(),
  workoutName: z.string().max(200).optional(),
  currentExercises: z.array(z.string().max(100)).max(50).optional(),
  muscleGroup: z.string().max(50).optional(),
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "No autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Use getClaims for better compatibility with signing-keys
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("Auth error:", claimsError);
      return new Response(
        JSON.stringify({ error: "No autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse and validate input
    const body = await req.json();
    const validationResult = requestSchema.safeParse(body);
    
    if (!validationResult.success) {
      return new Response(
        JSON.stringify({ error: "Datos de entrada inválidos", details: validationResult.error.issues }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { userProfile, workoutName, currentExercises, muscleGroup } = validationResult.data;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const goalMap: Record<string, string> = {
      lose_weight: "perder grasa y tonificar",
      build_muscle: "ganar masa muscular",
      maintain: "mantenerse en forma",
      improve_health: "mejorar salud general"
    };

    const levelMap: Record<string, string> = {
      beginner: "principiante",
      intermediate: "intermedio",
      advanced: "avanzado"
    };

    const userGoal = goalMap[userProfile?.goal || 'maintain'] || "fitness general";
    const userLevel = levelMap[userProfile?.experience || 'intermediate'] || "intermedio";
    const focusAreas = userProfile?.focusAreas?.join(", ") || "general";

    const systemPrompt = `Eres un experto en programación de entrenamiento. Tu tarea es sugerir ejercicios específicos.

REGLAS:
1. Devuelve SOLO un JSON válido, sin texto adicional
2. Sugiere 4-6 ejercicios relevantes
3. Adapta al nivel del usuario y su objetivo
4. Incluye variedad de movimientos

FORMATO DE RESPUESTA (JSON exacto):
{
  "exercises": [
    {
      "name": "Nombre del ejercicio",
      "muscleGroup": "chest|back|shoulders|biceps|triceps|legs|core|cardio",
      "equipment": "Equipo necesario",
      "reason": "Razón breve de por qué es ideal (máx 15 palabras)"
    }
  ]
}`;

    const userPrompt = `Sugiere ejercicios para:
- Usuario: ${userLevel}, objetivo: ${userGoal}
- Áreas de enfoque: ${focusAreas}
- Entrenamiento actual: ${workoutName || "nuevo workout"}
${muscleGroup ? `- Grupo muscular específico: ${muscleGroup}` : ""}
${currentExercises?.length ? `- Ya tiene estos ejercicios: ${currentExercises.join(", ")}` : ""}

Sugiere ejercicios complementarios que NO estén ya en su lista.`;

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
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Límite de solicitudes excedido" }), 
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos agotados" }), 
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    // Parse JSON from response
    let exercises = [];
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        exercises = parsed.exercises || [];
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
    }

    return new Response(
      JSON.stringify({ exercises }), 
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Suggest exercises error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});