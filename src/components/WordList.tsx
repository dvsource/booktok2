"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SwipeableWordItem } from "./SwipeableWordItem";
import { useUIStore } from "@/store/uiStore";
import type { WordOccurrenceView } from "@/lib/db";

interface WordListProps {
  bookId: string;
  onEmpty?: () => void;
}

export function WordList({ bookId, onEmpty }: WordListProps) {
  const queryClient = useQueryClient();
  const { expandedId, toggleExpanded } = useUIStore();

  // ── Fetch ────────────────────────────────────────────────────────────────
  const { data: occurrences = [], isLoading } = useQuery<WordOccurrenceView[]>({
    queryKey: ["words", bookId],
    queryFn: async () => {
      const res = await fetch(`/api/books/${bookId}/words`);
      if (!res.ok) {
        toast.error("Failed to load words");
        throw new Error("Failed to fetch words");
      }
      const data = await res.json();
      if (data.length === 0) onEmpty?.();
      return data;
    },
  });

  // ── Archive mutation (optimistic remove) ─────────────────────────────────
  const archiveMutation = useMutation({
    mutationFn: async ({ wordId, word }: { wordId: string; word: string }) => {
      const res = await fetch(`/api/words/${wordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive", word }),
      });
      if (!res.ok) throw new Error("Archive failed");
    },
    onMutate: async ({ wordId }) => {
      await queryClient.cancelQueries({ queryKey: ["words", bookId] });
      const snapshot = queryClient.getQueryData<WordOccurrenceView[]>(["words", bookId]);
      queryClient.setQueryData<WordOccurrenceView[]>(["words", bookId], (old) =>
        old?.filter((o) => o.word_id !== wordId) ?? []
      );
      return { snapshot };
    },
    onSuccess: () => {
      toast.success("Word archived");
    },
    onError: (_err, _vars, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(["words", bookId], context.snapshot);
      }
      toast.error("Failed to archive — word restored");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["words", bookId] });
    },
  });

  // ── Favorite mutation (optimistic toggle) ────────────────────────────────
  const favoriteMutation = useMutation({
    mutationFn: async ({ wordId }: { wordId: string }) => {
      const res = await fetch(`/api/words/${wordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "favorite" }),
      });
      if (!res.ok) throw new Error("Favorite failed");
    },
    onMutate: async ({ wordId }) => {
      await queryClient.cancelQueries({ queryKey: ["words", bookId] });
      const snapshot = queryClient.getQueryData<WordOccurrenceView[]>(["words", bookId]);
      queryClient.setQueryData<WordOccurrenceView[]>(["words", bookId], (old) =>
        old?.map((o) => (o.word_id === wordId ? { ...o, is_favorite: !o.is_favorite } : o)) ?? []
      );
      return { snapshot };
    },
    onSuccess: (_data, { wordId }) => {
      // Optimistic update already applied — is_favorite reflects the NEW state
      const current = queryClient.getQueryData<WordOccurrenceView[]>(["words", bookId]);
      const word = current?.find((o) => o.word_id === wordId);
      toast.success(word?.is_favorite ? "Added to favorites" : "Removed from favorites");
    },
    onError: (_err, _vars, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(["words", bookId], context.snapshot);
      }
      toast.error("Failed to update favorite — reverted");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["words", bookId] });
    },
  });

  // ── Expand / contextual meaning mutation ─────────────────────────────────
  const expandMutation = useMutation({
    mutationFn: async ({
      occurrenceId,
      word,
      contextSentences,
    }: {
      occurrenceId: string;
      word: string;
      contextSentences: string[] | null;
    }) => {
      const res = await fetch(`/api/expand/${occurrenceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, contextSentences }),
      });
      if (!res.ok) throw new Error("Expand failed");
      return res.json() as Promise<{ contextualMeaning: string }>;
    },
    onSuccess: (data, { occurrenceId }) => {
      queryClient.setQueryData<WordOccurrenceView[]>(["words", bookId], (old) =>
        old?.map((o) =>
          o.occurrence_id === occurrenceId
            ? { ...o, contextual_meaning: data.contextualMeaning }
            : o
        ) ?? []
      );
      toast.success("Context loaded");
    },
    onError: () => {
      toast.error("Failed to load context");
    },
  });

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleExpand = (occurrence: WordOccurrenceView) => {
    toggleExpanded(occurrence.occurrence_id);

    const isOpening = expandedId !== occurrence.occurrence_id;
    if (isOpening && !occurrence.contextual_meaning) {
      expandMutation.mutate({
        occurrenceId: occurrence.occurrence_id,
        word: occurrence.word,
        contextSentences: occurrence.context_sentences,
      });
    }
  };

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <div
                  className="h-5 bg-border rounded-md animate-pulse"
                  style={{ width: `${40 + (i * 17) % 35}%` }}
                />
                <div className="h-3.5 bg-border rounded-md animate-pulse opacity-60" style={{ width: "90%" }} />
                <div className="h-3.5 bg-border rounded-md animate-pulse opacity-40" style={{ width: "70%" }} />
              </div>
              <div className="w-4 h-4 bg-border rounded animate-pulse flex-shrink-0 mt-1" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (occurrences.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-accent-soft rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <p className="text-fg font-semibold">All caught up!</p>
        <p className="text-fg-muted text-sm mt-1">No more words to learn in this book.</p>
      </div>
    );
  }

  return (
    <div>
      {occurrences.map((occurrence) => {
        const isExpanding =
          expandMutation.isPending &&
          expandMutation.variables?.occurrenceId === occurrence.occurrence_id;

        return (
          <SwipeableWordItem
            key={occurrence.occurrence_id}
            word={occurrence.word}
            meaning={occurrence.general_meaning || undefined}
            isFavorite={occurrence.is_favorite}
            occurrence={occurrence.occurrence}
            onArchive={() =>
              archiveMutation.mutate({
                wordId: occurrence.word_id,
                word: occurrence.word,
              })
            }
            onFavorite={() => favoriteMutation.mutate({ wordId: occurrence.word_id })}
            onExpand={() => handleExpand(occurrence)}
            isExpanded={expandedId === occurrence.occurrence_id}
            expandedContent={
              <div className="px-4 pb-4 pt-3 border-t border-border">
                {isExpanding ? (
                  <div className="flex items-center gap-2.5 py-3">
                    <div className="w-4 h-4 rounded-full border-2 border-accent border-t-transparent animate-spin flex-shrink-0" />
                    <span className="text-fg-muted text-sm">Generating context…</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {occurrence.contextual_meaning && (
                      <div>
                        <p className="text-xs font-semibold text-accent uppercase tracking-wider mb-1.5">
                          In this book
                        </p>
                        <p className="text-fg text-sm leading-relaxed">
                          {occurrence.contextual_meaning}
                        </p>
                      </div>
                    )}
                    {occurrence.context_sentences && occurrence.context_sentences.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-fg-faint uppercase tracking-wider mb-1.5">
                          Context
                        </p>
                        <p className="text-fg-muted text-sm italic leading-relaxed border-l-2 border-border pl-3">
                          {occurrence.context_sentences.join(" ")}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            }
          />
        );
      })}
    </div>
  );
}
