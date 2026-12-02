import Link from 'next/link';
import { List, Calendar, Repeat, Tv, Lightbulb, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MobileNav({ activeTab }: { activeTab: string }) {
    const navItems = [
        { id: 'tasks', label: 'Tasks', icon: List, type: 'searchParams' },
        { id: 'dailies', label: 'Journal', icon: Calendar, type: 'searchParams' },
        { id: 'routines', label: 'Routines', icon: Repeat, type: 'searchParams' },
        { id: 'watchlist', label: 'Lists', icon: Tv, type: 'route', href: '/watchlist' },
        { id: 'thoughts', label: 'Thoughts', icon: Lightbulb, type: 'route', href: '/thoughts' },
        { id: 'wallet', label: 'Wallet', icon: Wallet, type: 'route', href: '/wallet' },
    ];

    return (
        <nav
            aria-label="Mobile navigation"
            className="fixed bottom-3 left-3 right-3 bg-[#f4f4f7]/95 dark:bg-[#25252b]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.22)] md:hidden z-50 px-1.5 py-1"
        >
            <div className="flex justify-around items-center h-12">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                        <Link
                            key={item.id}
                            href={item.type === 'route' ? (item.href as string) : `/?tab=${item.id}`}
                            className={cn(
                                "flex flex-col items-center justify-center flex-1 h-10 rounded-full transition-all gap-0.5",
                                isActive
                                    ? "bg-white dark:bg-[#35353d] text-[#141416] dark:text-white shadow-sm"
                                    : "text-neutral-500 dark:text-neutral-400"
                            )}
                        >
                            <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} />
                            <span className="text-[9px] font-semibold tracking-tight">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
