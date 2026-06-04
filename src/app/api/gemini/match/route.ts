import { NextRequest, NextResponse } from "next/server";
import { findMatches } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { newItem, oppositeItems } = body;

    if (!newItem || !oppositeItems) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const matches = await findMatches(newItem, oppositeItems);

    return NextResponse.json({ success: true, matches });
  } catch (error) {
    console.error("Gemini matching error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to find matches" },
      { status: 500 }
    );
  }
}
