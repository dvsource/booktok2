export interface Book {
  id: string;
  title: string;
  author?: string;
  total_words: number;
  processed_at: string;
  created_at: string;
  reading_offset: number;
}

export interface Word {
  id: string;
  book_id: string;
  word: string;
  word_lower: string;
  general_meaning?: string;
  context_sentences: string[];
  contextual_meaning?: string;
  word_forms?: Record<string, string>;
  occurrence: number;
  is_archived: boolean;
  is_favorite: boolean;
  meaning_not_found: boolean;
  position: number;
  created_at: string;
}
