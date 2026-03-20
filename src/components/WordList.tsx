"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";
import { SwipeableWordItem } from "./SwipeableWordItem";
import { WordActionSheet } from "./WordActionSheet";
import { useUIStore } from "@/store/uiStore";
import type { WordOccurrenceView, WordOccurrencesPage } from "@/lib/db";

const PAGE_SIZE = 20;

interface WordListProps {
  bookId: string;
  readingOffset: number;
  onEmpty?: () => void;
}

function mapPages(
  old: InfiniteData<WordOccurrencesPage> | undefined,
  fn: (items: WordOccurrenceView[]) => WordOccurrenceView[]
): InfiniteData<WordOccurrencesPage> | undefined {
  if (!old) return old;
  return { ...old, pages: old.pages.map((p) => ({ ...p, items: fn(p.items) })) };
}

export function WordList({ bookId, readingOffset, onEmpty }: WordListProps) {
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { expandedId, toggleExpanded } = useUIStore();
  const [actionSheetOccurrence, setActionSheetOccurrence] = useState<WordOccurrenceView | null>(null);

  // ── Infinite fetch ─────────────────────────────────────────────────────────
  // readingOffset in the key ensures a fresh fetch whenever it changes
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery<WordOccurrencesPage>({
    queryKey: ["words", bookId, readingOffset],
    queryFn: async ({ pageParam }) => {
      const offset = pageParam as number;
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(offset),
        ...(readingOffset > 0 ? { readingPosition: String(readingOffset) } : {}),
      });
      const res = await fetch(`/api/books/${bookId}/words?${params}`);
      if (!res.ok) {
        toast.error("Failed to load words");
        throw new Error("Failed to fetch words");
      }
      const page: WordOccurrencesPage = await res.json();
      if (offset === 0 && page.items.length === 0) onEmpty?.();
      return page;
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + p.items.length, 0);
      return lastPage.hasMore ? loaded : undefined;
    },
    initialPageParam: 0,
  });

  const allItems = useMemo(
    () => data?.pages.flatMap((p) => p.items) ?? [],
    [data]
  );

  // ── Virtual scrolling ──────────────────────────────────────────────────────
  const rowVirtualizer = useVirtualizer({
    count: allItems.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 92,
    measureElement: (el) => el.getBoundingClientRect().height,
    overscan: 4,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    const last = virtualItems[virtualItems.length - 1];
    if (!last) return;
    if (last.index >= allItems.length - 4 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [virtualItems, allItems.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // ── Archive mutation ───────────────────────────────────────────────────────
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
      await queryClient.cancelQueries({ queryKey: ["words", bookId, readingOffset] });
      const snapshot = queryClient.getQueryData<InfiniteData<WordOccurrencesPage>>(["words", bookId, readingOffset]);
      queryClient.setQueryData<InfiniteData<WordOccurrencesPage>>(
        ["words", bookId, readingOffset],
        (old) => mapPages(old, (items) => items.filter((o) => o.word_id !== wordId))
      );
      return { snapshot };
    },
    onSuccess: () => toast.success("Word archived"),
    onError: (_err, _vars, context) => {
      if (context?.snapshot) queryClient.setQueryData(["words", bookId, readingOffset], context.snapshot);
      toast.error("Failed to archive — word restored");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["words", bookId, readingOffset] }),
  });

  // ── Favorite mutation ──────────────────────────────────────────────────────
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
      await queryClient.cancelQueries({ queryKey: ["words", bookId, readingOffset] });
      const snapshot = queryClient.getQueryData<InfiniteData<WordOccurrencesPage>>(["words", bookId, readingOffset]);
      queryClient.setQueryData<InfiniteData<WordOccurrencesPage>>(
        ["words", bookId, readingOffset],
        (old) =>
          mapPages(old, (items) =>
            items.map((o) => (o.word_id === wordId ? { ...o, is_favorite: !o.is_favorite } : o))
          )
      );
      return { snapshot };
    },
    onSuccess: (_data, { wordId }) => {
      const current = queryClient.getQueryData<InfiniteData<WordOccurrencesPage>>(["words", bookId, readingOffset]);
      const word = current?.pages.flatMap((p) => p.items).find((o) => o.word_id === wordId);
      toast.success(word?.is_favorite ? "Added to favorites" : "Removed from favorites");
    },
    onError: (_err, _vars, context) => {
      if (context?.snapshot) queryClient.setQueryData(["words", bookId, readingOffset], context.snapshot);
      toast.error("Failed to update favorite — reverted");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["words", bookId, readingOffset] }),
  });

  // ── Expand mutation ────────────────────────────────────────────────────────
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
    onSuccess: (result, { occurrenceId }) => {
      queryClient.setQueryData<InfiniteData<WordOccurrencesPage>>(
        ["words", bookId, readingOffset],
        (old) =>
          mapPages(old, (items) =>
            items.map((o) =>
              o.occurrence_id === occurrenceId
                ? { ...o, contextual_meaning: result.contextualMeaning }
                : o
            )
          )
      );
      toast.success("Context loaded");
    },
    onError: () => toast.error("Failed to load context"),
  });

  // ── Set reading offset mutation ────────────────────────────────────────────
  const setOffsetMutation = useMutation({
    mutationFn: async (position: number) => {
      const res = await fetch(`/api/books/${bookId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reading_offset: position }),
      });
      if (!res.ok) throw new Error("Failed to set offset");
    },
    onSuccess: () => {
      // Invalidate the book so the page re-reads reading_offset and the query key changes
      queryClient.invalidateQueries({ queryKey: ["book", bookId] });
      toast.success("Reading position saved");
    },
    onError: () => toast.error("Failed to save reading position"),
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleExpand = (occurrence: WordOccurrenceView) => {
    const isOpening = expandedId !== occurrence.occurrence_id;
    toggleExpanded(occurrence.occurrence_id);
    if (isOpening && !occurrence.contextual_meaning) {
      expandMutation.mutate({
        occurrenceId: occurrence.occurrence_id,
        word: occurrence.word,
        contextSentences: occurrence.context_sentences,
      });
    }
  };

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto">
        <div className="max-w-lg mx-auto px-4 pt-4 space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-border rounded-md animate-pulse" style={{ width: `${40 + (i * 17) % 35}%` }} />
                  <div className="h-3.5 bg-border rounded-md animate-pulse opacity-60" style={{ width: "90%" }} />
                  <div className="h-3.5 bg-border rounded-md animate-pulse opacity-40" style={{ width: "70%" }} />
                </div>
                <div className="w-4 h-4 bg-border rounded animate-pulse flex-shrink-0 mt-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (allItems.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-16 h-16 bg-accent-soft rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <p className="text-fg font-semibold">All caught up!</p>
          <p className="text-fg-muted text-sm mt-1">No more words to learn in this book.</p>
        </div>
      </div>
    );
  }

  // ── Virtual list ───────────────────────────────────────────────────────────
  return (
    <>
      <div ref={scrollRef} className="h-full overflow-y-auto">
        <div className="h-4" aria-hidden />
        <div
          className="max-w-lg mx-auto"
          style={{ position: "relative", height: rowVirtualizer.getTotalSize() }}
        >
          {virtualItems.map((vi) => {
            const occurrence = allItems[vi.index];
            const isExpanding =
              expandMutation.isPending &&
              expandMutation.variables?.occurrenceId === occurrence.occurrence_id;

            return (
              <div
                key={vi.key}
                data-index={vi.index}
                ref={rowVirtualizer.measureElement}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  padding: "0 16px 12px",
                  transform: `translateY(${vi.start}px)`,
                }}
              >
                <SwipeableWordItem
                  word={occurrence.word}
                  meaning={occurrence.general_meaning || undefined}
                  isFavorite={occurrence.is_favorite}
                  occurrence={occurrence.occurrence}
                  onArchive={() =>
                    archiveMutation.mutate({ wordId: occurrence.word_id, word: occurrence.word })
                  }
                  onFavorite={() => favoriteMutation.mutate({ wordId: occurrence.word_id })}
                  onExpand={() => handleExpand(occurrence)}
                  onLongPress={() => setActionSheetOccurrence(occurrence)}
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
              </div>
            );
          })}
        </div>

        {isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          </div>
        )}
        <div className="h-8" aria-hidden />
      </div>

      {/* Action sheet — rendered in a portal */}
      <WordActionSheet
        word={actionSheetOccurrence?.word ?? ""}
        isFavorite={actionSheetOccurrence?.is_favorite ?? false}
        isOpen={actionSheetOccurrence !== null}
        onSetOffset={() => {
          if (!actionSheetOccurrence) return;
          setOffsetMutation.mutate(actionSheetOccurrence.position);
        }}
        onToggleFavorite={() => {
          if (!actionSheetOccurrence) return;
          favoriteMutation.mutate({ wordId: actionSheetOccurrence.word_id });
        }}
        onArchive={() => {
          if (!actionSheetOccurrence) return;
          archiveMutation.mutate({
            wordId: actionSheetOccurrence.word_id,
            word: actionSheetOccurrence.word,
          });
        }}
        onClose={() => setActionSheetOccurrence(null)}
      />
    </>
  );
}
