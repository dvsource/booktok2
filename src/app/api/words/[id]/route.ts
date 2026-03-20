import { NextResponse } from "next/server";
import { archiveWord, toggleFavorite, updateContextualMeaning } from "@/lib/db";
import { addWordToArchiveCache } from "@/lib/cache";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { action, word } = body;

  try {
    if (action === "archive") {
      const count = await archiveWord(id);
      if (word) {
        await addWordToArchiveCache(word);
      }
      return NextResponse.json({ success: true, deletedOccurrences: count });
    }

    if (action === "favorite") {
      await toggleFavorite(id);
      return NextResponse.json({ success: true });
    }

    if (action === "update-context") {
      const { contextualMeaning } = body;
      await updateContextualMeaning(id, contextualMeaning);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Failed to update word" },
      { status: 500 }
    );
  }
}
