import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MediaItem } from '@/actions/watchlist';
import { cn } from '@/lib/utils';
import { Film, Tv, GripVertical, Edit2, ArrowRight, ArrowLeft, Gamepad2, ShoppingBag, Trash2, Plane, Book } from 'lucide-react';

export function SortableMediaCard({ item, isOverlay = false, onEdit, onDelete, onMoveRight, onMoveLeft }: { item: MediaItem, isOverlay?: boolean, onEdit?: () => void, onDelete?: () => void, onMoveRight?: () => void, onMoveLeft?: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, data: { status: item.status } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const Icon = item.type === 'movie' ? Film : item.type === 'game' ? Gamepad2 : item.type === 'gadget' ? ShoppingBag : item.type === 'travel' ? Plane : item.type === 'book' ? Book : Tv;

  const typeAccents: Record<string, { border: string; badge: string }> = {
    'movie': { border: 'border-l-pink-400', badge: 'bg-pink-100 text-pink-900 dark:bg-pink-950/60 dark:text-pink-200' },
    'tv': { border: 'border-l-amber-400', badge: 'bg-[#f4fe4c] text-black dark:bg-amber-950/60 dark:text-amber-200' },
    'game': { border: 'border-l-purple-400', badge: 'bg-purple-100 text-purple-900 dark:bg-purple-950/60 dark:text-purple-200' },
    'gadget': { border: 'border-l-teal-400', badge: 'bg-teal-100 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200' },
    'travel': { border: 'border-l-sky-400', badge: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200' },
    'book': { border: 'border-l-orange-400', badge: 'bg-orange-100 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200' }
  };

  const accent = typeAccents[item.type] || typeAccents['tv'];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative rounded-[18px] tactile-pill p-2.5 flex gap-2 group transition-all font-sans",
        isDragging && !isOverlay ? "opacity-35" : "opacity-100",
        isOverlay ? "shadow-2xl scale-[1.03] z-50 cursor-grabbing bg-white dark:bg-[#32323a]" : "hover:bg-white dark:hover:bg-[#32323a]"
      )}
    >
      {/* Drag Handle */}
      <div
        className="flex items-center justify-center cursor-grab active:cursor-grabbing text-neutral-300 dark:text-neutral-600 hover:text-neutral-500 dark:hover:text-neutral-400 transition-colors shrink-0"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </div>

      {/* Content Block */}
      <div className={cn("flex-1 min-w-0 flex flex-col justify-center border-l-[3px] pl-2.5 gap-1 relative", accent.border)}>
        <div className="flex items-start justify-between gap-2 pr-12">
          <h3 className="font-semibold text-[11.5px] text-neutral-900 dark:text-neutral-100 leading-snug tracking-tight break-words">
            {item.title}
          </h3>
        </div>

        {item.summary && (
          <p className="text-[10.5px] text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
            {item.summary}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5 mt-1 items-center">
          <span className={cn("inline-flex items-center gap-1 text-[9px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full", accent.badge)}>
            <Icon size={9} />
            {item.type}
          </span>
          {item.platform && (
            <span className="text-[9px] uppercase font-semibold tracking-wider bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-300 px-2 py-0.5 rounded-full">
              {item.platform}
            </span>
          )}
          {item.type === 'tv' && item.season && (
            <span className="text-[9px] uppercase font-semibold tracking-wider bg-black/[0.05] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300 px-2 py-0.5 rounded-full">
              {item.season}
            </span>
          )}
          {item.medium && (
            <span className="text-[9px] uppercase font-semibold tracking-wider bg-black/[0.05] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300 px-2 py-0.5 rounded-full">
              {item.medium}
            </span>
          )}

          <div className="ml-auto md:hidden flex items-center gap-1">
            {onMoveLeft && (
              <button
                type="button"
                className="text-[9px] uppercase font-bold tracking-wider bg-neutral-900 dark:bg-neutral-700 text-white px-2 py-1 rounded-full flex items-center gap-1 active:scale-95 transition-transform"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onMoveLeft();
                }}
              >
                <ArrowLeft size={10} />
              </button>
            )}
            {onMoveRight && (
              <button
                type="button"
                className="text-[9px] uppercase font-bold tracking-wider bg-neutral-900 dark:bg-neutral-700 text-white px-2.5 py-1 rounded-full flex items-center gap-1 active:scale-95 transition-transform"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onMoveRight();
                }}
              >
                Move <ArrowRight size={10} />
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="absolute top-0 right-0 flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            className="p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onEdit?.();
            }}
            aria-label="Edit item"
          >
            <Edit2 size={11} />
          </button>
          <button
            type="button"
            className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-500/10 rounded-full transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (window.confirm('Delete this item?')) {
                onDelete?.();
              }
            }}
            aria-label="Delete item"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}
