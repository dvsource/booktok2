import { BookList } from "@/components/BookList";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-lg mx-auto px-4 pb-10">
        <header className="pt-10 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent rounded-2xl flex items-center justify-center shadow-sm flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/>
                <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-fg leading-none">BookTok</h1>
              <p className="text-fg-muted text-sm mt-0.5">Vocabulary from your books</p>
            </div>
          </div>
        </header>
        <BookList />
      </div>
    </main>
  );
}
