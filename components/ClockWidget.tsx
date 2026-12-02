'use client';

import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';

export default function ClockWidget() {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!time) {
    return (
      <div className="w-[100px] md:w-[144px] h-9 md:h-10 animate-pulse bg-[#e4e4e8]/60 dark:bg-[#27272d] rounded-full" />
    );
  }

  const hours = time.getHours() % 12;
  const minutes = time.getMinutes();
  const seconds = time.getSeconds();

  const hourDeg = (hours + minutes / 60) * 30;
  const minDeg = (minutes + seconds / 60) * 6;
  const secDeg = seconds * 6;

  return (
    <div className="h-9 md:h-10 flex items-center gap-2.5 bg-[#e4e4e8] dark:bg-[#27272d] pl-3 md:pl-4 pr-1 md:pr-1.5 rounded-full border border-white/40 dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.16)] transition-colors">
      {/* Date and Digital Time */}
      <div className="hidden sm:flex flex-col items-end justify-center leading-none">
        <span className="text-[11.5px] md:text-[12px] font-semibold text-[#18181b] dark:text-neutral-100 tabular-nums tracking-tight">
          {format(time, 'hh:mm a')}
        </span>
        <span className="text-[8.5px] text-[#6b6b72] dark:text-neutral-400 font-medium tracking-wider uppercase mt-0.5 tabular-nums">
          {format(time, 'MMM dd, yyyy')}
        </span>
      </div>

      {/* Recessed Analog Clock */}
      <div className="relative w-7 h-7 md:w-8 md:h-8 rounded-full bg-[#f4f4f6] dark:bg-[#1a1a1f] border border-black/10 dark:border-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.16)] flex items-center justify-center shrink-0">
        {/* Center dot */}
        <div className="absolute w-[3.5px] h-[3.5px] rounded-full bg-indigo-700 dark:bg-indigo-400 z-20" />

        {/* Hour Hand */}
        <div
          className="absolute w-[2px] rounded-full bg-indigo-900 dark:bg-indigo-300 origin-bottom"
          style={{ height: '7px', bottom: '50%', transform: `translateY(0.5px) rotate(${hourDeg}deg)` }}
        />
        {/* Minute Hand */}
        <div
          className="absolute w-[1.5px] rounded-full bg-indigo-600 dark:bg-indigo-400 origin-bottom"
          style={{ height: '10px', bottom: '50%', transform: `translateY(0.5px) rotate(${minDeg}deg)` }}
        />
        {/* Second Hand */}
        <div
          className="absolute w-[1px] rounded-full bg-rose-500 origin-bottom z-10"
          style={{ height: '11.5px', bottom: '50%', transform: `translateY(0.5px) rotate(${secDeg}deg)` }}
        />
      </div>
    </div>
  );
}
