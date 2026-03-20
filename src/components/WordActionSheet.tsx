"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

interface WordActionSheetProps {
  word: string;
  isFavorite: boolean;
  isOpen: boolean;
  onSetOffset: () => void;
  onToggleFavorite: () => void;
  onArchive: () => void;
  onClose: () => void;
}

export function WordActionSheet({
  word,
  isFavorite,
  isOpen,
  onSetOffset,
  onToggleFavorite,
  onArchive,
  onClose,
}: WordActionSheetProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(3px)" }}
            onClick={onClose}
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl"
            style={{ maxWidth: 512, margin: "0 auto", boxShadow: "0 -8px 40px rgba(0,0,0,0.18)" }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            {/* Word label */}
            <div className="px-5 pt-1 pb-4 border-b border-border">
              <p className="text-xs font-semibold text-fg-faint uppercase tracking-wider">Word</p>
              <p className="text-xl font-bold text-fg mt-0.5 leading-tight">{word}</p>
            </div>

            {/* Actions */}
            <div className="p-3 space-y-1">
              {/* Set offset */}
              <button
                onClick={() => { onSetOffset(); onClose(); }}
                className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl active:bg-accent-soft transition-colors text-left"
              >
                <div className="w-10 h-10 bg-accent-soft rounded-xl flex items-center justify-center flex-shrink-0">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
                    <line x1="12" y1="12" x2="22" y2="12" strokeDasharray="2 2" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-fg font-semibold text-sm">Start reading from here</p>
                  <p className="text-fg-faint text-xs mt-0.5">Skip all words before this one</p>
                </div>
              </button>

              {/* Toggle favorite */}
              <button
                onClick={() => { onToggleFavorite(); onClose(); }}
                className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl active:bg-amber-50 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#FEF3C7" }}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill={isFavorite ? "#F59E0B" : "none"} stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-fg font-semibold text-sm">
                    {isFavorite ? "Remove from favorites" : "Add to favorites"}
                  </p>
                  <p className="text-fg-faint text-xs mt-0.5">
                    {isFavorite ? "Unstar this word" : "Star this word to keep it after finishing the book"}
                  </p>
                </div>
              </button>

              {/* Archive */}
              <button
                onClick={() => { onArchive(); onClose(); }}
                className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl active:bg-red-50 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#FEF2F2" }}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-fg font-semibold text-sm">Archive word</p>
                  <p className="text-fg-faint text-xs mt-0.5">Remove from your learning list</p>
                </div>
              </button>
            </div>

            {/* Bottom safe area */}
            <div className="h-6" />
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
