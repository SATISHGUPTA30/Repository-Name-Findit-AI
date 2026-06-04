import { NextRequest, NextResponse } from "next/server";
import { analyzeItemImage, analyzeTextItem } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageBase64, itemName, itemDescription, location } = body;

    const analysis = imageBase64
      ? await analyzeItemImage(
          imageBase64,
          itemName || "",
          itemDescription || "",
          location || ""
        )
      : await analyzeTextItem(
          itemName || "Unknown Item",
          itemDescription || "",
          location || ""
        );

    return NextResponse.json({
      success: true,
      analysis,
      tags: analysis.tags,
    });
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to analyze image" },
      { status: 500 }
    );
  }
}
