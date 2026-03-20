"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { WordList } from "@/components/WordList";
import type { Book } from "@/lib/types";

export default function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const { data: book, isLoading } = useQuery<Book>({
    queryKey: ["book", id],
    queryFn: async () => {
      const res = await fetch(`/api/books/${id}`);
      if (!res.ok) throw new Error("Book not found");
      return res.json();
    },
  });

  const resetOffsetMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/books/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reading_offset: 0 }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["book", id] });
      const snapshot = queryClient.getQueryData<Book>(["book", id]);
      queryClient.setQueryData<Book>(["book", id], (old) =>
        old ? { ...old, reading_offset: 0 } : old
      );
      return { snapshot };
    },
    onSuccess: () => toast.success("Reading position reset — showing all words"),
    onError: (_err, _vars, context) => {
      if (context?.snapshot) queryClient.setQueryData(["book", id], context.snapshot);
      toast.error("Failed to reset reading position");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["book", id] }),
  });

  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg">
        <div className="w-7 h-7 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex flex-col h-dvh bg-bg px-4 pt-10 max-w-lg mx-auto">
        <p className="text-fg-muted">Book not found.</p>
        <Link href="/" className="text-accent text-sm mt-2 inline-block font-medium">
          ← Back to books
        </Link>
      </div>
    );
  }

  const hasOffset = book.reading_offset > 0;

  return (
    <div className="flex flex-col h-dvh bg-bg">
      {/* Sticky header */}
      <header className="flex-shrink-0 bg-bg border-b border-border px-4 pt-8 pb-4 max-w-lg w-full mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-accent text-sm font-medium mb-4"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Books
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-fg leading-tight truncate">{book.title}</h1>
            {book.author && (
              <p className="text-fg-muted text-sm mt-0.5 truncate">{book.author}</p>
            )}
          </div>

          {/* Reset offset button — only shown when offset is active */}
          {hasOffset && (
            <button
              onClick={() => resetOffsetMutation.mutate()}
              disabled={resetOffsetMutation.isPending}
              className="flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold text-accent bg-accent-soft px-3 py-1.5 rounded-xl active:opacity-70 transition-opacity disabled:opacity-50"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 102.13-9.36L1 10" />
              </svg>
              Reset offset
            </button>
          )}
        </div>

        {/* Reading position indicator */}
        {hasOffset && (
          <div className="flex items-center gap-1.5 mt-2">
            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
            <p className="text-xs text-accent font-medium">
              Reading from position {book.reading_offset} onwards
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1.5 text-xs text-fg-faint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
              <line x1="3" y1="12" x2="15" y2="12" />
            </svg>
            <span>Swipe left to archive</span>
          </div>
          <span className="text-fg-faint text-xs">·</span>
          <div className="flex items-center gap-1.5 text-xs text-fg-faint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span>Swipe right to favorite</span>
          </div>
          <span className="text-fg-faint text-xs">·</span>
          <div className="flex items-center gap-1.5 text-xs text-fg-faint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>Hold for more</span>
          </div>
        </div>
      </header>

      {/* Scrollable word list */}
      <main className="flex-1 overflow-hidden min-h-0">
        <WordList
          bookId={id}
          readingOffset={book.reading_offset ?? 0}
        />
      </main>
    </div>
  );
}
