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
      <main className="min-h-screen p-4 max-w-lg mx-auto">
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      </main>
    );
  }

  if (!book) {
    return (
      <main className="min-h-screen p-4 max-w-lg mx-auto">
        <p>Book not found</p>
        <Link href="/" className="text-blue-600 underline">
          Back to books
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 max-w-lg mx-auto">
      <header className="mb-4">
        <Link href="/" className="text-blue-600 text-sm">
          ← Back to books
        </Link>
        <h1 className="text-xl font-bold mt-2">{book.title}</h1>
        {book.author && (
          <p className="text-gray-600 text-sm">{book.author}</p>
        )}
        <p className="text-xs text-gray-400 mt-1">
          Swipe left to archive, right to favorite
        </p>
      </header>
      <WordList bookId={id} />
    </main>
  );
}
