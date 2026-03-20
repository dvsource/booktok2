"use client";

import { useState, useRef } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { useLongPress } from "use-long-press";

interface SwipeableWordItemProps {
  word: string;
  meaning?: string;
  isFavorite: boolean;
  occurrence: number;
  onArchive: () => void;
  onFavorite: () => void;
  onExpand: () => void;
  onLongPress: () => void;
  isExpanded: boolean;
  expandedContent?: React.ReactNode;
}

export function SwipeableWordItem({
  word,
  meaning,
  isFavorite,
  occurrence,
  onArchive,
  onFavorite,
  onExpand,
  onLongPress,
  isExpanded,
  expandedContent,
}: SwipeableWordItemProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [archiving, setArchiving] = useState(false);
  // Track whether a long-press just fired so the subsequent click doesn't expand
  const longPressJustFired = useRef(false);
  const x = useMotionValue(0);

  const rotate = useTransform(x, [-140, 0, 140], [-5, 0, 5]);
  const archiveReveal = useTransform(x, [-110, -15], [1, 0]);
  const favoriteReveal = useTransform(x, [15, 110], [0, 1]);
  const archiveBg = useTransform(x, [-120, 0], [1, 0]);
  const favoriteBg = useTransform(x, [0, 120], [0, 1]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    setIsDragging(false);
    const currentX = x.get();
    if (currentX < -55) {
      setArchiving(true);
    } else if (currentX > 55) {
      onFavorite();
    }
  };

  // Long-press on the inner content div — cancelOnMovement prevents conflicts with drag
  const longPressBind = useLongPress(
    () => {
      longPressJustFired.current = true;
      onLongPress();
    },
    {
      threshold: 480,
      captureEvent: true,
      cancelOnMovement: 8,
    }
  );

  const handleContentClick = () => {
    if (isDragging) return;
    if (longPressJustFired.current) {
      longPressJustFired.current = false;
      return;
    }
    onExpand();
  };

  return (
    <div className="relative">
      {/* Action backgrounds */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden flex pointer-events-none">
        <motion.div
          className="flex-1 bg-red-500 flex items-center pl-5"
          style={{ opacity: archiveBg }}
        >
          <motion.div style={{ opacity: archiveReveal }} className="flex items-center gap-2 text-white">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
            <span className="text-sm font-semibold">Archive</span>
          </motion.div>
        </motion.div>
        <motion.div
          className="flex-1 bg-amber-400 flex items-center justify-end pr-5"
          style={{ opacity: favoriteBg }}
        >
          <motion.div style={{ opacity: favoriteReveal }} className="flex items-center gap-2 text-white">
            <span className="text-sm font-semibold">
              {isFavorite ? "Unfavorite" : "Favorite"}
            </span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill={isFavorite ? "white" : "none"} stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </motion.div>
        </motion.div>
      </div>

      {/* Draggable card */}
      <motion.div
        drag={archiving ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.65}
        dragMomentum={false}
        animate={
          archiving
            ? { x: -600, opacity: 0, transition: { duration: 0.22, ease: "easeIn" } }
            : undefined
        }
        onAnimationComplete={() => {
          if (archiving) onArchive();
        }}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={handleDragEnd}
        style={{ x, rotate }}
        className="relative bg-card rounded-2xl border border-border shadow-sm cursor-grab active:cursor-grabbing select-none"
      >
        {/* Long-press + tap area — separate from the Framer Motion drag div */}
        <div
          {...longPressBind()}
          onClick={handleContentClick}
          className="p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="font-bold text-base text-fg leading-tight">{word}</span>
              {occurrence > 1 && (
                <span className="text-xs bg-accent-soft text-accent px-1.5 py-0.5 rounded-md font-semibold flex-shrink-0">
                  ×{occurrence}
                </span>
              )}
              {isFavorite && (
                <span className="text-amber-400 text-sm flex-shrink-0 leading-none">★</span>
              )}
            </div>
            <motion.span
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="text-fg-faint flex-shrink-0 mt-0.5"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </motion.span>
          </div>
          {meaning && (
            <p className="text-fg-muted text-sm mt-1.5 leading-relaxed line-clamp-2">
              {meaning}
            </p>
          )}
        </div>

        <motion.div
          initial={false}
          animate={{
            height: isExpanded ? "auto" : 0,
            opacity: isExpanded ? 1 : 0,
          }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          {expandedContent}
        </motion.div>
      </motion.div>
    </div>
  );
}
