'use client';

import { useState, useRef, useEffect } from 'react';
import { X, Hash, Search, Plus, ArrowLeft } from 'lucide-react';
import { deleteTag, getParagraphsByTag, searchAllParagraphs } from '@/actions/tag-manager';
import { createTag } from '@/actions/tags';
import { format } from 'date-fns';
import { cn, getTagPillClass } from '@/lib/utils';

export default function HashtagManager({
    tags,
    initialSelectedTag = null
}: {
    tags: any[];
    initialSelectedTag?: string | null;
}) {
    const [selectedTag, setSelectedTag] = useState<string | null>(initialSelectedTag);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

    const [isCreating, setIsCreating] = useState(false);
    const [newTopicName, setNewTopicName] = useState('');
    const [isCreatingLoading, setIsCreatingLoading] = useState(false);

    const searchTimeout = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (initialSelectedTag) {
            setSelectedTag(initialSelectedTag);
            setSearchQuery('');
            setLoading(true);
            getParagraphsByTag(initialSelectedTag)
                .then(setSearchResults)
                .catch(console.error)
                .finally(() => setLoading(false));
        }
    }, [initialSelectedTag]);

    const handleTagClick = async (tagName: string) => {
        if (selectedTag === tagName) {
            setSelectedTag(null);
            setSearchResults([]);
            return;
        }

        setSelectedTag(tagName);
        setSearchQuery('');
        setLoading(true);
        try {
            const results = await getParagraphsByTag(tagName);
            setSearchResults(results);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchQuery(query);
        setSelectedTag(null);

        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (!query.trim()) {
            setSearchResults([]);
            return;
        }

        setLoading(true);
        searchTimeout.current = setTimeout(async () => {
            try {
                const results = await searchAllParagraphs(query);
                setSearchResults(results);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }, 500);
    };

    const handleDelete = async (tagId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (confirmDelete === tagId) {
            await deleteTag(tagId);
            setConfirmDelete(null);
            if (selectedTag) setSelectedTag(null);
        } else {
            setConfirmDelete(tagId);
            setTimeout(() => setConfirmDelete(null), 3000);
        }
    };

    const handleCreateTopic = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTopicName.trim()) return;

        const cleanedName = newTopicName.trim().replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
        if (!cleanedName) return;

        setIsCreatingLoading(true);
        try {
            await createTag(cleanedName);
            setNewTopicName('');
            setIsCreating(false);
        } catch (e) {
            console.error(e);
        } finally {
            setIsCreatingLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Toolbar */}
            <div className="flex items-center justify-between sm:flex-row flex-col gap-2.5 mb-3.5 px-0.5 shrink-0">
                <div className="flex justify-between items-center w-full sm:w-auto">
                    <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full tactile-pill flex items-center justify-center text-neutral-700 dark:text-neutral-300">
                            <Hash size={13} />
                        </span>
                        <h2 className="text-[12px] font-semibold text-[#18181b] dark:text-neutral-100">
                            Topics
                        </h2>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-500 dark:text-neutral-400">
                            {tags.length}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-56">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                        <input
                            type="text"
                            placeholder="Search across all logs..."
                            value={searchQuery}
                            onChange={handleSearch}
                            className="w-full text-xs pl-8 pr-3 py-1.5 tactile-pill rounded-full focus:outline-none focus:ring-2 focus:ring-neutral-400/40"
                        />
                    </div>
                    {!isCreating ? (
                        <button
                            type="button"
                            onClick={() => setIsCreating(true)}
                            className="tactile-pill hover:bg-white dark:hover:bg-[#35353d] text-neutral-800 dark:text-neutral-200 px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 cursor-pointer text-xs font-medium shrink-0"
                            title="Create Topic"
                        >
                            <Plus size={13} />
                            <span>Create</span>
                        </button>
                    ) : (
                        <form onSubmit={handleCreateTopic} className="flex items-center gap-1.5">
                            <input
                                type="text"
                                autoFocus
                                placeholder="Topic name..."
                                value={newTopicName}
                                onChange={(e) => setNewTopicName(e.target.value)}
                                className="w-28 text-xs px-3 py-1.5 tactile-pill rounded-full focus:outline-none focus:ring-2 focus:ring-neutral-400/40"
                            />
                            <button
                                type="submit"
                                disabled={isCreatingLoading || !newTopicName.trim()}
                                className="bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-semibold px-3 py-1.5 rounded-full disabled:opacity-40 cursor-pointer"
                            >
                                {isCreatingLoading ? '...' : 'Add'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsCreating(false)}
                                className="w-7 h-7 rounded-full tactile-pill flex items-center justify-center text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                                aria-label="Cancel"
                            >
                                <X size={13} />
                            </button>
                        </form>
                    )}
                </div>
            </div>

            {/* Main Content Tray */}
            <div className="flex-1 overflow-hidden flex flex-col rounded-[20px] bg-white/60 dark:bg-[#1b1b20]/70 border border-black/[0.05] dark:border-white/[0.06]">
                {!selectedTag && !searchQuery ? (
                    <div className="flex-1 overflow-y-auto p-5">
                        {tags.length === 0 ? (
                            <p className="text-xs font-mono text-neutral-400 italic w-full text-center py-8">
                                No topics yet. Create one or type #topic in your daily log.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-2.5">
                                {tags.map((tag: any) => (
                                    <div
                                        key={tag.id}
                                        onClick={() => handleTagClick(tag.name)}
                                        className={cn(
                                            "group flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all cursor-pointer hover:scale-[1.03]",
                                            getTagPillClass(tag.name)
                                        )}
                                    >
                                        <span>#{tag.name}</span>
                                        <button
                                            type="button"
                                            onClick={(e) => handleDelete(tag.id, e)}
                                            className={cn(
                                                "ml-0.5 p-0.5 rounded-full hover:bg-black/10 transition-colors cursor-pointer",
                                                confirmDelete === tag.id
                                                    ? "text-red-700 bg-red-200/80 opacity-100"
                                                    : "opacity-0 group-hover:opacity-100"
                                            )}
                                            title={confirmDelete === tag.id ? "Click again to delete" : "Delete topic"}
                                        >
                                            <X size={10} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="px-4 py-2.5 border-b border-black/[0.05] dark:border-white/[0.06] flex justify-between items-center shrink-0 bg-white/50 dark:bg-white/[0.02]">
                            <div className="flex items-center gap-2.5">
                                {selectedTag ? (
                                    <span className={cn("text-xs font-semibold px-3 py-0.5 rounded-full border", getTagPillClass(selectedTag))}>
                                        #{selectedTag}
                                    </span>
                                ) : (
                                    <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200 bg-black/[0.06] dark:bg-white/10 px-3 py-0.5 rounded-full">
                                        Search: &quot;{searchQuery}&quot;
                                    </span>
                                )}
                                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                                    {loading ? 'Searching...' : `${searchResults.length} results`}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedTag(null);
                                    setSearchQuery('');
                                    setSearchResults([]);
                                }}
                                className="flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white px-2.5 py-1 rounded-full tactile-pill cursor-pointer"
                            >
                                <ArrowLeft size={12} /> All Topics
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                            {loading ? (
                                <div className="p-8 text-center text-xs font-mono text-neutral-400">Loading occurrences...</div>
                            ) : searchResults.length === 0 ? (
                                <div className="p-8 text-center text-xs font-mono text-neutral-400">No content found.</div>
                            ) : (
                                searchResults.map((item, idx) => (
                                    <div
                                        key={`${item.id}-${idx}`}
                                        className="p-3.5 rounded-[16px] bg-[var(--note-yellow)]/55 dark:bg-[#2a2a2f] border border-black/[0.06] dark:border-white/[0.08] transition-colors"
                                    >
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">
                                                {format(new Date(item.date), 'MMM d, yyyy')} • {item.type}
                                            </span>
                                        </div>
                                        <p className="font-typewriter text-[11px] text-neutral-900 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap break-words">
                                            {selectedTag ? (
                                                item.text.split(new RegExp(`(#${selectedTag})`, 'gi')).map((part: string, i: number) => (
                                                    part.toLowerCase() === `#${selectedTag.toLowerCase()}` ? (
                                                        <span key={i} className="bg-black text-[#f4fe4c] dark:bg-[#f4fe4c] dark:text-black font-semibold rounded-full px-1.5 py-0.5">
                                                            {part}
                                                        </span>
                                                    ) : (
                                                        part
                                                    )
                                                ))
                                            ) : (
                                                item.text.split(new RegExp(`(${searchQuery})`, 'gi')).map((part: string, i: number) => (
                                                    part.toLowerCase() === searchQuery.toLowerCase() ? (
                                                        <span key={i} className="bg-yellow-300 dark:bg-[#f4fe4c] text-black font-semibold rounded px-1">
                                                            {part}
                                                        </span>
                                                    ) : (
                                                        part
                                                    )
                                                ))
                                            )}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
