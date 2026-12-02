import AppShell from '@/components/AppShell';
import { getThoughts } from '@/actions/thoughts';
import ThoughtsClient from '@/components/ThoughtsClient';

export default async function ThoughtsPage() {
  const initialThoughts = await getThoughts();

  return (
    <AppShell activeTab="thoughts" mobileActiveTab="thoughts">
      <ThoughtsClient initialThoughts={initialThoughts} />
    </AppShell>
  );
}
