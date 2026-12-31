/**
 * Floating "Talk to Caesar" shortcut.
 *
 * Caesar is Mahesh's Muse agent. Muse has no public chat API to embed,
 * so this opens his TaskDaily side chat with Caesar
 * (muse.ai/thread/d21cc6d5-0059-4c66-a632-5e5541295289) in a new tab.
 *
 * Rendered from AppShell, so it appears on the authenticated app pages
 * (Tasks/Journal/Routines, Lists, Thoughts, Wallet) and not on /login.
 * On mobile it sits above the fixed bottom MobileNav pill
 * (bottom-3 + ~56px nav height); on desktop it uses a normal margin.
 */
export default function CaesarChatButton() {
    return (
        <a
            href="https://muse.ai/thread/d21cc6d5-0059-4c66-a632-5e5541295289"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Talk to Caesar"
            title="Talk to Caesar"
            className="group fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:right-6 md:bottom-6 z-40 flex items-center gap-1.5 rounded-full bg-[#f4f4f7]/95 dark:bg-[#25252b]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.22)] pl-1.5 pr-3.5 py-1.5 transition-transform hover:scale-[1.03] active:scale-95"
        >
            <img
                src="/caesar-icon.svg"
                alt=""
                width={44}
                height={44}
                className="h-11 w-11 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            />
            <span className="text-[11px] font-semibold tracking-tight text-[#141416] dark:text-white whitespace-nowrap">
                Talk to Caesar
            </span>
        </a>
    );
}
