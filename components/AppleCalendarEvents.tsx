'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, ChevronRight } from 'lucide-react';
import { getAppleCalendarEvents, CalendarEvent } from '@/actions/calendar';

export default function AppleCalendarEvents() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);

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

        const interval = setInterval(fetchEvents, 10 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="mb-4 animate-pulse">
                <div className="h-4 w-28 bg-black/5 dark:bg-white/5 rounded-full mb-2.5"></div>
                <div className="space-y-2">
                    <div className="h-14 bg-black/5 dark:bg-white/5 rounded-[16px]"></div>
                </div>
            </div>
        );
    }

    if (events.length === 0) return null;

    return (
        <div className="mb-5">
            <h3 className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-2.5 flex items-center gap-1.5 px-1">
                <Calendar size={12} />
                Calendar Events
            </h3>
            <div className="grid gap-2">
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
                            className="group relative overflow-hidden tactile-pill rounded-[16px] p-3 transition-all hover:shadow-md"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-xs font-semibold text-neutral-800 dark:text-neutral-100 truncate">
                                        {event.title}
                                    </h4>
                                    <div className="flex items-center gap-2 mt-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                                        <div className="flex items-center gap-1">
                                            <Clock size={10} />
                                            {formatTime(sh, sm)} - {formatTime(eh, em)}
                                        </div>
                                        {event.calendar && (
                                            <div className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[9px]">
                                                {event.calendar}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <ChevronRight size={13} className="text-neutral-400 mt-0.5 shrink-0" />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
