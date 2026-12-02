'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
    format,
    addMonths,
    subMonths,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    isSameDay,
    isToday,
    getDay
} from 'date-fns';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface MiniCalendarProps {
    selectedDate: Date;
    onClose?: () => void;
}

export default function MiniCalendar({ selectedDate, onClose }: MiniCalendarProps) {
    const [currentMonth, setCurrentMonth] = useState(selectedDate);

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const startDayOfWeek = getDay(monthStart);

    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

    return (
        <div className="w-64 tactile-panel rounded-[22px] shadow-xl p-3.5 z-50">
            <div className="flex justify-between items-center mb-3">
                <button
                    type="button"
                    onClick={prevMonth}
                    className="w-7 h-7 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                    <ChevronLeft size={15} />
                </button>
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-100">
                    {format(currentMonth, 'MMMM yyyy')}
                </span>
                <button
                    type="button"
                    onClick={nextMonth}
                    className="w-7 h-7 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                    <ChevronRight size={15} />
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                    <div key={day} className="text-[10px] font-semibold text-neutral-400">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: startDayOfWeek }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-8" />
                ))}
                {days.map(day => {
                    const isSelected = isSameDay(day, selectedDate);
                    const isCurrentToday = isToday(day);

                    return (
                        <Link
                            key={day.toISOString()}
                            href={`/?date=${format(day, 'yyyy-MM-dd')}`}
                            onClick={() => {
                                if (onClose) onClose();
                            }}
                            className={cn(
                                "h-8 flex items-center justify-center text-xs rounded-full transition-colors",
                                isSelected
                                    ? "bg-neutral-900 text-white dark:bg-[#f4fe4c] dark:text-black font-semibold"
                                    : isCurrentToday
                                        ? "text-neutral-900 dark:text-white font-bold bg-[var(--note-yellow)]/70 dark:bg-white/10"
                                        : "text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10"
                            )}
                        >
                            {format(day, 'd')}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
