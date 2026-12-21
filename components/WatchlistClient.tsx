'use client';

import React, { useState, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { MediaItem, updateMediaOrder, updateMediaItem, deleteMediaItem } from '@/actions/watchlist';
import { cn } from '@/lib/utils';
import { Plus, Tv, Film, Gamepad2, ShoppingBag, Plane, Book } from 'lucide-react';
import { useDroppable } from '@dnd-kit/core';
import { SortableMediaCard } from './SortableMediaCard';
import AddMediaModal from './AddMediaModal';

const COLUMNS = [
  {
    id: 'to_watch',
    title: 'Waiting',
    dotClass: 'bg-rose-400',
    trayClass: 'bg-[#f4f4f7] dark:bg-[#25252a]',
    headerBg: 'bg-rose-500/[0.06] dark:bg-rose-500/[0.08]',
  },
  {
    id: 'current',
    title: 'Current',
    dotClass: 'bg-[#d8e318]',
    trayClass: 'bg-[#fafbe8] dark:bg-[#272722]',
    headerBg: 'bg-[var(--note-yellow)]/45 dark:bg-[var(--note-yellow)]/15',
  },
  {
    id: 'completed',
    title: 'Done',
    dotClass: 'bg-emerald-500',
    trayClass: 'bg-[#f4f4f7] dark:bg-[#25252a]',
    headerBg: 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08]',
  }
];

function DroppableColumn({ id, children, className }: { id: string, children: React.ReactNode, className: string }) {
  const { setNodeRef } = useDroppable({ id });
  return <div ref={setNodeRef} id={id} className={className}>{children}</div>;
}

