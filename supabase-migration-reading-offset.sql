-- Add reading_offset to books table
-- This stores the word position from which to start showing words (inclusive).
-- 0 = no offset (show all words).

ALTER TABLE books
  ADD COLUMN IF NOT EXISTS reading_offset INTEGER NOT NULL DEFAULT 0;
