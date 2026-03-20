import { NextResponse } from "next/server";
import { getWordOccurrences } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const occurrences = await getWordOccurrences(id);
    return NextResponse.json(occurrences);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch word occurrences" },
      { status: 500 }
    );
  }
}
