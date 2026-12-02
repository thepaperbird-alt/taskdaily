import AppShell from '@/components/AppShell';

export default function WalletPage() {
  return (
    <AppShell activeTab="wallet" mobileActiveTab="wallet">
      <div className="flex-1 min-h-0 pb-16 md:pb-0 flex flex-col">
        <div className="flex-1 rounded-[22px] tactile-panel overflow-hidden flex flex-col">
          <iframe
            src="https://expense-track-theta-one.vercel.app/"
            className="w-full h-full border-none flex-1 bg-white dark:bg-neutral-950"
            title="Expense Daily"
            allow="payment; camera; microphone; clipboard-read; clipboard-write; geolocation"
          />
        </div>
      </div>
    </AppShell>
  );
}
