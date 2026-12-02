import Link from 'next/link';
import { cn } from '@/lib/utils';
import ClockWidget from './ClockWidget';
import CalendarWidget from './CalendarWidget';
import DarkModeSwitch from './DarkModeSwitch';
import { Notebook, List, MessageCircle, Wallet } from 'lucide-react';

interface HeaderProps {
  activeTab: 'tasks' | 'watchlist' | 'thoughts' | 'wallet';
  children?: React.ReactNode;
}

export function TaskDailyLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <svg
        width="30"
        height="26"
        viewBox="0 0 34 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Yellow accent circle behind the top-right corner of the right bracket */}
        <circle cx="24" cy="8.5" r="7" fill="#FFDF2B" />
        {/* Left bracket [ */}
        <path
          d="M11 6.5H6V24.5H11"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Right bracket ] */}
        <path
          d="M21 6.5H26V24.5H21"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="text-[17px] md:text-[18px] font-bold tracking-[-0.04em] text-[#141416] dark:text-neutral-100 leading-none">
        taskdaily
      </span>
    </div>
  );
}

export default function Header({ activeTab, children }: HeaderProps) {
  const navItems = [
    { id: 'tasks', label: 'Journal', href: '/', icon: Notebook },
    { id: 'watchlist', label: 'Lists', href: '/watchlist', icon: List },
    { id: 'thoughts', label: 'Thoughts', href: '/thoughts', icon: MessageCircle },
    { id: 'wallet', label: 'Wallet', href: '/wallet', icon: Wallet },
  ] as const;

  return (
    <header className="h-[52px] md:h-[58px] shrink-0 flex items-end justify-between relative z-20 gap-2">
      {/* Left: Folder Tab + Smooth S-Curve */}
      <div className="flex items-stretch h-full shrink-0">
        <Link
          href="/"
          className="h-full bg-[var(--shell-bg)] rounded-tl-[24px] pl-4 sm:pl-6 md:pl-7 pr-2 sm:pr-4 flex items-center text-[#141416] dark:text-neutral-100 transition-colors"
          aria-label="TaskDaily Home"
        >
          <TaskDailyLogo />
        </Link>
        <svg
          viewBox="0 0 54 58"
          className="h-full w-[42px] md:w-[54px] shrink-0 -ml-[1px] block pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0 0 C 26 0, 26 58, 54 58 L 0 58 Z"
            fill="var(--shell-bg)"
          />
        </svg>
      </div>

      {/* Center: Tactile Navigation Pills */}
      <nav
        aria-label="Main navigation"
        className="hidden md:flex items-center gap-2 lg:gap-2.5 pb-2.5 px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "h-9 px-3.5 lg:px-4 rounded-full flex items-center gap-2 text-[12px] transition-all duration-200 whitespace-nowrap",
                isActive
                  ? "bg-white text-[#141416] font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.18)] border border-white dark:bg-[#35353d] dark:text-white dark:border-white/15"
                  : "bg-[#dcdce1]/95 hover:bg-white text-[#27272c] font-medium border border-white/30 shadow-[0_2px_6px_rgba(0,0,0,0.12)] dark:bg-[#25252b] dark:hover:bg-[#303038] dark:text-neutral-300 dark:border-white/10"
              )}
            >
              <Icon size={15} strokeWidth={isActive ? 2.1 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right: Theme Switch, Calendar Events & Clock Pill */}
      <div className="flex items-center gap-2 pb-2 md:pb-2.5 pr-0.5 shrink-0">
        <DarkModeSwitch />
        <CalendarWidget />
        {children || <ClockWidget />}
      </div>
    </header>
  );
}
