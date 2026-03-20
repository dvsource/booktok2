"use client";

import { useState } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";

interface SwipeableWordItemProps {
  word: string;
  meaning?: string;
  isFavorite: boolean;
  occurrence: number;
  onArchive: () => void;
  onFavorite: () => void;
  onExpand: () => void;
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
  isExpanded,
  expandedContent,
}: SwipeableWordItemProps) {
  const [isDragging, setIsDragging] = useState(false);
  const x = useMotionValue(0);

  const archiveOpacity = useTransform(x, [-150, -50], [1, 0]);
  const favoriteOpacity = useTransform(x, [50, 150], [1, 0]);
  const backgroundColor = useTransform(
    x,
    [-150, 0, 150],
    ["#ef4444", "#ffffff", "#3b82f6"]
  );

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    setIsDragging(false);

    if (info.offset.x < -100) {
      onArchive();
    } else if (info.offset.x > 100) {
      onFavorite();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-lg mb-2">
      <div
        className="absolute inset-0 flex items-center justify-between px-6"
        style={{ zIndex: 0 }}
      >
        <motion.div
          style={{ opacity: archiveOpacity }}
          className="text-white font-medium"
        >
          Archive
        </motion.div>
        <motion.div
          style={{ opacity: favoriteOpacity }}
          className="text-white font-medium"
        >
          {isFavorite ? "Unfavorite" : "Favorite"}
        </motion.div>
      </div>

      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.7}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={handleDragEnd}
        style={{ x, backgroundColor }}
        className="relative z-10 p-4 shadow-sm border border-gray-200 cursor-grab active:cursor-grabbing"
      >
        <div onClick={() => !isDragging && onExpand()} className="select-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lg">{word}</span>
              {occurrence > 1 && (
                <span className="text-xs bg-gray-200 px-1.5 py-0.5 rounded">
                  x{occurrence}
                </span>
              )}
              {isFavorite && <span className="text-yellow-500">★</span>}
            </div>
            <motion.span
              animate={{ rotate: isExpanded ? 180 : 0 }}
              className="text-gray-400"
            >
              ▼
            </motion.span>
          </div>
          <p className="text-gray-600 text-sm mt-1 line-clamp-2">
            {meaning || "No definition available"}
          </p>
        </div>

        <motion.div
          initial={false}
          animate={{
            height: isExpanded ? "auto" : 0,
            opacity: isExpanded ? 1 : 0,
          }}
          className="overflow-hidden"
        >
          {expandedContent}
        </motion.div>
      </motion.div>
    </div>
  );
}
