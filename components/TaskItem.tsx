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
            setCompleted(!newState); // Revert on error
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
            className="flex items-center gap-2 px-2 py-1.5 bg-yellow-200 border border-yellow-400/50 text-black rounded group shadow-sm transition-all hover:shadow-md"
        >
            <button
                onClick={handleToggle}
                className={cn(
                    "w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0",
                    completed
                        ? "bg-black border-black text-white"
                        : "border-black/30 hover:border-black/60 bg-white/60 text-black"
                )}
            >
                {completed && <Check size={10} strokeWidth={3} />}
            </button>

            <div className="flex-1 min-w-0 overflow-hidden">
                <div className={cn(
                    "text-xs transition-all truncate font-medium text-black",
                    completed && "line-through opacity-50"
                )}>
                    <HashtagText text={task.title} monochrome />
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] font-medium uppercase tracking-widest text-black/60 leading-none">
                        {dateLabel}
                    </span>
                    <div className="shrink-0 opacity-80 hover:opacity-100 transition-opacity">
                        <TagSelector
                            taskId={task.id}
                            assignedTags={task.tags || []}
                            hideTagsInText={task.title}
                            triggerClassName="text-black/60 hover:text-black"
                        />
                    </div>
                </div>
            </div>

            <button
                onClick={handleDelete}
                className="opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 p-1 text-black/60 hover:text-red-600 transition-all shrink-0 hover:bg-black/5 rounded"
                aria-label="Delete task"
            >
                <Trash2 size={14} />
            </button>
        </div>
    );
}
