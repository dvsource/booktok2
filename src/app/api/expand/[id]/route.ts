import { NextResponse } from "next/server";
import { expandWordWithContext } from "@/lib/llm";
import { updateContextualMeaning, getWordOccurrences } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { contextSentences, word } = body;

  try {
    if (!word || !contextSentences) {
      return NextResponse.json(
        { error: "Missing word or contextSentences" },
        { status: 400 }
      );
    }

    const expansion = await expandWordWithContext(word, contextSentences);

    await updateContextualMeaning(id, expansion.contextualMeaning);

    return NextResponse.json(expansion);
  } catch (error) {
    console.error("Expand error:", error);
    return NextResponse.json(
      { error: "Failed to expand word" },
      { status: 500 }
    );
  }
}
