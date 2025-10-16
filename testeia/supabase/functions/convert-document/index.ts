import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ConversionRequest {
  conversionId: string;
  originalFilename: string;
  originalFormat: string;
  targetFormat: string;
  fileData: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Invalid authentication");
    }

    const requestData: ConversionRequest = await req.json();

    await supabaseClient
      .from("conversions")
      .update({ status: "processing" })
      .eq("id", requestData.conversionId);

    const base64Data = requestData.fileData.split(",")[1] || requestData.fileData;
    const fileBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

    const mockConvertedData = await simulateConversion(
      fileBuffer,
      requestData.originalFormat,
      requestData.targetFormat
    );

    const filename = `${crypto.randomUUID()}.${requestData.targetFormat}`;
    const { data: uploadData, error: uploadError } = await supabaseClient.storage
      .from("conversions")
      .upload(`${user.id}/${filename}`, mockConvertedData, {
        contentType: getContentType(requestData.targetFormat),
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: urlData } = await supabaseClient.storage
      .from("conversions")
      .createSignedUrl(`${user.id}/${filename}`, 3600);

    await supabaseClient
      .from("conversions")
      .update({
        status: "completed",
        download_url: urlData?.signedUrl,
        completed_at: new Date().toISOString(),
      })
      .eq("id", requestData.conversionId);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Conversion completed",
        downloadUrl: urlData?.signedUrl,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Conversion error:", error);

    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    try {
      const supabaseClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const requestData = await req.json().catch(() => ({ conversionId: null }));
      if (requestData.conversionId) {
        await supabaseClient
          .from("conversions")
          .update({
            status: "failed",
            error_message: errorMessage,
          })
          .eq("id", requestData.conversionId);
      }
    } catch (updateError) {
      console.error("Error updating conversion status:", updateError);
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

async function simulateConversion(
  inputData: Uint8Array,
  fromFormat: string,
  toFormat: string
): Promise<Uint8Array> {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const mockContent = `Converted from ${fromFormat.toUpperCase()} to ${toFormat.toUpperCase()}\n\nOriginal file size: ${inputData.length} bytes\nTimestamp: ${new Date().toISOString()}\n\nThis is a simulated conversion. In production, you would integrate with actual conversion libraries or services.`;

  return new TextEncoder().encode(mockContent);
}

function getContentType(format: string): string {
  const contentTypes: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    doc: "application/msword",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    xls: "application/vnd.ms-excel",
    txt: "text/plain",
  };
  return contentTypes[format.toLowerCase()] || "application/octet-stream";
}
