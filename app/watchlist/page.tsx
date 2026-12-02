import AppShell from '@/components/AppShell';
import { getWatchlist } from '@/actions/watchlist';
import WatchlistClient from '@/components/WatchlistClient';

export default async function WatchlistPage() {
  const initialMedia = await getWatchlist();

  return (
    <AppShell activeTab="watchlist" mobileActiveTab="watchlist">
      <WatchlistClient initialMedia={initialMedia} />
    </AppShell>
  );
}
