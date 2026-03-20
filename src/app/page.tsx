import { BookList } from "@/components/BookList";

export default function Home() {
  return (
    <main className="min-h-screen p-4 max-w-lg mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">BookTok</h1>
        <p className="text-gray-600 text-sm">Your vocabulary learning companion</p>
      </header>
      <BookList />
    </main>
  );
}
