import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const requestSchema = z.object({
  remainingMacros: z.object({
    calories: z.number().min(-10000).max(100000),
    protein: z.number().min(-1000).max(10000),
    carbs: z.number().min(-1000).max(10000),
    fat: z.number().min(-1000).max(10000),
  }),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  userProfile: z.object({
    goal: z.enum(['lose_weight', 'build_muscle', 'maintain', 'improve_health', 'build_strength', 'improve_endurance']).optional(),
  }).optional(),
  todaysMeals: z.array(z.string().max(200)).max(50).optional(),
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

    // Use getClaims instead of getUser for better compatibility with signing-keys
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("Auth error:", claimsError);
      return new Response(
        JSON.stringify({ error: "No autorizado" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const userId = claimsData.claims.sub;

    // Parse and validate input
    const body = await req.json();
    const validationResult = requestSchema.safeParse(body);
    
    if (!validationResult.success) {
      return new Response(
        JSON.stringify({ error: "Datos de entrada inválidos", details: validationResult.error.issues }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { remainingMacros, mealType, userProfile, todaysMeals } = validationResult.data;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const mealTypeLabels: Record<string, string> = {
      breakfast: "desayuno",
      lunch: "almuerzo",
      dinner: "cena",
      snack: "snack"
    };

    const goalMap: Record<string, string> = {
      lose_weight: "perder grasa (priorizar proteína y saciedad)",
      build_muscle: "ganar músculo (priorizar proteína y carbohidratos)",
      maintain: "mantenerse (balance nutricional)",
      improve_health: "mejorar salud (alimentos integrales y variados)",
      build_strength: "aumentar fuerza (priorizar proteína y calorías suficientes)",
      improve_endurance: "mejorar resistencia (priorizar carbohidratos y energía sostenida)"
    };

    const systemPrompt = `Eres un nutricionista deportivo experto. Sugiere comidas prácticas y deliciosas.

REGLAS:
1. Devuelve SOLO JSON válido, sin texto adicional
2. Sugiere 3-4 opciones de comida
3. Cada sugerencia debe acercarse a los macros objetivo
4. Incluye comidas reales y prácticas, no genéricas
5. Adapta al tipo de comida (desayuno, almuerzo, cena, snack)

FORMATO JSON:
{
  "suggestions": [
    {
      "name": "Nombre de la comida",
      "description": "Descripción breve y apetitosa (máx 20 palabras)",
      "calories": 400,
      "protein": 30,
      "carbs": 40,
      "fat": 15,
      "ingredients": ["ingrediente 1", "ingrediente 2"]
    }
  ]
}`;

    const userPrompt = `Sugiere opciones para ${mealTypeLabels[mealType] || mealType}:

MACROS RESTANTES DEL DÍA:
- Calorías: ${remainingMacros.calories} kcal
- Proteína: ${remainingMacros.protein}g
- Carbohidratos: ${remainingMacros.carbs}g
- Grasa: ${remainingMacros.fat}g

Objetivo del usuario: ${goalMap[userProfile?.goal || 'maintain'] || "fitness general"}
${todaysMeals?.length ? `Ya comió hoy: ${todaysMeals.join(", ")}` : "Primera comida del día"}

Sugiere comidas que ayuden a alcanzar los macros restantes. Si sobran muchos macros, sugiere comidas más sustanciosas. Si quedan pocos, sugiere opciones ligeras.`;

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
    
    let suggestions = [];
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        suggestions = parsed.suggestions || [];
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
    }

    return new Response(
      JSON.stringify({ suggestions }), 
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Suggest meals error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});