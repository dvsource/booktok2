"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { Book } from "@/lib/types";

export function BookList() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await fetch("/api/books");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBooks(data);
    } catch {
      toast.error("Failed to load books");
    } finally {
      setLoading(false);
    }
  };

  const handleFinishBook = async (bookId: string) => {
    if (!confirm("Finish this book? Non-favorite words will be removed.")) return;
    const toastId = toast.loading("Finishing book…");
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: "POST" });
      if (!res.ok) throw new Error();
      await fetchBooks();
      toast.success("Book finished", { id: toastId });
    } catch {
      toast.error("Failed to finish book", { id: toastId });
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!confirm("Delete this book and all its words?")) return;
    const toastId = toast.loading("Deleting book…");
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      toast.success("Book deleted", { id: toastId });
    } catch {
      toast.error("Failed to delete book", { id: toastId });
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-border animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 bg-border rounded-md animate-pulse" />
                <div className="h-3 w-28 bg-border rounded-md animate-pulse opacity-60" />
                <div className="h-3 w-20 bg-border rounded-md animate-pulse opacity-40" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-accent-soft rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/>
          </svg>
        </div>
        <p className="text-fg font-semibold">No books yet</p>
        <p className="text-fg-muted text-sm mt-1 max-w-xs mx-auto">
          Process a PDF using the booktok-processor CLI to get started
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {books.map((book) => (
        <div
          key={book.id}
          className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden"
        >
          <Link href={`/book/${book.id}`} className="flex items-start gap-3 p-4 active:bg-fg/[0.03] transition-colors">
            <div className="w-10 h-10 bg-accent-soft rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/>
                <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/>
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-fg leading-tight truncate">{book.title}</h2>
              {book.author && (
                <p className="text-fg-muted text-sm mt-0.5 truncate">{book.author}</p>
              )}
              <p className="text-fg-faint text-xs mt-1">{book.total_words} words to learn</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--fg-faint)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-1">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
          <div className="flex gap-2 px-4 pb-3 pt-0">
            <button
              onClick={() => handleFinishBook(book.id)}
              className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg font-medium active:bg-emerald-100 transition-colors"
            >
              Finish Book
            </button>
            <button
              onClick={() => handleDeleteBook(book.id)}
              className="text-xs px-3 py-1.5 bg-red-50 text-red-600 rounded-lg font-medium active:bg-red-100 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
