"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
      const data = await res.json();
      setBooks(data);
    } catch (error) {
      console.error("Failed to fetch books:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFinishBook = async (bookId: string) => {
    if (!confirm("Finish this book? Non-favorite words will be removed.")) {
      return;
    }

    try {
      await fetch(`/api/books/${bookId}`, { method: "POST" });
      fetchBooks();
    } catch (error) {
      console.error("Failed to finish book:", error);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!confirm("Delete this book and all its words?")) {
      return;
    }

    try {
      await fetch(`/api/books/${bookId}`, { method: "DELETE" });
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
    } catch (error) {
      console.error("Failed to delete book:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No books yet.</p>
        <p className="text-sm mt-2">
          Process a PDF using the booktok-processor CLI.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {books.map((book) => (
        <div
          key={book.id}
          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          <Link href={`/book/${book.id}`} className="block">
            <h2 className="font-semibold text-lg">{book.title}</h2>
            {book.author && (
              <p className="text-gray-600 text-sm">{book.author}</p>
            )}
            <p className="text-gray-500 text-xs mt-1">
              {book.total_words} words
            </p>
          </Link>
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => handleFinishBook(book.id)}
              className="text-xs px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
            >
              Finish Book
            </button>
            <button
              onClick={() => handleDeleteBook(book.id)}
              className="text-xs px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
