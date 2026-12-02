'use client';

import { useDashboard, DashboardProvider } from './DashboardContext';
import { cn } from '@/lib/utils';
import React from 'react';
import { PanelLeft, PanelRight, List, Repeat } from 'lucide-react';

function CollapsedBar({
    label,
    onClick,
    side
}: {
    label: string;
    onClick: () => void;
    side: 'left' | 'right';
}) {
    const Icon = side === 'left' ? PanelLeft : PanelRight;

    return (
        <button
            type="button"
            onClick={onClick}
            className="h-full w-full rounded-[24px] tactile-rail hover:brightness-[1.02] dark:hover:brightness-110 transition-all flex flex-col items-center py-4 cursor-pointer group"
            title={`Expand ${label}`}
            aria-label={`Expand ${label}`}
        >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-700 dark:text-neutral-300 group-hover:bg-black/5 dark:group-hover:bg-white/10 transition-colors shrink-0">
                <Icon size={16} strokeWidth={1.8} />
            </div>
            <div className="flex-1 flex items-center justify-center -mt-4">
                <span
                    className="text-[10px] font-medium text-neutral-700 dark:text-neutral-300 uppercase tracking-[0.2em] whitespace-nowrap select-none"
                    style={{ transform: 'rotate(-90deg)' }}
                >
                    {label}
                </span>
            </div>
        </button>
    );
}

function DashboardGrid({
    tasks,
    dailies,
    routines
}: {
    tasks: React.ReactNode;
    dailies: React.ReactNode;
    routines: React.ReactNode;
}) {
    const { isJournalCollapsed, isRoutineCollapsed, toggleJournal, toggleRoutine } = useDashboard();

    return (
        <div className="hidden md:flex h-full w-full gap-3 lg:gap-4 transition-all duration-300 min-h-0">
            {/* Left Column: Tasks */}
            <div className={cn(
                "h-full overflow-hidden bg-transparent transition-all duration-300 shrink-0",
                isJournalCollapsed ? "w-[50px]" : "w-[26%] min-w-[270px]"
            )}>
                {isJournalCollapsed ? (
                    <CollapsedBar label="TASKS" onClick={toggleJournal} side="left" />
                ) : (
                    <div className="h-full flex flex-col rounded-[22px] tactile-panel overflow-hidden">
                        <div className="px-4 py-3 border-b border-black/[0.05] dark:border-white/[0.06] flex justify-between items-center shrink-0">
                            <h2 className="text-[12px] font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                                <span className="w-6 h-6 rounded-full tactile-pill flex items-center justify-center text-neutral-600 dark:text-neutral-300">
                                    <List size={13} />
                                </span>
                                Tasks
                            </h2>
                            <button
                                type="button"
                                onClick={toggleJournal}
                                className="w-7 h-7 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-500 transition-colors cursor-pointer"
                                title="Collapse Tasks"
                                aria-label="Collapse Tasks"
                            >
                                <PanelLeft size={15} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-hidden p-3.5">
                            {tasks}
                        </div>
                    </div>
                )}
            </div>

            {/* Middle Column: Daily Notes & Topics */}
            <div className="h-full overflow-hidden bg-transparent transition-all duration-300 flex-1 min-w-0">
                {dailies}
            </div>

            {/* Right Column: Routines */}
            <div className={cn(
                "h-full overflow-hidden bg-transparent transition-all duration-300 shrink-0",
                isRoutineCollapsed ? "w-[50px]" : "w-[28%] min-w-[290px]"
            )}>
                {isRoutineCollapsed ? (
                    <CollapsedBar label="ROUTINE" onClick={toggleRoutine} side="right" />
                ) : (
                    <div className="h-full flex flex-col rounded-[22px] tactile-panel overflow-hidden">
                        <div className="px-4 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06] flex justify-between items-center shrink-0">
                            <button
                                type="button"
                                onClick={toggleRoutine}
                                className="w-7 h-7 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-neutral-500 transition-colors cursor-pointer"
                                title="Collapse Routine"
                                aria-label="Collapse Routine"
                            >
                                <PanelRight size={15} />
                            </button>
                            <h2 className="text-[12px] font-semibold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                                <Repeat size={13} className="text-neutral-500" />
                                Routine
                            </h2>
                            <div className="w-7" />
                        </div>
                        <div className="flex-1 overflow-hidden p-3.5">
                            {routines}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function DashboardLayout({
    tasks,
    dailies,
    routines
}: {
    tasks: React.ReactNode;
    dailies: React.ReactNode;
    routines: React.ReactNode;
}) {
    return (
        <DashboardProvider>
            <DashboardGrid tasks={tasks} dailies={dailies} routines={routines} />
        </DashboardProvider>
    );
}
