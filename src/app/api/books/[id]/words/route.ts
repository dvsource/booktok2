import { NextResponse } from "next/server";
import { getWordOccurrencesPage } from "@/lib/db";

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 20;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);

  const limit = Math.min(
    Number(searchParams.get("limit") ?? DEFAULT_LIMIT),
    MAX_LIMIT
  );
  const offset = Math.max(Number(searchParams.get("offset") ?? 0), 0);
  const readingPosition = Math.max(Number(searchParams.get("readingPosition") ?? 0), 0);

  try {
    const result = await getWordOccurrencesPage(id, limit, offset, readingPosition);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch word occurrences" },
      { status: 500 }
    );
  }
}
