"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { WordList } from "@/components/WordList";
import type { Book } from "@/lib/types";

export default function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBook();
  }, [id]);

  const fetchBook = async () => {
    try {
      const res = await fetch(`/api/books/${id}`);
      const data = await res.json();
      setBook(data);
    } catch (error) {
      console.error("Failed to fetch book:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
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
        <h1 className="text-xl font-bold text-fg leading-tight">{book.title}</h1>
        {book.author && (
          <p className="text-fg-muted text-sm mt-0.5">{book.author}</p>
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
        </div>
      </header>

      {/* Scrollable word list */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg w-full mx-auto px-4 py-4 pb-8">
          <WordList bookId={id} />
        </div>
      </main>
    </div>
  );
}
