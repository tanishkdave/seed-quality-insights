import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { image } = await req.json();

    if (!image) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Analyzing seed image with AI...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          {
            role: "system",
            content: `You are an expert agricultural scientist specializing in seed quality assessment. Analyze seed images and provide comprehensive quality reports following these criteria:

**Physical Characteristics:**
- Seed size uniformity and dimensions
- Color consistency and appearance
- Surface texture and coating condition
- Freedom from damage (cracks, chips, discoloration)
- Presence of debris or foreign matter

**Viability Indicators:**
- Germination potential (estimated percentage)
- Signs of aging or deterioration
- Dormancy status

**Health Assessment:**
- Disease symptoms (fungal, bacterial, viral)
- Pest damage indicators
- Storage condition impacts

**Quality Grading:**
- Premium Grade: 95%+ germination, uniform, disease-free
- Certified Grade: 85-94% germination, minor variations acceptable
- Standard Grade: 75-84% germination, suitable for general use
- Below Standard: <75% germination, not recommended

Provide your response as a structured JSON object with these exact fields:
{
  "overallGrade": "Premium Grade / Certified Grade / Standard Grade / Below Standard",
  "germination": "Brief germination assessment",
  "physicalQuality": "Brief physical quality assessment",
  "healthAssessment": "Brief health status assessment",
  "recommendations": ["rec1", "rec2", "rec3"],
  "detailedAnalysis": "Comprehensive paragraph analysis"
}`,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this seed sample image and provide a comprehensive quality assessment report.",
              },
              {
                type: "image_url",
                image_url: {
                  url: image,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "AI analysis failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    console.log("AI response received");

    const content = data.choices[0].message.content;
    
    // Extract JSON from the response (handle both direct JSON and markdown-wrapped JSON)
    let report;
    try {
      // Try to find JSON in markdown code blocks
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || 
                       content.match(/```\n([\s\S]*?)\n```/);
      
      if (jsonMatch) {
        report = JSON.parse(jsonMatch[1]);
      } else {
        // Try parsing the entire content as JSON
        report = JSON.parse(content);
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Fallback: create a basic report from the text response
      report = {
        overallGrade: "Analysis Complete",
        germination: "See detailed analysis",
        physicalQuality: "See detailed analysis",
        healthAssessment: "See detailed analysis",
        recommendations: ["Review the detailed analysis below"],
        detailedAnalysis: content,
      };
    }

    console.log("Seed quality analysis complete");

    return new Response(
      JSON.stringify({ report }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in analyze-seed-quality:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
