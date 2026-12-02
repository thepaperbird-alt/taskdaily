'use client';

import { useState, useEffect, useRef } from 'react';
import { Calendar, Clock, ChevronDown, CalendarDays } from 'lucide-react';
import { getAppleCalendarEvents, CalendarEvent } from '@/actions/calendar';
import { cn } from '@/lib/utils';

export default function CalendarWidget() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        async function fetchEvents() {
            try {
                const data = await getAppleCalendarEvents();
                setEvents(data);
            } catch (error) {
                console.error('Failed to fetch calendar events:', error);
            } finally {
                setLoading(false);
            }
        }
        fetchEvents();
        const interval = setInterval(fetchEvents, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (loading && events.length === 0) {
        return <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#e4e4e8]/50 dark:bg-[#27272d] animate-pulse" />;
    }

    if (events.length === 0) return null;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "h-9 md:h-10 flex items-center gap-2 px-3 rounded-full border shadow-[0_2px_8px_rgba(0,0,0,0.16)] transition-all duration-200 cursor-pointer",
                    isOpen
                        ? "bg-white text-neutral-900 border-white dark:bg-[#32323a] dark:text-white dark:border-white/15"
                        : "bg-[#e4e4e8] hover:bg-white text-[#1c1c20] border-white/40 dark:bg-[#27272d] dark:hover:bg-[#32323a] dark:text-neutral-200 dark:border-white/10"
                )}
            >
                <div className="relative flex items-center">
                    <Calendar size={15} strokeWidth={1.9} />
                    <span className="ml-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-neutral-900 dark:bg-[#f4fe4c] text-[9px] font-bold text-white dark:text-black">
                        {events.length}
                    </span>
                </div>
                <span className="hidden lg:inline text-xs font-medium truncate max-w-[90px]">
                    {events[0].title}
                </span>
                <ChevronDown
                    size={13}
                    className={cn("opacity-60 transition-transform duration-200", isOpen && "rotate-180")}
                />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2.5 w-80 bg-[#f4f4f7]/95 dark:bg-[#25252a]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 rounded-[22px] shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                        <h3 className="text-xs font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 uppercase tracking-wider">
                            <CalendarDays size={14} />
                            Today&apos;s Schedule
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300">
                            {events.length} Events
                        </span>
                    </div>

                    <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
                        {events.map((event, index) => {
                            const [sh, sm] = event.start.split(':').map(Number);
                            const [eh, em] = event.end.split(':').map(Number);

                            const formatTime = (h: number, m: number) => {
                                const ampm = h >= 12 ? 'PM' : 'AM';
                                const h12 = h % 12 || 12;
                                const mStr = m.toString().padStart(2, '0');
                                return `${h12}:${mStr} ${ampm}`;
                            };

                            return (
                                <div
                                    key={index}
                                    className="p-2.5 rounded-2xl hover:bg-white dark:hover:bg-white/5 transition-colors"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <div className="mt-1.5 w-2 h-2 rounded-full bg-[#f4fe4c] border border-black/20 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                                {event.title}
                                            </h4>
                                            <div className="flex items-center gap-2 mt-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                                                <Clock size={10} />
                                                <span>{formatTime(sh, sm)} - {formatTime(eh, em)}</span>
                                                {event.calendar && (
                                                    <span className="px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[9px]">
                                                        {event.calendar}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
