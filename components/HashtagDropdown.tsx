export default function HashtagDropdown({
    isOpen,
    tags,
    selectedIndex,
    onSelect
}: {
    isOpen: boolean;
    tags: { id: string; name: string }[];
    selectedIndex: number;
    onSelect: (tag: string) => void;
}) {
    if (!isOpen || tags.length === 0) return null;

    return (
        <div className="absolute z-50 left-5 bottom-5 w-52 tactile-panel rounded-[18px] shadow-xl p-1.5 max-h-48 overflow-y-auto">
            {tags.map((tag, index) => (
                <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelect(tag.name)}
                    className={`w-full text-left px-3 py-1.5 rounded-full text-xs transition-colors font-mono cursor-pointer ${index === selectedIndex
                        ? "bg-neutral-900 text-white dark:bg-[#f4fe4c] dark:text-black font-semibold"
                        : "text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10"
                        }`}
                >
                    #{tag.name}
                </button>
            ))}
        </div>
    );
}
