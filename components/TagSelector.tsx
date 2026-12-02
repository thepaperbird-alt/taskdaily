'use client';

import { useState, useRef, useEffect } from 'react';
import { Tag as TagIcon, X, Plus, Check } from 'lucide-react';
import { Tag } from '@/lib/types';
import { createTag, assignTagToTask, removeTagFromTask } from '@/actions/tags';
import { cn, getTagPillClass } from '@/lib/utils';
import { getTags } from '@/actions/tags';

export default function TagSelector({
    taskId,
    dailyId,
    assignedTags = [],
    hideTagsInText,
    hideAssignedPills = false,
    onTagChange,
    triggerClassName
}: {
    taskId?: string;
    dailyId?: string;
    assignedTags: Tag[];
    hideTagsInText?: string;
    hideAssignedPills?: boolean;
    onTagChange?: (tags: Tag[]) => void;
    triggerClassName?: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [availableTags, setAvailableTags] = useState<Tag[]>([]);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchTags = async () => {
        setLoading(true);
        try {
            const tags = await getTags();
            setAvailableTags(tags);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleOpen = () => {
        if (!isOpen) fetchTags();
        setIsOpen(!isOpen);
        setQuery('');
    };

    const handleCreateTag = async () => {
        if (!query.trim()) return;
        try {
            const newTag = await createTag(query.trim());
            setAvailableTags([...availableTags, newTag]);
            await handleSelectTag(newTag);
            setQuery('');
        } catch (e) {
            console.error(e);
        }
    };

    const handleSelectTag = async (tag: Tag) => {
        const isAssigned = assignedTags.some(t => t.id === tag.id);

        const newTags = isAssigned
            ? assignedTags.filter(t => t.id !== tag.id)
            : [...assignedTags, tag];

        if (onTagChange) onTagChange(newTags);

        try {
            if (taskId) {
                if (isAssigned) await removeTagFromTask(taskId, tag.id);
                else await assignTagToTask(taskId, tag.id);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const filteredTags = availableTags.filter(tag =>
        tag.name.toLowerCase().includes(query.toLowerCase())
    );

    return (
        <div className="relative" ref={dropdownRef}>
            <div className="flex flex-wrap gap-1 items-center">
                {!hideAssignedPills && assignedTags
                    .filter(tag => !hideTagsInText || !hideTagsInText.toLowerCase().includes(`#${tag.name.toLowerCase()}`))
                    .map(tag => (
                        <div
                            key={tag.id}
                            className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 border font-medium",
                                getTagPillClass(tag.name)
                            )}
                        >
                            #{tag.name}
                            <button
                                type="button"
                                onClick={() => handleSelectTag(tag)}
                                className="hover:opacity-70 cursor-pointer"
                                aria-label={`Remove ${tag.name}`}
                            >
                                <X size={10} />
                            </button>
                        </div>
                    ))}
                <button
                    type="button"
                    onClick={handleOpen}
                    className={cn(
                        "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors p-0.5 cursor-pointer",
                        triggerClassName
                    )}
                    aria-label="Manage tags"
                    title="Manage tags"
                >
                    <TagIcon size={13} strokeWidth={1.9} />
                </button>
            </div>

            {isOpen && (
                <div className="absolute top-full right-0 mt-2 w-52 tactile-panel rounded-[18px] shadow-xl z-50 p-2.5 text-sm">
                    <input
                        type="text"
                        placeholder="Search or create tag..."
                        className="w-full bg-white dark:bg-[#1a1a1e] border border-black/10 dark:border-white/10 rounded-full px-3 py-1.5 mb-2 focus:outline-none text-xs"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        autoFocus
                    />

                    <div className="max-h-36 overflow-y-auto space-y-1">
                        {loading && <div className="text-xs text-neutral-400 p-1.5">Loading...</div>}

                        {!loading && filteredTags.map(tag => {
                            const isAssigned = assignedTags.some(t => t.id === tag.id);
                            return (
                                <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => handleSelectTag(tag)}
                                    className="w-full text-left px-2 py-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full flex justify-between items-center text-xs cursor-pointer"
                                >
                                    <span
                                        className={cn(
                                            "truncate px-2 py-0.5 rounded-full border font-medium",
                                            getTagPillClass(tag.name)
                                        )}
                                    >
                                        #{tag.name}
                                    </span>
                                    {isAssigned && <Check size={12} className="text-neutral-900 dark:text-white mr-1" />}
                                </button>
                            );
                        })}

                        {!loading && query && !filteredTags.find(t => t.name.toLowerCase() === query.toLowerCase()) && (
                            <button
                                type="button"
                                onClick={handleCreateTag}
                                className="w-full text-left px-2.5 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-full text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5 text-xs cursor-pointer"
                            >
                                <Plus size={12} /> Create &quot;{query}&quot;
                            </button>
                        )}

                        {!loading && filteredTags.length === 0 && !query && (
                            <div className="text-xs text-neutral-400 p-1.5">No tags found</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
