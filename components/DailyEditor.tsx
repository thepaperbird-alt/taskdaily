'use client';

import { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, Copy, Tag as TagIcon } from 'lucide-react';
import { format, isToday, addDays, subDays } from 'date-fns';
import { cn, getTagPillClass } from '@/lib/utils';
import { extractHashtags } from '@/lib/hashtags';
import { createOrUpdateDaily } from '@/actions/dailies';
import { Daily, Tag } from '@/lib/types';
import TagSelector from './TagSelector';
import { useHashtagAutocomplete } from './useHashtagAutocomplete';
import HashtagDropdown from './HashtagDropdown';
import HashtagManager from './HashtagManager';
import Link from 'next/link';
import MiniCalendar from './MiniCalendar';

interface NoteLineItem {
    id: string;
    isBullet: boolean;
    text: string;
}

let globalLineSeq = 0;
function nextLineId(): string {
    globalLineSeq += 1;
    return `nl-${globalLineSeq}`;
}

function parseContentToLines(raw: string): NoteLineItem[] {
    const split = raw ? raw.split('\n') : [''];
    return split.map((line) => {
        if (line.startsWith('- ')) {
            return { id: nextLineId(), isBullet: true, text: line.slice(2) };
        }
        return { id: nextLineId(), isBullet: false, text: line };
    });
}

function serializeLines(lines: NoteLineItem[]): string {
    return lines.map((l) => (l.isBullet ? `- ${l.text}` : l.text)).join('\n');
}

