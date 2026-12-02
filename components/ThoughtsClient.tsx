'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ThoughtItem, addThought, updateThought, deleteThought } from '@/actions/thoughts';
import { Plus, Trash2, Edit2, X, Check, MessageCircle } from 'lucide-react';
import Masonry from 'react-masonry-css';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

function adjustHeight(el: HTMLTextAreaElement) {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
}

const thoughtPalettes = [
    {
        card: 'bg-[#f4fe4c] border-[#e4ee38] text-[#181816] dark:bg-[#2a2b1c] dark:border-[#494c22] dark:text-[#f2f78e]',
        dot: 'bg-neutral-900 dark:bg-[#f4fe4c]',
        meta: 'text-black/55 dark:text-neutral-400',
    },
    {
        card: 'bg-[#dceeff] border-[#c4dffb] text-[#10253f] dark:bg-[#1b2736] dark:border-[#293d56] dark:text-[#cbe3ff]',
        dot: 'bg-sky-600 dark:bg-sky-400',
        meta: 'text-sky-950/55 dark:text-sky-200/60',
    },
    {
        card: 'bg-[#edd8ff] border-[#dbbafa] text-[#2b1045] dark:bg-[#2a1f36] dark:border-[#433057] dark:text-[#e6c9ff]',
        dot: 'bg-purple-600 dark:bg-purple-400',
        meta: 'text-purple-950/55 dark:text-purple-200/60',
    },
    {
        card: 'bg-[#d8f8e6] border-[#bcecd2] text-[#0c311f] dark:bg-[#1a2f24] dark:border-[#284a38] dark:text-[#bcf5d5]',
        dot: 'bg-emerald-600 dark:bg-emerald-400',
        meta: 'text-emerald-950/55 dark:text-emerald-200/60',
    },
    {
        card: 'bg-[#ffe4d4] border-[#f6ceb6] text-[#3d1706] dark:bg-[#33221a] dark:border-[#503428] dark:text-[#ffd2b8]',
        dot: 'bg-orange-600 dark:bg-orange-400',
        meta: 'text-orange-950/55 dark:text-orange-200/60',
    },
    {
        card: 'bg-[#ffe0eb] border-[#f6c5d8] text-[#400d21] dark:bg-[#331b26] dark:border-[#502a3c] dark:text-[#ffc9dc]',
        dot: 'bg-rose-600 dark:bg-rose-400',
        meta: 'text-rose-950/55 dark:text-rose-200/60',
    },
];

function getThoughtPalette(id: string) {
    if (id.startsWith('temp-')) {
        return thoughtPalettes[0];
    }
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
        hash = hash & hash;
    }
    return thoughtPalettes[Math.abs(hash) % thoughtPalettes.length];
}

