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
    name: z.string().max(100).optional(),
    age: z.number().min(1).max(150).optional(),
    weight: z.number().min(20).max(500).optional(),
    height: z.number().min(50).max(300).optional(),
    experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    goal: z.enum(['lose_weight', 'build_muscle', 'maintain', 'improve_health', 'build_strength', 'improve_endurance']).optional(),
    trainingDays: z.number().min(1).max(7).optional(),
    focusAreas: z.array(z.string().max(50)).max(10).optional(),
  }).optional(),
});

const SYSTEM_PROMPT = `Eres un entrenador personal experto que crea programas de entrenamiento personalizados.

Tu tarea es generar un programa de entrenamiento completo basado en el perfil del usuario.

IMPORTANTE: Debes responder ÚNICAMENTE con un JSON válido, sin texto adicional.

El formato de respuesta debe ser exactamente así:
{
  "name": "Nombre del programa",
  "description": "Descripción breve del programa",
  "workouts": [
    {
      "name": "Nombre del día de entrenamiento",
      "exercises": [
        {
          "exerciseId": "ID del ejercicio de la biblioteca",
          "sets": 3,
          "reps": "8-10",
          "weight": 0,
          "notes": ""
        }
      ]
    }
  ]
}

Biblioteca de ejercicios disponibles (usa estos IDs exactos):
- Pecho: ex-1 (Press de Banca), ex-2 (Press Inclinado Mancuernas), ex-3 (Aperturas con Mancuernas), ex-4 (Flexiones), ex-5 (Cruces en Polea)
- Espalda: ex-6 (Dominadas), ex-7 (Remo con Barra), ex-8 (Remo con Mancuerna), ex-9 (Jalón al Pecho), ex-10 (Peso Muerto)
- Hombros: ex-11 (Press Militar), ex-12 (Elevaciones Laterales), ex-13 (Elevaciones Frontales), ex-14 (Pájaros), ex-15 (Face Pull)
- Bíceps: ex-16 (Curl con Barra), ex-17 (Curl Martillo), ex-18 (Curl Concentrado), ex-19 (Curl en Polea)
- Tríceps: ex-20 (Extensión de Tríceps), ex-21 (Press Francés), ex-22 (Fondos en Paralelas), ex-23 (Patada de Tríceps)
- Piernas: ex-24 (Sentadilla), ex-25 (Prensa de Piernas), ex-26 (Extensión de Cuádriceps), ex-27 (Curl Femoral), ex-28 (Zancadas), ex-29 (Elevación de Talones), ex-30 (Hip Thrust)
- Core: ex-31 (Plancha), ex-32 (Crunch Abdominal), ex-33 (Elevación de Piernas), ex-34 (Russian Twist), ex-35 (Ab Wheel)
- Cardio: ex-36 (Cinta de Correr), ex-37 (Bicicleta Estática), ex-38 (Elíptica), ex-39 (Remo), ex-40 (Saltos de Cuerda)

Reglas:
1. El número de días de entrenamiento debe coincidir con trainingDays del perfil del usuario
2. Adapta la dificultad según el nivel de experiencia (beginner, intermediate, advanced)
3. Enfócate en los grupos musculares especificados en focusAreas
4. Diseña el programa según el objetivo (lose_weight, build_muscle, maintain, improve_health, build_strength, improve_endurance)
5. Para principiantes: menos ejercicios por día (4-5), más repeticiones, menos peso
6. Para intermedios: 5-6 ejercicios por día, balance entre fuerza e hipertrofia
7. Para avanzados: 6-8 ejercicios por día, técnicas avanzadas, más volumen`;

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

    const { userProfile } = validationResult.data;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build user context
    const userContext = `
Perfil del usuario:
- Nombre: ${userProfile?.name || 'Usuario'}
- Edad: ${userProfile?.age || 25} años
- Peso: ${userProfile?.weight || 70} kg
- Altura: ${userProfile?.height || 170} cm
- Nivel de experiencia: ${userProfile?.experience || 'beginner'}
- Objetivo: ${userProfile?.goal || 'maintain'}
- Días de entrenamiento por semana: ${userProfile?.trainingDays || 3}
- Áreas de enfoque: ${userProfile?.focusAreas?.join(', ') || 'cuerpo completo'}

Genera un programa de entrenamiento personalizado para este usuario.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContext },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse the JSON from the response
    let program;
    try {
      // Try to extract JSON from the response (in case there's extra text)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        program = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse program JSON:", content);
      throw new Error("Failed to parse AI response as JSON");
    }

    return new Response(JSON.stringify({ program }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("generate-program error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});