function renderHashtagCapsules(text: string, mode: 'overlay' | 'inline') {
    if (!text) return null;
    const parts = text.split(/(#\w+)/g);
    return parts.map((part, i) => {
        if (/^#\w+$/.test(part)) {
            return (
                <span
                    key={i}
                    className={cn(
                        "bg-white text-[#1d4ed8] rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.05)]",
                        mode === 'overlay'
                            ? "px-[3px] -mx-[3px] py-[1px]"
                            : "px-2 py-0.5 mx-0.5 text-[10.5px] font-medium inline-block leading-tight"
                    )}
                    style={mode === 'overlay' ? { boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' } : undefined}
                >
                    {part}
                </span>
            );
        }
        return <span key={i}>{part}</span>;
    });
}

function AutoResizeTextarea({
    value,
    textareaRef,
    placeholder,
    onChange,
    onKeyDown,
    onFocus,
    onSelect,
    onPaste,
}: {
    value: string;
    textareaRef: (el: HTMLTextAreaElement | null) => void;
    placeholder?: string;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
    onFocus: () => void;
    onSelect: (e: React.SyntheticEvent<HTMLTextAreaElement>) => void;
    onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
}) {
    const localRef = useRef<HTMLTextAreaElement | null>(null);

    const resize = useCallback(() => {
        const el = localRef.current;
        if (!el) return;
        el.style.height = '0px';
        el.style.height = `${el.scrollHeight}px`;
    }, []);

    useLayoutEffect(() => {
        resize();
    }, [value, resize]);

    useEffect(() => {
        const el = localRef.current;
        if (!el) return;
        const observer = new ResizeObserver(() => resize());
        observer.observe(el);
        return () => observer.disconnect();
    }, [resize]);

    const renderedMirror = useMemo(() => renderHashtagCapsules(value, 'overlay'), [value]);

    return (
        <div className="relative w-full">
            <div
                aria-hidden="true"
                className="font-typewriter absolute inset-0 w-full text-[11.5px] leading-[1.7] text-[var(--note-yellow-ink)] whitespace-pre-wrap break-words pointer-events-none select-none p-0 m-0 border-0"
            >
                {renderedMirror}
            </div>
            <textarea
                ref={(el) => {
                    localRef.current = el;
                    textareaRef(el);
                }}
                rows={1}
                spellCheck={false}
                value={value}
                placeholder={placeholder}
                onChange={onChange}
                onKeyDown={onKeyDown}
                onFocus={onFocus}
                onSelect={onSelect}
                onPaste={onPaste}
                className="font-typewriter relative z-10 block w-full bg-transparent text-[11.5px] leading-[1.7] text-transparent placeholder:text-black/35 resize-none overflow-hidden focus:outline-none selection:bg-black/15 selection:text-transparent whitespace-pre-wrap break-words p-0 m-0 border-0"
                style={{ caretColor: '#141412' }}
            />
        </div>
    );
}

export default function DailyEditor({ daily, date, allTags }: { daily?: Daily; date: Date; allTags?: Tag[] }) {
    const [activeTab, setActiveTab] = useState<'daily' | 'hashtags'>('daily');

    const [lines, setLines] = useState<NoteLineItem[]>(() =>
        parseContentToLines(daily?.content || '')
    );
    const [focusedIndex, setFocusedIndex] = useState<number>(0);

    const lineRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
    const pendingFocusRef = useRef<{ index: number; pos: number } | null>(null);

    const [showCalendar, setShowCalendar] = useState(false);
    const calendarRef = useRef<HTMLDivElement>(null);

    const [noteInputValue, setNoteInputValue] = useState("");
    const [initialTopicFilter, setInitialTopicFilter] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const dailyId = daily?.id;

    useEffect(() => {
        return () => {
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        };
    }, []);

    const scheduleSave = useCallback((nextLines: NoteLineItem[]) => {
        const serialized = serializeLines(nextLines);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(async () => {
            try {
                await createOrUpdateDaily(format(date, 'yyyy-MM-dd'), serialized, dailyId);
            } catch (err) {
                console.error("Failed to save daily", err);
            }
        }, 1000);
    }, [date, dailyId]);

    useLayoutEffect(() => {
        if (pendingFocusRef.current !== null) {
            const { index, pos } = pendingFocusRef.current;
            pendingFocusRef.current = null;
            const targetEl = lineRefs.current[index];
            if (targetEl) {
                targetEl.focus();
                const safePos = Math.min(pos, targetEl.value.length);
                targetEl.setSelectionRange(safePos, safePos);
            }
        }
    }, [lines]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
                setShowCalendar(false);
            }
        };
        if (showCalendar) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showCalendar]);

    const activeLineText = lines[focusedIndex]?.text ?? '';
    const setActiveLineText = useCallback((newText: string) => {
        setLines((prev) => {
            const idx = Math.min(focusedIndex, prev.length - 1);
            const next = prev.map((item, i) => (i === idx ? { ...item, text: newText } : item));
            scheduleSave(next);
            return next;
        });
    }, [focusedIndex, scheduleSave]);

    const {
        showDropdown: showContentDropdown,
        filteredTags: contentFilteredTags,
        selectedIndex: contentSelectedIndex,
        handleKeyDown: handleAutocompleteKeyDown,
        handleChange: handleAutocompleteChange,
        handleSelect: handleAutocompleteSelect,
        selectTag: selectContentTag
    } = useHashtagAutocomplete(activeLineText, setActiveLineText, allTags || []);

    const fullContent = useMemo(() => serializeLines(lines), [lines]);
    const hasContent = useMemo(() => lines.some((l) => l.text.trim().length > 0), [lines]);

    const handleCopyJournal = useCallback(async () => {
        if (!hasContent) return;
        let success = false;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(fullContent);
                success = true;
            }
        } catch {
            success = false;
        }

        if (!success) {
            try {
                const fallback = document.createElement('textarea');
                fallback.value = fullContent;
                fallback.setAttribute('readonly', '');
                fallback.style.position = 'fixed';
                fallback.style.opacity = '0';
                document.body.appendChild(fallback);
                fallback.select();
                success = document.execCommand('copy');
                document.body.removeChild(fallback);
            } catch (err) {
                console.error('Failed to copy journal text', err);
            }
        }

        if (success) {
            setCopied(true);
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => setCopied(false), 1800);
        }
    }, [fullContent, hasContent]);

    const dailyTags = daily?.tags;
    const displayTags = useMemo(() => {
        const seen = new Set<string>();
        const result: string[] = [];
        const contentTags = extractHashtags(fullContent);
        for (const t of contentTags) {
            const lower = t.toLowerCase();
            if (!seen.has(lower)) {
                seen.add(lower);
                result.push(lower);
            }
        }
        if (dailyTags) {
            for (const t of dailyTags) {
                const lower = t.name.toLowerCase();
                if (!seen.has(lower)) {
                    seen.add(lower);
                    result.push(lower);
                }
            }
        }
        return result;
    }, [fullContent, dailyTags]);

    const handleLineChange = (index: number, e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const rawVal = e.target.value;
        const currentLine = lines[index];
        if (!currentLine) return;

        // Auto-convert leading "- " on a plain line into a circle bullet note
        if (!currentLine.isBullet && rawVal.startsWith('- ')) {
            const stripped = rawVal.slice(2);
            const cursorPos = Math.max(0, (e.target.selectionStart || 2) - 2);
            const next = lines.map((item, i) =>
                i === index ? { ...item, isBullet: true, text: stripped } : item
            );
            pendingFocusRef.current = { index, pos: cursorPos };
            setLines(next);
            scheduleSave(next);
            return;
        }

        handleAutocompleteChange(e);
        const next = lines.map((item, i) =>
            i === index ? { ...item, text: rawVal } : item
        );
        setLines(next);
        scheduleSave(next);
    };

    const handleLineKeyDown = (index: number, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (showContentDropdown && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
            handleAutocompleteKeyDown(e);
            return;
        }

        const currentLine = lines[index];
        if (!currentLine) return;
        const el = e.currentTarget;
        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();

            // Pressing Enter on an empty bullet exits bullet mode
            if (currentLine.isBullet && currentLine.text.trim() === '') {
                const next = lines.map((item, i) =>
                    i === index ? { ...item, isBullet: false, text: '' } : item
                );
                pendingFocusRef.current = { index, pos: 0 };
                setLines(next);
                scheduleSave(next);
                return;
            }

            const before = currentLine.text.slice(0, start);
            const after = currentLine.text.slice(end);
            const newLine: NoteLineItem = {
                id: nextLineId(),
                isBullet: currentLine.isBullet,
                text: after,
            };

            const next = [
                ...lines.slice(0, index),
                { ...currentLine, text: before },
                newLine,
                ...lines.slice(index + 1),
            ];

            setFocusedIndex(index + 1);
            pendingFocusRef.current = { index: index + 1, pos: 0 };
            setLines(next);
            scheduleSave(next);
            return;
        }

        if (e.key === 'Backspace' && start === 0 && end === 0) {
            if (currentLine.isBullet) {
                e.preventDefault();
                const next = lines.map((item, i) =>
                    i === index ? { ...item, isBullet: false } : item
                );
                pendingFocusRef.current = { index, pos: 0 };
                setLines(next);
                scheduleSave(next);
                return;
            }

            if (index > 0) {
                e.preventDefault();
                const prevLine = lines[index - 1];
                const mergePos = prevLine.text.length;
                const merged: NoteLineItem = {
                    ...prevLine,
                    text: prevLine.text + currentLine.text,
                };
                const next = [
                    ...lines.slice(0, index - 1),
                    merged,
                    ...lines.slice(index + 1),
                ];
                setFocusedIndex(index - 1);
                pendingFocusRef.current = { index: index - 1, pos: mergePos };
                setLines(next);
                scheduleSave(next);
                return;
            }
        }

        if (e.key === 'ArrowUp' && start === 0 && end === 0 && index > 0) {
            e.preventDefault();
            const prevLen = lines[index - 1].text.length;
            setFocusedIndex(index - 1);
            pendingFocusRef.current = { index: index - 1, pos: prevLen };
            const prevEl = lineRefs.current[index - 1];
            if (prevEl) {
                prevEl.focus();
                prevEl.setSelectionRange(prevLen, prevLen);
            }
            return;
        }

        if (e.key === 'ArrowDown' && start === currentLine.text.length && end === currentLine.text.length && index < lines.length - 1) {
            e.preventDefault();
            setFocusedIndex(index + 1);
            pendingFocusRef.current = { index: index + 1, pos: 0 };
            const nextEl = lineRefs.current[index + 1];
            if (nextEl) {
                nextEl.focus();
                nextEl.setSelectionRange(0, 0);
            }
        }
    };

    const handleLinePaste = (index: number, e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const pasted = e.clipboardData.getData('text');
        if (!pasted.includes('\n')) return;

        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;
        const currentLine = lines[index];
        if (!currentLine) return;

        const before = currentLine.text.slice(0, start);
        const after = currentLine.text.slice(end);
        const rawPastedLines = pasted.replace(/\r\n/g, '\n').split('\n');

        const firstChunk = rawPastedLines[0].startsWith('- ') ? rawPastedLines[0].slice(2) : rawPastedLines[0];
        const firstLine: NoteLineItem = {
            ...currentLine,
            isBullet: currentLine.isBullet || (before === '' && rawPastedLines[0].startsWith('- ')),
            text: before + firstChunk,
        };

        const middleLines: NoteLineItem[] = rawPastedLines.slice(1, -1).map((raw) => ({
            id: nextLineId(),
            isBullet: raw.startsWith('- '),
            text: raw.startsWith('- ') ? raw.slice(2) : raw,
        }));

        const lastRaw = rawPastedLines[rawPastedLines.length - 1];
        const lastClean = lastRaw.startsWith('- ') ? lastRaw.slice(2) : lastRaw;
        const lastLine: NoteLineItem = {
            id: nextLineId(),
            isBullet: lastRaw.startsWith('- '),
            text: lastClean + after,
        };

        const inserted = [firstLine, ...middleLines, lastLine];
        const next = [
            ...lines.slice(0, index),
            ...inserted,
            ...lines.slice(index + 1),
        ];

        const newFocusIndex = index + inserted.length - 1;
        setFocusedIndex(newFocusIndex);
        pendingFocusRef.current = { index: newFocusIndex, pos: lastClean.length };
        setLines(next);
        scheduleSave(next);
    };

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!noteInputValue.trim()) return;

        const newItem: NoteLineItem = {
            id: nextLineId(),
            isBullet: true,
            text: noteInputValue.trim(),
        };

        const next =
            lines.length === 1 && !lines[0].isBullet && lines[0].text.trim() === ''
                ? [newItem]
                : [...lines, newItem];

        setLines(next);
        setNoteInputValue('');
        scheduleSave(next);
    };

    const focusLastLineFromCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;
        const lastIndex = lines.length - 1;
        const lastEl = lineRefs.current[lastIndex];
        if (lastEl) {
            setFocusedIndex(lastIndex);
            lastEl.focus();
            const len = lastEl.value.length;
            lastEl.setSelectionRange(len, len);
        }
    };

    const formattedDate = format(date, 'EEEE, MMMM do, yyyy');
    const prevDay = format(subDays(date, 1), 'yyyy-MM-dd');
    const nextDay = format(addDays(date, 1), 'yyyy-MM-dd');
    const todayStr = format(new Date(), 'yyyy-MM-dd');

    return (
        <div className="flex flex-col h-full rounded-[22px] tactile-panel p-3 sm:p-4 overflow-hidden">
            {/* Segmented Control Tabs: Daily | Topics */}
            <div className="flex p-[3px] mb-3 bg-[var(--shell-track)] rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] shrink-0">
                <button
                    type="button"
                    onClick={() => {
                        setInitialTopicFilter(null);
                        setActiveTab('daily');
                    }}
                    className={cn(
                        "flex-1 py-1.5 text-[12px] text-center transition-all rounded-full touch-manipulation cursor-pointer",
                        activeTab === 'daily'
                            ? "text-[#141416] dark:text-white bg-white dark:bg-[#35353d] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.09)]"
                            : "text-[#3f3f46] hover:text-[#141416] dark:text-neutral-400 dark:hover:text-neutral-200 font-medium"
                    )}
                >
                    Daily
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('hashtags')}
                    className={cn(
                        "flex-1 py-1.5 text-[12px] text-center transition-all rounded-full touch-manipulation cursor-pointer",
                        activeTab === 'hashtags'
                            ? "text-[#141416] dark:text-white bg-white dark:bg-[#35353d] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.09)]"
                            : "text-[#3f3f46] hover:text-[#141416] dark:text-neutral-400 dark:hover:text-neutral-200 font-medium"
                    )}
                >
                    Topics
                </button>
            </div>

            {activeTab === 'daily' ? (
                <>
                    {/* Toolbar Row */}
                    <div className="hidden md:flex items-center justify-between gap-3 mb-3.5 px-0.5 shrink-0 flex-wrap">
                        {/* Left: < Today > pill + Date trigger */}
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="flex items-center shrink-0 tactile-pill rounded-full px-1.5 py-1 gap-0.5">
                                <Link
                                    href={`/?date=${prevDay}`}
                                    className="w-6 h-6 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-700 dark:text-neutral-300 transition-colors"
                                    aria-label="Previous day"
                                >
                                    <ChevronLeft size={14} strokeWidth={2} />
                                </Link>
                                <Link
                                    href={`/?date=${todayStr}`}
                                    className={cn(
                                        "px-2.5 py-0.5 text-[11px] font-medium rounded-full transition-colors",
                                        isToday(date)
                                            ? "text-neutral-900 dark:text-white"
                                            : "text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10"
                                    )}
                                >
                                    Today
                                </Link>
                                <Link
                                    href={`/?date=${nextDay}`}
                                    className="w-6 h-6 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-700 dark:text-neutral-300 transition-colors"
                                    aria-label="Next day"
                                >
                                    <ChevronRight size={14} strokeWidth={2} />
                                </Link>
                            </div>

                            <div className="relative flex items-center min-w-0" ref={calendarRef}>
                                <button
                                    type="button"
                                    onClick={() => setShowCalendar(!showCalendar)}
                                    className="text-[12px] font-medium text-[#18181b] dark:text-neutral-100 flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 px-2.5 py-1.5 rounded-full transition-colors min-w-0 cursor-pointer"
                                >
                                    <CalendarIcon size={14} strokeWidth={1.8} className="text-neutral-700 dark:text-neutral-300 shrink-0" />
                                    <span className="truncate">{formattedDate}</span>
                                </button>

                                {showCalendar && (
                                    <div className="absolute top-full left-0 mt-2 z-50">
                                        <MiniCalendar selectedDate={date} onClose={() => setShowCalendar(false)} />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right: Hashtag Pills + Tag Selector + Quick Copy */}
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {displayTags.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    {displayTags.slice(0, -1).map((tagName) => (
                                        <button
                                            key={tagName}
                                            type="button"
                                            onClick={() => {
                                                setInitialTopicFilter(tagName);
                                                setActiveTab('hashtags');
                                            }}
                                            className={cn(
                                                "px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-transform hover:scale-[1.03] cursor-pointer",
                                                getTagPillClass(tagName)
                                            )}
                                            title={`View #${tagName} in Topics`}
                                        >
                                            #{tagName}
                                        </button>
                                    ))}
                                    <div className="flex items-center gap-1.5 tactile-pill rounded-full p-0.5 pr-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const last = displayTags[displayTags.length - 1];
                                                setInitialTopicFilter(last);
                                                setActiveTab('hashtags');
                                            }}
                                            className={cn(
                                                "px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border transition-transform hover:scale-[1.03] cursor-pointer",
                                                getTagPillClass(displayTags[displayTags.length - 1])
                                            )}
                                            title={`View #${displayTags[displayTags.length - 1]} in Topics`}
                                        >
                                            #{displayTags[displayTags.length - 1]}
                                        </button>
                                        {daily?.id ? (
                                            <TagSelector
                                                dailyId={daily.id}
                                                assignedTags={daily.tags || []}
                                                hideAssignedPills
                                                triggerClassName="text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white p-0.5 flex items-center"
                                            />
                                        ) : (
                                            <span className="text-neutral-400 p-0.5 flex items-center" title="Start typing to enable tags">
                                                <TagIcon size={13} />
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}

                            {displayTags.length === 0 && (
                                <div className="flex items-center tactile-pill rounded-full px-2 py-1">
                                    {daily?.id ? (
                                        <TagSelector
                                            dailyId={daily.id}
                                            assignedTags={daily.tags || []}
                                            hideAssignedPills
                                            triggerClassName="text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white p-0.5 flex items-center"
                                        />
                                    ) : (
                                        <span className="text-neutral-400 p-0.5 flex items-center" title="Start typing to enable tags">
                                            <TagIcon size={13} />
                                        </span>
                                    )}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={handleCopyJournal}
                                disabled={!hasContent}
                                className={cn(
                                    "flex items-center gap-1.5 tactile-pill rounded-full px-2.5 py-1 text-[11px] font-medium transition-all shrink-0",
                                    copied
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : "text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white",
                                    hasContent
                                        ? "cursor-pointer active:scale-95"
                                        : "opacity-40 cursor-not-allowed"
                                )}
                                aria-label={copied ? "Journal text copied" : "Copy journal text"}
                                title={copied ? "Copied!" : "Copy journal text"}
                            >
                                {copied ? <Check size={13} strokeWidth={2.2} /> : <Copy size={13} strokeWidth={1.8} />}
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Mobile Date Header */}
                    <div className="flex md:hidden items-center justify-between gap-2 mb-3 shrink-0">
                        <div className="flex items-center tactile-pill rounded-full px-1 py-0.5 gap-0.5">
                            <Link href={`/?date=${prevDay}`} className="p-1.5 rounded-full text-neutral-700 dark:text-neutral-300">
                                <ChevronLeft size={14} />
                            </Link>
                            <Link href={`/?date=${todayStr}`} className="px-2 text-[11px] font-medium text-neutral-800 dark:text-neutral-200">
                                Today
                            </Link>
                            <Link href={`/?date=${nextDay}`} className="p-1.5 rounded-full text-neutral-700 dark:text-neutral-300">
                                <ChevronRight size={14} />
                            </Link>
                        </div>
                        <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 truncate">
                            {format(date, 'EEE, MMM d, yyyy')}
                        </span>
                    </div>

                    {/* Signature Yellow Note Canvas with Paragraph-Aligned Hanging Circle Bullets */}
                    <div className="flex-1 flex flex-col relative overflow-hidden min-h-0">
                        <div
                            onClick={focusLastLineFromCanvasClick}
                            className="hidden md:block flex-1 relative overflow-y-auto min-h-0 rounded-[20px] bg-[var(--note-yellow)] border border-[var(--note-yellow-border)] shadow-[0_2px_10px_rgba(0,0,0,0.04)] py-6 pb-20 cursor-text"
                        >
                            <div className="space-y-1">
                                {lines.map((line, index) => (
                                    <div
                                        key={line.id}
                                        className="relative pl-12 pr-7 md:pl-14 md:pr-9 py-[2px]"
                                    >
                                        {line.isBullet && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute left-[26px] md:left-[32px] top-[9px] w-[5.5px] h-[5.5px] rounded-full border-[1.3px] border-[#181816]/85 pointer-events-none"
                                            />
                                        )}
                                        <AutoResizeTextarea
                                            value={line.text}
                                            textareaRef={(el) => {
                                                lineRefs.current[index] = el;
                                            }}
                                            placeholder={
                                                index === 0 && lines.length === 1 && !line.isBullet
                                                    ? "type '- ' to start a note... #topic"
                                                    : undefined
                                            }
                                            onChange={(e) => handleLineChange(index, e)}
                                            onKeyDown={(e) => handleLineKeyDown(index, e)}
                                            onFocus={() => setFocusedIndex(index)}
                                            onSelect={(e) => handleAutocompleteSelect(e)}
                                            onPaste={(e) => handleLinePaste(index, e)}
                                        />
                                    </div>
                                ))}
                            </div>

                            <HashtagDropdown
                                isOpen={showContentDropdown}
                                tags={contentFilteredTags}
                                selectedIndex={contentSelectedIndex}
                                onSelect={(tag) => {
                                    selectContentTag(tag);
                                }}
                            />
                        </div>

                        {/* Mobile Quick Add Note */}
                        <div className="md:hidden rounded-[18px] bg-[var(--note-yellow)] border border-[var(--note-yellow-border)] p-3 shrink-0 mb-3 shadow-sm">
                            <form onSubmit={handleAddNote} className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Type a quick note and hit Enter..."
                                    value={noteInputValue}
                                    onChange={(e) => setNoteInputValue(e.target.value)}
                                    className="font-typewriter flex-1 bg-white/80 text-neutral-900 placeholder:text-neutral-500 rounded-full px-3.5 py-2 text-[11px] focus:outline-none border border-black/10"
                                />
                                <button
                                    type="submit"
                                    disabled={!noteInputValue.trim()}
                                    className="px-4 py-2 rounded-full bg-neutral-900 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                                >
                                    Add
                                </button>
                            </form>
                        </div>

                        {/* Mobile Notes Preview */}
                        <div className="md:hidden flex-1 rounded-[18px] bg-[var(--note-yellow)] border border-[var(--note-yellow-border)] p-4 overflow-y-auto">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h3 className="text-[9.5px] font-bold text-black/55 uppercase tracking-widest">
                                    Today&apos;s Notes
                                </h3>
                                <button
                                    type="button"
                                    onClick={handleCopyJournal}
                                    disabled={!hasContent}
                                    className={cn(
                                        "flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium border border-black/10 bg-white/55 transition-all shrink-0 touch-manipulation",
                                        copied
                                            ? "text-emerald-800 bg-white/85"
                                            : "text-black/75 hover:bg-white/80",
                                        hasContent
                                            ? "cursor-pointer active:scale-95"
                                            : "opacity-40 cursor-not-allowed"
                                    )}
                                    aria-label={copied ? "Journal text copied" : "Copy journal text"}
                                >
                                    {copied ? <Check size={11} strokeWidth={2.2} /> : <Copy size={11} strokeWidth={1.9} />}
                                    <span>{copied ? 'Copied' : 'Copy'}</span>
                                </button>
                            </div>
                            {hasContent ? (
                                <div className="space-y-2">
                                    {[...lines]
                                        .filter((l) => l.text.trim().length > 0)
                                        .reverse()
                                        .map((line) => (
                                            <div
                                                key={line.id}
                                                className={cn(
                                                    "font-typewriter text-[11px] leading-relaxed text-[#181816] bg-white/45 py-2.5 pr-3 rounded-xl border border-black/[0.06] relative",
                                                    line.isBullet ? "pl-7" : "pl-3.5"
                                                )}
                                            >
                                                {line.isBullet && (
                                                    <span
                                                        aria-hidden="true"
                                                        className="absolute left-3 top-[16px] w-[5px] h-[5px] rounded-full border-[1.25px] border-[#181816]/85"
                                                    />
                                                )}
                                                {renderHashtagCapsules(line.text, 'inline')}
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className="font-typewriter text-[11px] text-black/45 italic text-center py-6">No notes yet today.</div>
                            )}
                        </div>
                        <span className="sr-only" role="status" aria-live="polite">
                            {copied ? 'Journal copied to clipboard' : ''}
                        </span>
                    </div>
                </>
            ) : (
                <div className="flex-1 overflow-hidden min-h-0">
                    <HashtagManager tags={allTags || []} initialSelectedTag={initialTopicFilter} />
                </div>
            )}
        </div>
    );
}
