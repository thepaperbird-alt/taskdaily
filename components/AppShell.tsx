import React from 'react';
import Header from './Header';
import MobileNav from './MobileNav';
import CaesarChatButton from './CaesarChatButton';

interface AppShellProps {
  activeTab: 'tasks' | 'watchlist' | 'thoughts' | 'wallet';
  mobileActiveTab?: string;
  children: React.ReactNode;
}

export default function AppShell({
  activeTab,
  mobileActiveTab,
  children,
}: AppShellProps) {
  return (
    <main className="h-[100dvh] w-full flex flex-col overflow-hidden app-backdrop p-2 sm:p-3 md:p-3.5">
      <div className="flex-1 min-h-0 flex flex-col w-full max-w-[1680px] mx-auto relative">
        <Header activeTab={activeTab} />

        {/* Main light-grey folder body */}
        <div className="flex-1 min-h-0 bg-[var(--shell-bg)] rounded-tr-[24px] rounded-bl-[24px] rounded-br-[24px] p-2.5 sm:p-3.5 md:p-4 flex flex-col overflow-hidden relative z-10 -mt-[1px] shadow-[0_12px_36px_rgba(0,0,0,0.22)]">
          {children}
        </div>
      </div>

      <MobileNav activeTab={mobileActiveTab || activeTab} />
      <CaesarChatButton />
    </main>
  );
}
