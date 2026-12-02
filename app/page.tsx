import TaskList from '@/components/TaskList';
import DailyColumn from '@/components/DailyColumn';
import RoutineColumn from '@/components/RoutineColumn';
import AppShell from '@/components/AppShell';
import DashboardLayout from '@/components/DashboardLayout';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; week?: string; tags?: string; date?: string }>;
}) {
  const resolvedParams = await searchParams;
  const tab = resolvedParams.tab || 'dailies';
  const dateStr = resolvedParams.date;
  const tagsFilter = resolvedParams.tags ? resolvedParams.tags.split(',') : undefined;

  return (
    <AppShell activeTab="tasks" mobileActiveTab={tab}>
      {/* Desktop 3-Column Workspace */}
      <DashboardLayout
        tasks={
          <div className="h-full overflow-hidden">
            <TaskList filterTags={tagsFilter} />
          </div>
        }
        dailies={<DailyColumn dateStr={dateStr} filterTags={tagsFilter} />}
        routines={<RoutineColumn />}
      />

      {/* Mobile View */}
      <div className="md:hidden flex-1 pb-16 flex flex-col min-h-0 overflow-hidden">
        {tab === 'tasks' && (
          <div className="h-full rounded-[22px] tactile-panel p-4 overflow-hidden">
            <TaskList filterTags={tagsFilter} />
          </div>
        )}
        {tab === 'dailies' && (
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            <DailyColumn dateStr={dateStr} filterTags={tagsFilter} />
          </div>
        )}
        {tab === 'routines' && (
          <div className="h-full rounded-[22px] tactile-panel p-4 overflow-hidden">
            <RoutineColumn />
          </div>
        )}
      </div>
    </AppShell>
  );
}
