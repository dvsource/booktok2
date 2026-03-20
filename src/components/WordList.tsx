"use client";

import { useState, useEffect } from "react";
import { SwipeableWordItem } from "./SwipeableWordItem";
import type { WordOccurrenceView } from "@/lib/db";

interface WordListProps {
  bookId: string;
  onEmpty?: () => void;
}

export function WordList({ bookId, onEmpty }: WordListProps) {
  const [occurrences, setOccurrences] = useState<WordOccurrenceView[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanding, setExpanding] = useState<string | null>(null);

  useEffect(() => {
    fetchOccurrences();
  }, [bookId]);

  const fetchOccurrences = async () => {
    try {
      const res = await fetch(`/api/books/${bookId}/words`);
      const data = await res.json();
      setOccurrences(data);
      if (data.length === 0 && onEmpty) {
        onEmpty();
      }
    } catch (error) {
      console.error("Failed to fetch occurrences:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (occurrenceId: string, wordId: string, word: string) => {
    try {
      await fetch(`/api/words/${wordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive", word }),
      });
      setOccurrences((prev) => prev.filter((o) => o.word_id !== wordId));
    } catch (error) {
      console.error("Failed to archive:", error);
    }
  };

  const handleFavorite = async (wordId: string) => {
    try {
      await fetch(`/api/words/${wordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "favorite" }),
      });
      setOccurrences((prev) =>
        prev.map((o) =>
          o.word_id === wordId ? { ...o, is_favorite: !o.is_favorite } : o
        )
      );
    } catch (error) {
      console.error("Failed to favorite:", error);
    }
  };

  const handleExpand = async (occurrence: WordOccurrenceView) => {
    if (expandedId === occurrence.occurrence_id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(occurrence.occurrence_id);

    if (!occurrence.contextual_meaning) {
      setExpanding(occurrence.occurrence_id);
      try {
        const res = await fetch(`/api/expand/${occurrence.occurrence_id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: occurrence.word,
            contextSentences: occurrence.context_sentences,
          }),
        });
        const data = await res.json();

        setOccurrences((prev) =>
          prev.map((o) =>
            o.occurrence_id === occurrence.occurrence_id
              ? {
                  ...o,
                  contextual_meaning: data.contextualMeaning,
                }
              : o
          )
        );
      } catch (error) {
        console.error("Failed to expand:", error);
      } finally {
        setExpanding(null);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (occurrences.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No words to learn. Great job!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {occurrences.map((occurrence) => (
        <SwipeableWordItem
          key={occurrence.occurrence_id}
          word={occurrence.word}
          meaning={occurrence.general_meaning || undefined}
          isFavorite={occurrence.is_favorite}
          occurrence={occurrence.occurrence}
          onArchive={() =>
            handleArchive(occurrence.occurrence_id, occurrence.word_id, occurrence.word)
          }
          onFavorite={() => handleFavorite(occurrence.word_id)}
          onExpand={() => handleExpand(occurrence)}
          isExpanded={expandedId === occurrence.occurrence_id}
          expandedContent={
            <div className="mt-4 pt-4 border-t border-gray-200">
              {expanding === occurrence.occurrence_id ? (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                <>
                  {occurrence.contextual_meaning && (
                    <div>
                      <h4 className="font-medium text-sm text-gray-700 mb-1">
                        In Context
                      </h4>
                      <p className="text-gray-600 text-sm">
                        {occurrence.contextual_meaning}
                      </p>
                    </div>
                  )}
                  {occurrence.context_sentences &&
                    occurrence.context_sentences.length > 0 && (
                      <div className="mt-3">
                        <h4 className="font-medium text-sm text-gray-700 mb-1">
                          Context
                        </h4>
                        <p className="text-gray-500 text-xs italic">
                          {occurrence.context_sentences.join(" ")}
                        </p>
                      </div>
                    )}
                </>
              )}
            </div>
          }
        />
      ))}
    </div>
  );
}
