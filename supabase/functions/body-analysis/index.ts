import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema - max 5MB for base64 images
const MAX_IMAGE_SIZE = 5_000_000;

const requestSchema = z.object({
  frontImage: z.string().max(MAX_IMAGE_SIZE).refine(
    (val) => val.startsWith('data:image/'),
    { message: 'frontImage must be a valid base64 image' }
  ),
  sideImage: z.string().max(MAX_IMAGE_SIZE).refine(
    (val) => val.startsWith('data:image/'),
    { message: 'sideImage must be a valid base64 image' }
  ),
  userInfo: z.object({
    height: z.number().min(50).max(300).optional(),
    weight: z.number().min(20).max(500).optional(),
    age: z.number().min(1).max(150).optional(),
    gender: z.string().max(20).optional(),
  }).optional(),
});

const SYSTEM_PROMPT = `Eres un experto en análisis corporal y composición física. Analiza las dos imágenes proporcionadas (foto frontal y lateral) de una persona y proporciona un análisis detallado.

IMPORTANTE: Proporciona estimaciones realistas basadas en lo que puedes observar visualmente. Si no puedes determinar algo con precisión, indica un rango razonable.

Sé objetivo y constructivo en tu análisis. Basa tu análisis en:
- Proporciones corporales visibles
- Desarrollo muscular observable
- Postura general
- Distribución de masa corporal`;

const analysisToolSchema = {
  type: "function",
  function: {
    name: "submit_body_analysis",
    description: "Submit the complete body analysis results based on the images provided",
    parameters: {
      type: "object",
      properties: {
        bodyType: {
          type: "string",
          enum: ["ectomorfo", "mesomorfo", "endomorfo", "ecto-mesomorfo", "meso-endomorfo"],
          description: "The body type classification"
        },
        estimatedBodyFat: {
          type: "object",
          properties: {
            min: { type: "number", description: "Minimum estimated body fat percentage" },
            max: { type: "number", description: "Maximum estimated body fat percentage" },
            estimate: { type: "number", description: "Best estimate of body fat percentage" }
          },
          required: ["min", "max", "estimate"]
        },
        muscleSymmetry: {
          type: "object",
          properties: {
            score: { type: "number", description: "Symmetry score from 1-100" },
            observations: { type: "string", description: "Observations about muscle symmetry" }
          },
          required: ["score", "observations"]
        },
        posture: {
          type: "object",
          properties: {
            score: { type: "number", description: "Posture score from 1-100" },
            issues: { type: "array", items: { type: "string" }, description: "List of posture issues if any" },
            recommendations: { type: "array", items: { type: "string" }, description: "Posture recommendations" }
          },
          required: ["score", "issues", "recommendations"]
        },
        muscleGroups: {
          type: "object",
          properties: {
            chest: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            },
            back: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            },
            shoulders: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            },
            arms: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            },
            core: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            },
            legs: {
              type: "object",
              properties: {
                development: { type: "string", enum: ["bajo", "medio", "alto"] },
                score: { type: "number" }
              },
              required: ["development", "score"]
            }
          },
          required: ["chest", "back", "shoulders", "arms", "core", "legs"]
        },
        overallFitnessScore: { type: "number", description: "Overall fitness score from 1-100" },
        recommendations: {
          type: "array",
          items: { type: "string" },
          description: "3-5 personalized fitness recommendations"
        },
        areasToImprove: {
          type: "array",
          items: { type: "string" },
          description: "Areas that need improvement"
        },
        strengths: {
          type: "array",
          items: { type: "string" },
          description: "Physical strengths observed"
        }
      },
      required: [
        "bodyType",
        "estimatedBodyFat",
        "muscleSymmetry",
        "posture",
        "muscleGroups",
        "overallFitnessScore",
        "recommendations",
        "areasToImprove",
        "strengths"
      ]
    }
  }
};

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

    const { frontImage, sideImage, userInfo } = validationResult.data;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Add user context if provided
    let contextInfo = "";
    if (userInfo) {
      const parts = [];
      if (userInfo.height) parts.push(`Altura: ${userInfo.height}cm`);
      if (userInfo.weight) parts.push(`Peso: ${userInfo.weight}kg`);
      if (userInfo.age) parts.push(`Edad: ${userInfo.age} años`);
      if (userInfo.gender) parts.push(`Sexo: ${userInfo.gender}`);
      if (parts.length > 0) {
        contextInfo = `\n\nInformación adicional del usuario: ${parts.join(", ")}`;
      }
    }

    const userPrompt = `Analiza estas dos fotos corporales (frontal y lateral) y proporciona un análisis detallado usando la función submit_body_analysis.${contextInfo}`;

    console.log("Sending request to AI gateway with tool calling...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { 
            role: "user", 
            content: [
              { type: "text", text: userPrompt },
              { type: "image_url", image_url: { url: frontImage } },
              { type: "image_url", image_url: { url: sideImage } }
            ]
          }
        ],
        tools: [analysisToolSchema],
        tool_choice: { type: "function", function: { name: "submit_body_analysis" } }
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
        JSON.stringify({ error: "Error del servicio de análisis" }), 
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await response.json();
    console.log("AI response received:", JSON.stringify(result).slice(0, 500));
    
    // Extract the tool call arguments
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall && toolCall.function?.arguments) {
      let analysisData;
      try {
        analysisData = JSON.parse(toolCall.function.arguments);
        console.log("Successfully parsed tool call arguments");
      } catch (parseError) {
        console.error("Error parsing tool call arguments:", parseError);
        throw new Error("Error al procesar los datos del análisis");
      }
      
      return new Response(
        JSON.stringify(analysisData), 
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    // Fallback: try to parse from content if tool call not present
    const content = result.choices?.[0]?.message?.content;
    if (content) {
      console.log("No tool call found, trying to parse from content...");
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysisData = JSON.parse(jsonMatch[0]);
        return new Response(
          JSON.stringify(analysisData), 
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    console.error("No valid analysis data found in response");
    throw new Error("No se pudo obtener el análisis de las imágenes");

  } catch (e) {
    console.error("Body analysis error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});