import { login } from './actions';
import { TaskDailyLogo } from '@/components/Header';

export default async function LoginPage(props: {
    searchParams: Promise<{ message: string }>
}) {
    const searchParams = await props.searchParams;
    return (
        <main className="min-h-[100dvh] w-full flex items-center justify-center app-backdrop p-4">
            <div className="w-full max-w-md flex flex-col">
                {/* Folder Tab Header */}
                <div className="h-[54px] flex items-end">
                    <div className="h-full bg-[var(--shell-bg)] rounded-tl-[24px] pl-6 pr-3 flex items-center text-[#141416] dark:text-neutral-100">
                        <TaskDailyLogo />
                    </div>
                    <svg
                        viewBox="0 0 50 54"
                        className="h-full w-[50px] shrink-0 -ml-[1px] block pointer-events-none"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M 0 0 C 24 0, 24 54, 50 54 L 0 54 Z"
                            fill="var(--shell-bg)"
                        />
                    </svg>
                </div>

                {/* Folder Body */}
                <div className="bg-[var(--shell-bg)] rounded-tr-[24px] rounded-bl-[24px] rounded-br-[24px] p-4 -mt-[1px] shadow-[0_16px_40px_rgba(0,0,0,0.28)]">
                    <form className="rounded-[20px] tactile-panel p-6 flex flex-col gap-4 text-foreground">
                        <div className="mb-1">
                            <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">Private Access</h1>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">Sign in to open your daily workspace</p>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1" htmlFor="email">
                                Email
                            </label>
                            <input
                                id="email"
                                className="input text-sm font-mono"
                                name="email"
                                type="email"
                                placeholder="your-email@example.com"
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 px-1" htmlFor="password">
                                Password
                            </label>
                            <input
                                id="password"
                                className="input text-sm font-mono"
                                type="password"
                                name="password"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button
                            formAction={login}
                            className="btn btn-primary w-full py-2.5 text-sm font-semibold mt-1"
                        >
                            Enter
                        </button>

                        {searchParams?.message && (
                            <p className="p-3 bg-[var(--note-yellow)] text-[#181816] text-center text-xs font-mono rounded-[14px] border border-[var(--note-yellow-border)]">
                                {searchParams.message}
                            </p>
                        )}
                    </form>
                </div>
            </div>
        </main>
    );
}
