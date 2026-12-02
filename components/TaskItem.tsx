'use client';

import { useState, useEffect } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { toggleTask, deleteTask } from '@/actions/tasks';
import { Task } from '@/lib/types';
import { cn } from '@/lib/utils';
import TagSelector from './TagSelector';
import HashtagText from './HashtagText';
import { format, isToday, isYesterday } from 'date-fns';

function formatTaskDate(dateStr: string): string {
    const d = new Date(dateStr);
    if (isToday(d)) return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMM d');
}

export default function TaskItem({ task }: { task: Task }) {
    const [completed, setCompleted] = useState(task.completed);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        setCompleted(task.completed);
    }, [task.completed]);

    async function handleToggle() {
        const newState = !completed;
        setCompleted(newState);
        try {
            await toggleTask(task.id, newState);
        } catch (error) {
            setCompleted(!newState);
            console.error(error);
        }
    }

    async function handleDelete() {
        setIsDeleting(true);
        try {
            await deleteTask(task.id);
        } catch (error) {
            setIsDeleting(false);
            console.error(error);
        }
    }

    if (isDeleting) return null;

    const dateLabel = formatTaskDate(task.created_at);

    return (
        <div
            className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-[16px] border group shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition-all",
                completed
                    ? "bg-white/60 dark:bg-[#222227] border-black/[0.06] dark:border-white/[0.06] text-neutral-500 dark:text-neutral-400"
                    : "bg-[var(--note-yellow)] border-[var(--note-yellow-border)] text-[var(--note-yellow-ink)] hover:shadow-md"
            )}
        >
            <button
                type="button"
                onClick={handleToggle}
                className={cn(
                    "w-4 h-4 rounded-full border flex items-center justify-center transition-colors shrink-0 cursor-pointer",
                    completed
                        ? "bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-black"
                        : "border-black/30 hover:border-black/60 bg-white/60 text-black"
                )}
                aria-label={completed ? "Mark incomplete" : "Mark complete"}
            >
                {completed && <Check size={10} strokeWidth={3} />}
            </button>

            <div className="flex-1 min-w-0 overflow-hidden">
                <div className={cn(
                    "text-[11px] transition-all truncate font-medium",
                    completed && "line-through opacity-60"
                )}>
                    <HashtagText text={task.title} monochrome />
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn(
                        "text-[9px] font-medium uppercase tracking-widest leading-none",
                        completed ? "text-neutral-400" : "text-black/55"
                    )}>
                        {dateLabel}
                    </span>
                    <div className="shrink-0 opacity-80 hover:opacity-100 transition-opacity">
                        <TagSelector
                            taskId={task.id}
                            assignedTags={task.tags || []}
                            hideTagsInText={task.title}
                            triggerClassName={completed ? "text-neutral-400" : "text-black/55 hover:text-black"}
                        />
                    </div>
                </div>
            </div>

            <button
                type="button"
                onClick={handleDelete}
                className="opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 p-1.5 text-black/50 hover:text-red-600 transition-all shrink-0 hover:bg-black/5 rounded-full cursor-pointer"
                aria-label="Delete task"
            >
                <Trash2 size={13} />
            </button>
        </div>
    );
}
