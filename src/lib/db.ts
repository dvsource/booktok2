import { createClient } from "@supabase/supabase-js";

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables");
  }

  return createClient(supabaseUrl, supabaseKey);
}

export interface Book {
  id: string;
  title: string;
  author?: string;
  total_words?: number;
  created_at: string;
}

export interface WordOccurrenceView {
  occurrence_id: string;
  word_id: string;
  word: string;
  general_meaning?: string;
  is_favorite: boolean;
  meaning_not_found: boolean;
  book_id: string;
  book_title: string;
  context_sentences: string[];
  contextual_meaning?: string;
  position: number;
  occurrence: number;
  created_at: string;
}

export async function getBooks(): Promise<Book[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getBook(id: string): Promise<Book | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return null;
  return data;
}

export async function getWordOccurrences(bookId: string): Promise<WordOccurrenceView[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("word_occurrences_view")
    .select("*")
    .eq("book_id", bookId)
    .order("position", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function archiveWord(wordId: string): Promise<number> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("archive_word", {
    p_word_id: wordId,
  });

  if (error) throw error;
  return data;
}

export async function toggleFavorite(wordId: string): Promise<void> {
  const supabase = getSupabase();
  const { data: word } = await supabase
    .from("words")
    .select("is_favorite")
    .eq("id", wordId)
    .single();

  const { error } = await supabase
    .from("words")
    .update({ is_favorite: !word?.is_favorite })
    .eq("id", wordId);

  if (error) throw error;
}

export async function updateContextualMeaning(
  occurrenceId: string,
  contextualMeaning: string
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from("occurrences")
    .update({ contextual_meaning: contextualMeaning })
    .eq("id", occurrenceId);

  if (error) throw error;
}

export async function finishBook(bookId: string): Promise<number> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("finish_book", {
    p_book_id: bookId,
  });

  if (error) throw error;
  return data;
}

export async function deleteBook(bookId: string): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("books").delete().eq("id", bookId);
  if (error) throw error;
}
