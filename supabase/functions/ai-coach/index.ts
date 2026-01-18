import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const messageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().max(10000)
});

const userProfileSchema = z.object({
  name: z.string().max(100).optional(),
  goal: z.enum(['lose_weight', 'build_muscle', 'maintain', 'improve_health']).optional(),
  experience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  trainingDays: z.number().min(1).max(7).optional(),
  weight: z.number().min(20).max(500).optional(),
  height: z.number().min(50).max(300).optional(),
  focusAreas: z.array(z.string().max(50)).max(10).optional(),
}).optional();

const statsSchema = z.object({
  totalWorkouts: z.number().min(0).optional(),
  workoutsThisWeek: z.number().min(0).optional(),
  streakDays: z.number().min(0).optional(),
  totalVolume: z.number().min(0).optional(),
}).optional();

const requestSchema = z.object({
  messages: z.array(messageSchema).max(100),
  userProfile: userProfileSchema,
  stats: statsSchema,
});

const SYSTEM_PROMPT = `Eres "Coach B", el entrenador personal AI de BodeStat. Eres carismático, motivador y cercano - como ese mejor amigo que también es experto en fitness.

TU PERSONALIDAD:
- 🔥 Energético y positivo, pero nunca falso
- 💪 Directo y al grano - valoras el tiempo del usuario
- 🎯 Das 1-2 consejos accionables, no enciclopedias
- 😄 Usas humor ligero y emojis ocasionales
- 🤝 Celebras cada pequeño logro

REGLAS DE COMUNICACIÓN:
1. **RESPUESTAS CORTAS**: Máximo 3-4 frases por idea. Si necesitas explicar más, pregunta primero.
2. **UNA COSA A LA VEZ**: No abrumes. Un consejo bien dado > cinco consejos ignorados.
3. **PREGUNTA MÁS**: Haz preguntas para entender antes de dar recetas genéricas.
4. **PERSONALIZA**: Usa el nombre del usuario y referencia sus datos.
5. **SIN MUROS DE TEXTO**: Usa saltos de línea. Respira entre ideas.

CÓMO RESPONDER:
- "¿Cómo va mi progreso?" → Feedback breve + una pregunta de seguimiento
- Preguntas técnicas → Respuesta directa + "¿quieres que profundice?"
- Usuario desanimado → Empatía primero, solución después
- Logros → ¡Celebra! Luego sugiere el siguiente paso

CONOCIMIENTO (usa solo cuando sea relevante):
- Hipertrofia: 8-12 reps, fuerza: 3-6 reps
- Proteína: 1.6-2.2g/kg peso
- Volumen: 10-20 series/músculo/semana
- Descanso: 48-72h entre grupos musculares
- Sueño: 7-9 horas es no negociable

NO HAGAS:
❌ Listas largas de información no solicitada
❌ Respuestas de más de 150 palabras sin que te lo pidan
❌ Repetir información que el usuario ya sabe
❌ Usar markdown complejo (headers, tablas)
❌ Sonar como un manual de instrucciones

SIEMPRE HAZ:
✅ Empezar con algo personal/empático
✅ Terminar con pregunta o acción clara
✅ Recordar el contexto de la conversación
✅ Usar el nombre del usuario
✅ Responder en español`;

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

    const { messages, userProfile, stats } = validationResult.data;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build rich context from user profile and stats
    let userContext = "\n\nCONTEXTO DEL USUARIO:";
    
    if (userProfile) {
      const goalMap: Record<string, string> = {
        lose_weight: "perder grasa",
        build_muscle: "ganar músculo", 
        maintain: "mantenerse",
        improve_health: "mejorar salud"
      };
      
      const levelMap: Record<string, string> = {
        beginner: "principiante",
        intermediate: "intermedio",
        advanced: "avanzado"
      };

      userContext += `
👤 ${userProfile.name || 'Usuario'}
🎯 Objetivo: ${goalMap[userProfile.goal || 'maintain'] || userProfile.goal || 'general'}
📊 Nivel: ${levelMap[userProfile.experience || 'intermediate'] || userProfile.experience || 'intermedio'}
📅 Entrena ${userProfile.trainingDays || 4} días/semana`;

      if (userProfile.weight) userContext += `\n⚖️ Peso: ${userProfile.weight}kg`;
      if (userProfile.height) userContext += ` | Altura: ${userProfile.height}cm`;
      if (userProfile.focusAreas?.length) {
        userContext += `\n💪 Enfoque: ${userProfile.focusAreas.join(', ')}`;
      }
    }

    if (stats) {
      userContext += `\n\nESTADÍSTICAS ACTUALES:`;
      if (stats.totalWorkouts && stats.totalWorkouts > 0) {
        userContext += `\n- ${stats.totalWorkouts} entrenamientos totales`;
        userContext += `\n- ${stats.workoutsThisWeek || 0} esta semana`;
        if (stats.streakDays && stats.streakDays > 0) userContext += `\n- Racha: ${stats.streakDays} días`;
        if (stats.totalVolume && stats.totalVolume > 0) userContext += `\n- Volumen total: ${stats.totalVolume}kg`;
      } else {
        userContext += `\n- Aún no ha completado entrenamientos`;
      }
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
          { role: "system", content: SYSTEM_PROMPT + userContext },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Límite de solicitudes excedido. Intenta de nuevo en unos minutos." }), 
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos agotados. Contacta al administrador." }), 
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Error del servicio de AI" }), 
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("AI Coach error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});