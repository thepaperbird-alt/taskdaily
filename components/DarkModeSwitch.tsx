'use client';

import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

function applyTheme(stored: string | null) {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = stored === 'dark' || (!stored && prefersDark);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.setAttribute('content', stored === 'dark' || stored === 'light' ? stored : 'light dark');
    }
    if (isDark) {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
    return isDark;
}

export default function DarkModeSwitch() {
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        setIsDark(document.documentElement.classList.contains('dark'));

        const onStorage = (e: StorageEvent) => {
            if (e.key === 'theme') {
                setIsDark(applyTheme(e.newValue));
            }
        };

        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onMediaChange = () => {
            if (!localStorage.getItem('theme')) {
                setIsDark(applyTheme(null));
            }
        };

        window.addEventListener('storage', onStorage);
        media.addEventListener('change', onMediaChange);
        return () => {
            window.removeEventListener('storage', onStorage);
            media.removeEventListener('change', onMediaChange);
        };
    }, []);

    const toggleDarkMode = () => {
        const currentlyDark = document.documentElement.classList.contains('dark');
        const target = currentlyDark ? 'light' : 'dark';
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const matchesSystem = (target === 'dark') === systemDark;

        if (matchesSystem) {
            localStorage.removeItem('theme');
            setIsDark(applyTheme(null));
        } else {
            localStorage.setItem('theme', target);
            setIsDark(applyTheme(target));
        }
    };

    return (
        <button
            type="button"
            onClick={toggleDarkMode}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#e4e4e8] hover:bg-white dark:bg-[#27272d] dark:hover:bg-[#32323a] text-[#1c1c20] dark:text-neutral-200 border border-white/40 dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.16)] transition-all cursor-pointer flex items-center justify-center active:scale-95"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
            {isDark ? <Moon size={16} strokeWidth={1.9} /> : <Sun size={17} strokeWidth={1.9} />}
        </button>
    );
}