export default function WatchlistClient({ initialMedia }: { initialMedia: MediaItem[] }) {
  const [items, setItems] = useState<MediaItem[]>(initialMedia);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'to_watch' | 'current' | 'completed'>('current');
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'tv' | 'game' | 'gadget' | 'travel' | 'book'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addStatus, setAddStatus] = useState<'to_watch' | 'current' | 'completed'>('to_watch');
  const [editItem, setEditItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    setItems(initialMedia);
  }, [initialMedia]);

  useEffect(() => {
    const savedTab = localStorage.getItem('watchlist_active_tab');
    if (savedTab && ['to_watch', 'current', 'completed'].includes(savedTab)) {
      setActiveTab(savedTab as any);
    }
    const savedType = localStorage.getItem('watchlist_type_filter');
    if (savedType && ['all', 'movie', 'tv', 'game', 'gadget', 'travel', 'book'].includes(savedType)) {
      setTypeFilter(savedType as any);
    }
  }, []);

  const handleTabChange = (tab: 'to_watch' | 'current' | 'completed') => {
    setActiveTab(tab);
    localStorage.setItem('watchlist_active_tab', tab);
  };

  const handleTypeChange = (type: 'all' | 'movie' | 'tv' | 'game' | 'gadget' | 'travel' | 'book') => {
    setTypeFilter(type);
    localStorage.setItem('watchlist_type_filter', type);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const getItemsByColumn = (columnId: string) => {
    return items
      .filter((i) => i.status === columnId)
      .filter((i) => typeFilter === 'all' || i.type === typeFilter)
      .sort((a, b) => a.order_index - b.order_index);
  };

  const activeItem = activeId ? items.find((i) => i.id === activeId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeItem = items.find(i => i.id === activeId);
    const overItem = items.find(i => i.id === overId);

    if (!activeItem) return;

    const activeContainer = activeItem.status;
    const overContainer = overItem ? overItem.status : COLUMNS.find(c => c.id === overId)?.id;

    if (!overContainer || activeContainer === overContainer) {
      return;
    }

    setItems((prev) => {
      const updatedItem = { ...activeItem, status: overContainer as any };
      return [
        ...prev.filter(i => i.id !== activeId),
        updatedItem
      ];
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeItem = items.find(i => i.id === activeId);
    if (!activeItem) return;

    const overContainer = items.find(i => i.id === overId)?.status || COLUMNS.find(c => c.id === overId)?.id;
    if (!overContainer) return;

    let newItems = [...items];
    const containerItems = newItems.filter(i => i.status === overContainer).sort((a, b) => a.order_index - b.order_index);

    const oldIndex = containerItems.findIndex(i => i.id === activeId);
    let newIndex = containerItems.findIndex(i => i.id === overId);

    if (newIndex === -1) {
      newIndex = containerItems.length - 1;
    }

    const reorderedContainerItems = arrayMove(containerItems, oldIndex, newIndex);

    const itemsWithoutContainer = newItems.filter(i => i.status !== overContainer);
    newItems = [...itemsWithoutContainer, ...reorderedContainerItems.map((item, index) => ({
      ...item,
      status: overContainer as any,
      order_index: index * 1024
    }))];

    setItems(newItems);

    const hasChanges = reorderedContainerItems.some((item, index) => {
      const original = initialMedia.find(i => i.id === item.id);
      const newOrder = index * 1024;
      return !original || original.status !== overContainer || original.order_index !== newOrder;
    });

    if (hasChanges) {
      const updates = reorderedContainerItems.map((item, index) => ({
        id: item.id,
        status: overContainer as any,
        order_index: index * 1024
      }));
      await updateMediaOrder(updates);
    }
  };

  const openAddModal = (status: 'to_watch' | 'current' | 'completed') => {
    setAddStatus(status);
    setEditItem(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (item: MediaItem) => {
    setEditItem(item);
    setAddStatus(item.status);
    setIsAddModalOpen(true);
  };

  const handleMoveRight = async (item: MediaItem) => {
    const statuses = ['to_watch', 'current', 'completed'] as const;
    const currentIndex = statuses.indexOf(item.status as any);
    if (currentIndex >= statuses.length - 1) return;

    const nextStatus = statuses[currentIndex + 1];
    await updateItemStatus(item, nextStatus);
  };

  const handleMoveLeft = async (item: MediaItem) => {
    const statuses = ['to_watch', 'current', 'completed'] as const;
    const currentIndex = statuses.indexOf(item.status as any);
    if (currentIndex <= 0) return;

    const prevStatus = statuses[currentIndex - 1];
    await updateItemStatus(item, prevStatus);
  };

  const updateItemStatus = async (item: MediaItem, newStatus: string) => {
    const overItems = items.filter(i => i.status === newStatus).sort((a, b) => a.order_index - b.order_index);
    const newOrderIndex = overItems.length > 0 ? overItems[0].order_index - 1024 : 1024;

    const updatedItem = { ...item, status: newStatus as any, order_index: newOrderIndex };

    setItems((prev) => [
      ...prev.filter(i => i.id !== item.id),
      updatedItem
    ]);

    await updateMediaItem(item.id, {
      status: newStatus as any,
      order_index: newOrderIndex
    });
  };

  const handleDelete = async (id: string) => {
    setItems((prev) => prev.filter(i => i.id !== id));
    await deleteMediaItem(id);
  };

  const filters = [
    { id: 'all', label: 'All', icon: null },
    { id: 'movie', label: 'Movies', icon: Film },
    { id: 'tv', label: 'Shows', icon: Tv },
    { id: 'game', label: 'Games', icon: Gamepad2 },
    { id: 'book', label: 'Books', icon: Book },
    { id: 'gadget', label: 'Shopping', icon: ShoppingBag },
    { id: 'travel', label: 'Travel', icon: Plane },
  ] as const;

  return (
    <div className="h-full flex flex-col overflow-hidden pb-16 md:pb-0">
      {/* Filters & Mobile Segmented Switch */}
      <div className="flex items-center justify-between gap-2 mb-3 md:mb-4 shrink-0 flex-wrap">
        {/* Mobile Tab Nav */}
        <div className="flex md:hidden bg-[var(--shell-track)] p-[3px] rounded-full w-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]">
          {COLUMNS.map(col => (
            <button
              key={col.id}
              type="button"
              onClick={() => handleTabChange(col.id as any)}
              className={cn(
                "flex-1 py-1.5 text-xs rounded-full transition-all touch-manipulation cursor-pointer",
                activeTab === col.id
                  ? "bg-white dark:bg-[#35353d] text-[#141416] dark:text-white font-semibold shadow-sm"
                  : "text-neutral-500 dark:text-neutral-400 font-medium"
              )}
            >
              {col.title}
            </button>
          ))}
        </div>

        {/* Type Filter Pills */}
        <div
          role="group"
          aria-label="Filter by category"
          className="flex items-center gap-1 sm:gap-1.5 w-full md:w-auto md:flex-wrap"
        >
          {filters.map((f) => {
            const Icon = f.icon;
            const active = typeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleTypeChange(f.id)}
                aria-label={f.label}
                aria-pressed={active}
                title={f.label}
                className={cn(
                  "flex-1 min-w-0 md:flex-initial h-9 md:h-auto md:px-3 md:py-1 text-[11px] rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95",
                  active
                    ? "bg-neutral-900 text-white dark:bg-[var(--note-yellow)] dark:text-black font-semibold shadow-sm"
                    : "tactile-pill text-neutral-700 dark:text-neutral-300 font-medium hover:bg-white dark:hover:bg-[#35353d]"
                )}
              >
                {Icon && <Icon size={15} className="md:w-[13px] md:h-[13px] shrink-0" strokeWidth={2} />}
                <span className={Icon ? "hidden md:inline" : ""}>{f.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => openAddModal('to_watch')}
          className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-neutral-900 text-white dark:bg-[var(--note-yellow)] dark:text-black text-[11px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
        >
          <Plus size={14} strokeWidth={2.4} />
          <span>Add Item</span>
        </button>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-hidden min-h-0">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 md:gap-4 h-full w-full">
            {COLUMNS.map((col) => {
              const colItems = getItemsByColumn(col.id);
              const isMobileHidden = activeTab !== col.id;

              return (
                <DroppableColumn
                  key={col.id}
                  id={col.id}
                  className={cn(
                    "flex-1 flex flex-col h-full rounded-[22px] border border-black/[0.06] dark:border-white/[0.08] shadow-[inset_0_1px_0_var(--shell-highlight),0_2px_10px_rgba(0,0,0,0.04)] overflow-hidden",
                    col.trayClass,
                    isMobileHidden ? "hidden md:flex" : "flex"
                  )}
                >
                  <div className={cn("px-4 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between shrink-0", col.headerBg)}>
                    <div className="flex items-center gap-2">
                      <span className={cn("w-2 h-2 rounded-full shrink-0", col.dotClass)} />
                      <h2 className="text-[12px] font-semibold text-neutral-900 dark:text-neutral-100">
                        {col.title}
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300">
                        {colItems.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddModal(col.id as any)}
                      className="w-7 h-7 rounded-full tactile-pill flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-[#35353d] transition-colors cursor-pointer"
                      aria-label={`Add item to ${col.title}`}
                    >
                      <Plus size={14} strokeWidth={2.5} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                    <SortableContext id={col.id} items={colItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
                      {colItems.map((item) => (
                        <SortableMediaCard
                          key={item.id}
                          item={item}
                          onEdit={() => openEditModal(item)}
                          onMoveLeft={item.status !== 'to_watch' ? () => handleMoveLeft(item) : undefined}
                          onMoveRight={item.status !== 'completed' ? () => handleMoveRight(item) : undefined}
                          onDelete={() => handleDelete(item.id)}
                        />
                      ))}
                      {colItems.length === 0 && (
                        <div className="h-24 rounded-[18px] border border-dashed border-black/10 dark:border-white/10 flex items-center justify-center text-xs font-mono text-neutral-400 dark:text-neutral-500 italic">
                          Drop items here
                        </div>
                      )}
                    </SortableContext>
                  </div>
                </DroppableColumn>
              );
            })}
          </div>

          <DragOverlay>
            {activeItem ? <SortableMediaCard item={activeItem} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>

      {isAddModalOpen && (
        <AddMediaModal
          status={addStatus}
          onClose={() => { setIsAddModalOpen(false); setEditItem(null); }}
          editItem={editItem}
        />
      )}
    </div>
  );
}
