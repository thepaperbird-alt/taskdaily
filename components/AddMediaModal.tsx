import React, { useState } from 'react';
import { X, Loader2, Sparkles } from 'lucide-react';
import { addMediaItem, updateMediaItem, MediaItem } from '@/actions/watchlist';
import { cn } from '@/lib/utils';

export default function AddMediaModal({
    status,
    onClose,
    editItem
}: {
    status: 'to_watch' | 'current' | 'completed',
    onClose: () => void,
    editItem?: MediaItem | null
}) {
    const [title, setTitle] = useState(editItem?.title || '');
    const [summary, setSummary] = useState(editItem?.summary || '');
    const [type, setType] = useState<'movie' | 'tv' | 'game' | 'gadget' | 'travel' | 'book'>(editItem?.type || 'movie');
    const [platform, setPlatform] = useState(editItem?.platform || '');
    const [season, setSeason] = useState(editItem?.season || '');
    const [medium, setMedium] = useState(editItem?.medium || '');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        setLoading(true);
        try {
            const finalMedium = type === 'book' ? (medium || null) : null;
            if (editItem) {
                await updateMediaItem(editItem.id, {
                    title,
                    summary,
                    type,
                    platform,
                    season,
                    medium: finalMedium
                });
            } else {
                await addMediaItem({
                    title,
                    summary,
                    type,
                    status,
                    platform,
                    season,
                    medium: finalMedium
                });
            }
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const mediaTypes = [
        { id: 'movie', label: 'Movie' },
        { id: 'tv', label: 'Show' },
        { id: 'game', label: 'Game' },
        { id: 'book', label: 'Book' },
        { id: 'gadget', label: 'Shopping' },
        { id: 'travel', label: 'Travel' },
    ] as const;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="tactile-panel w-full max-w-md rounded-[26px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                        {editItem ? 'Edit Item' : 'Add to Lists'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 tactile-pill rounded-full flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-[#35353d] transition-colors cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1">
                            Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            autoFocus
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full text-sm px-4 py-2.5 rounded-full tactile-pill focus:outline-none focus:ring-2 focus:ring-neutral-400/40 font-mono"
                            placeholder="Interstellar, Breaking Bad..."
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1">Type</label>
                        <div className="flex flex-wrap gap-1.5 bg-[var(--shell-track)] rounded-2xl p-1.5">
                            {mediaTypes.map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setType(m.id)}
                                    className={cn(
                                        "flex-1 min-w-[70px] px-2.5 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer",
                                        type === m.id
                                            ? "bg-white dark:bg-[#35353d] text-neutral-900 dark:text-white shadow-sm"
                                            : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                                    )}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1">
                            {type === 'game' ? 'Platform' : type === 'gadget' ? 'Store' : type === 'travel' ? 'Destination' : type === 'book' ? 'Platform' : 'Platform / Network'}
                        </label>
                        <input
                            type="text"
                            value={platform}
                            onChange={(e) => setPlatform(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-full tactile-pill focus:outline-none focus:ring-2 focus:ring-neutral-400/40 text-sm"
                            placeholder={type === 'game' ? "PS5, PC, Switch..." : (type === 'gadget' ? "Amazon, Apple..." : (type === 'travel' ? "Bali, Tokyo, Iceland..." : type === 'book' ? "Kindle, Audible..." : "Netflix, HBO..."))}
                        />
                    </div>

                    {type === 'tv' && (
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1">Season / Episode</label>
                            <input
                                type="text"
                                value={season}
                                onChange={(e) => setSeason(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-full tactile-pill focus:outline-none text-sm font-mono"
                                placeholder="S01E03"
                            />
                        </div>
                    )}

                    {type === 'book' && (
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1">Medium</label>
                            <div className="flex bg-[var(--shell-track)] rounded-full p-1 w-full">
                                {(['physical', 'digital', 'audio'] as const).map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => setMedium(m)}
                                        className={cn(
                                            "flex-1 py-1.5 text-xs font-semibold rounded-full transition-colors capitalize cursor-pointer",
                                            medium === m
                                                ? "bg-white dark:bg-[#35353d] text-neutral-900 dark:text-white shadow-sm"
                                                : "text-neutral-500 dark:text-neutral-400"
                                        )}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center px-1">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Summary (Optional)</label>
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                                <Sparkles size={10} /> AI Auto-Fill if blank
                            </span>
                        </div>
                        <textarea
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            className="w-full p-3.5 rounded-[18px] tactile-pill focus:outline-none text-xs transition-all resize-none h-24 font-mono"
                            placeholder="Add your own thoughts or leave blank..."
                        />
                    </div>

                    <div className="pt-1">
                        <button
                            type="submit"
                            disabled={loading || !title.trim()}
                            className="w-full bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-[var(--note-yellow)] dark:text-black py-3 rounded-full font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                        >
                            {loading ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : (editItem ? "Save Changes" : "Add to Lists")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
