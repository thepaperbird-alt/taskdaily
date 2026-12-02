import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function stringToColor(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    const hue = Math.abs(hash % 360);
    return `hsl(${hue}, 70%, 35%)`;
}

export function stringToBgColor(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash % 360);
    return `hsl(${hue}, 75%, var(--task-bg-lightness, 85%))`;
}

const TAG_PILL_PALETTES = [
    "bg-[#F1FF3C] text-[#1D2205] border-[#DCEB2A] dark:bg-[#494F14] dark:text-[#F3FF66] dark:border-[#666F1D]",
    "bg-[#CDE5FF] text-[#112A46] border-[#B4D6FC] dark:bg-[#19304D] dark:text-[#96C8FF] dark:border-[#264770]",
    "bg-[#DFB6FF] text-[#2B1045] border-[#CE9DF7] dark:bg-[#3A1E54] dark:text-[#E2BFFF] dark:border-[#532B78]",
    "bg-[#C8F7DC] text-[#0D3320] border-[#AEECCB] dark:bg-[#143B27] dark:text-[#8EF0BA] dark:border-[#1E5639]",
    "bg-[#FFD8C2] text-[#401807] border-[#F8C2A5] dark:bg-[#4B2313] dark:text-[#FFB896] dark:border-[#6C331D]",
    "bg-[#FFD4E5] text-[#430D24] border-[#F6B9D1] dark:bg-[#4B182E] dark:text-[#FFA8CC] dark:border-[#6D2443]",
    "bg-[#C7F2F7] text-[#0B3238] border-[#ADE6ED] dark:bg-[#143B41] dark:text-[#8EE7F2] dark:border-[#1E5760]",
];

export function getTagPillClass(name: string): string {
    const clean = name.toLowerCase().replace(/^#/, '');
    if (clean === 'family') return TAG_PILL_PALETTES[0];
    if (clean === 'gadgets') return TAG_PILL_PALETTES[1];
    if (clean === 'wiztoonz') return TAG_PILL_PALETTES[2];

    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
        hash = clean.charCodeAt(i) + ((hash << 5) - hash);
    }
    return TAG_PILL_PALETTES[Math.abs(hash) % TAG_PILL_PALETTES.length];
}