export default function ThoughtsClient({ initialThoughts }: { initialThoughts: ThoughtItem[] }) {
    const [thoughts, setThoughts] = useState<ThoughtItem[]>(initialThoughts);
    const [isAdding, setIsAdding] = useState(false);
    const [newThoughtStr, setNewThoughtStr] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editStr, setEditStr] = useState('');
    const newTextareaRef = useRef<HTMLTextAreaElement>(null);
    const editTextareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        setThoughts(initialThoughts);
    }, [initialThoughts]);

    useEffect(() => {
        if (isAdding && newTextareaRef.current) {
            newTextareaRef.current.focus();
            adjustHeight(newTextareaRef.current);
        }
    }, [isAdding]);

    useEffect(() => {
        if (editingId && editTextareaRef.current) {
            editTextareaRef.current.focus();
            adjustHeight(editTextareaRef.current);
        }
    }, [editingId]);

    const handleAdd = async () => {
        if (!newThoughtStr.trim()) {
            setIsAdding(false);
            return;
        }

        const tempId = `temp-${Date.now()}`;
        const newThought: ThoughtItem = {
            id: tempId,
            user_id: 'temp',
            content: newThoughtStr.trim(),
            order_index: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        setThoughts(prev => [newThought, ...prev]);
        setIsAdding(false);
        setNewThoughtStr('');

        try {
            await addThought(newThought.content);
        } catch (error) {
            console.error(error);
        }
    };

    const handleUpdate = async (id: string) => {
        if (!editStr.trim()) return;

        setThoughts(prev => prev.map(t => t.id === id ? { ...t, content: editStr.trim() } : t));
        setEditingId(null);

        try {
            await updateThought(id, { content: editStr.trim() });
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async (id: string) => {
        setThoughts(prev => prev.filter(t => t.id !== id));
        try {
            await deleteThought(id);
        } catch (error) {
            console.error(error);
        }
    };

    const breakpointColumnsObj = {
        default: 4,
        1536: 4,
        1280: 3,
        1024: 3,
        768: 2,
        640: 1
    };

    return (
        <div className="h-full flex flex-col overflow-hidden pb-16 md:pb-0">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-3 md:mb-4 shrink-0 px-0.5">
                <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full tactile-pill flex items-center justify-center text-neutral-700 dark:text-neutral-300">
                        <MessageCircle size={14} />
                    </span>
                    <h1 className="text-[12.5px] font-semibold text-neutral-900 dark:text-neutral-100">
                        Thoughts
                    </h1>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300">
                        {thoughts.length}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={() => setIsAdding(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-neutral-900 text-white dark:bg-[var(--note-yellow)] dark:text-black text-[11px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                    <Plus size={14} strokeWidth={2.4} />
                    <span>Add Thought</span>
                </button>
            </div>

            {/* Canvas Tray */}
            <div className="flex-1 min-h-0 rounded-[22px] tactile-panel p-4 overflow-y-auto">
                <Masonry
                    breakpointCols={breakpointColumnsObj}
                    className="flex w-auto -ml-3.5"
                    columnClassName="pl-3.5 bg-clip-padding"
                >
                    {isAdding && (
                        <div className="rounded-[20px] bg-[var(--note-yellow)] border border-[var(--note-yellow-border)] p-4 mb-3.5 font-typewriter shadow-sm text-[var(--note-yellow-ink)]">
                            <textarea
                                ref={newTextareaRef}
                                value={newThoughtStr}
                                onChange={(e) => {
                                    setNewThoughtStr(e.target.value);
                                    adjustHeight(e.target);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleAdd();
                                    }
                                    if (e.key === 'Escape') {
                                        setIsAdding(false);
                                        setNewThoughtStr('');
                                    }
                                }}
                                placeholder="What's on your mind?"
                                className="w-full bg-transparent border-none focus:ring-0 resize-none text-[#181816] placeholder:text-black/40 !outline-none font-normal text-[11px] leading-relaxed p-0"
                                rows={3}
                            />
                            <div className="flex justify-end gap-1.5 mt-3">
                                <button
                                    type="button"
                                    className="w-7 h-7 rounded-full bg-black/10 hover:bg-black/15 text-black flex items-center justify-center transition-colors cursor-pointer"
                                    onClick={() => setIsAdding(false)}
                                >
                                    <X size={13} />
                                </button>
                                <button
                                    type="button"
                                    className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
                                    onClick={handleAdd}
                                >
                                    <Check size={13} />
                                </button>
                            </div>
                        </div>
                    )}

                    {thoughts.map(thought => {
                        const palette = getThoughtPalette(thought.id);
                        return (
                            <div
                                key={thought.id}
                                className={cn(
                                    "relative rounded-[20px] border p-3.5 flex flex-col gap-2 group transition-all font-sans shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md mb-3.5",
                                    palette.card
                                )}
                            >
                                {editingId === thought.id ? (
                                    <>
                                        <textarea
                                            ref={editTextareaRef}
                                            value={editStr}
                                            onChange={(e) => {
                                                setEditStr(e.target.value);
                                                adjustHeight(e.target);
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleUpdate(thought.id);
                                                }
                                                if (e.key === 'Escape') {
                                                    setEditingId(null);
                                                }
                                            }}
                                            className="w-full bg-transparent border-none focus:ring-0 resize-none text-inherit !outline-none font-normal text-[11px] leading-relaxed p-0 font-typewriter"
                                            rows={2}
                                        />
                                        <div className="flex justify-end gap-1.5 mt-2">
                                            <button
                                                type="button"
                                                className="w-7 h-7 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center cursor-pointer"
                                                onClick={() => setEditingId(null)}
                                            >
                                                <X size={13} />
                                            </button>
                                            <button
                                                type="button"
                                                className="w-7 h-7 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center cursor-pointer"
                                                onClick={() => handleUpdate(thought.id)}
                                            >
                                                <Check size={13} />
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div
                                            className="whitespace-pre-wrap cursor-pointer font-normal text-[11px] leading-relaxed pr-10 font-typewriter"
                                            onClick={() => {
                                                setEditingId(thought.id);
                                                setEditStr(thought.content);
                                            }}
                                        >
                                            {thought.content}
                                        </div>

                                        <div className="flex items-center justify-between mt-1 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                                            <div className="flex items-center gap-1.5">
                                                <span className={cn("w-1.5 h-1.5 rounded-full", palette.dot)} />
                                                <span className={cn("text-[10px] font-medium", palette.meta)}>
                                                    {format(new Date(thought.created_at), 'MMM d, h:mm a')}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="absolute top-2.5 right-2.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex gap-1 bg-white/70 dark:bg-black/30 backdrop-blur-sm p-1 rounded-full">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(thought.id);
                                                    setEditStr(thought.content);
                                                }}
                                                className="p-1 text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white rounded-full transition-colors cursor-pointer"
                                                aria-label="Edit thought"
                                            >
                                                <Edit2 size={11} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(thought.id)}
                                                className="p-1 text-neutral-600 dark:text-neutral-300 hover:text-red-600 rounded-full transition-colors cursor-pointer"
                                                aria-label="Delete thought"
                                            >
                                                <Trash2 size={11} />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </Masonry>

                {thoughts.length === 0 && !isAdding && (
                    <div className="text-center text-neutral-400 py-16 text-xs font-mono">
                        No thoughts captured yet. Click &quot;Add Thought&quot; above.
                    </div>
                )}
            </div>
        </div>
    );
}
