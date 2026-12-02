import { format } from 'date-fns';
import { getDaily } from '@/actions/dailies';
import { getTags } from '@/actions/tags';
import DailyEditor from './DailyEditor';

export default async function DailyColumn({ dateStr }: { dateStr?: string; filterTags?: string[] }) {
    const currentDate = dateStr ? new Date(dateStr) : new Date();

    const daily = await getDaily(currentDate);
    const allTags = await getTags();

    return (
        <div className="h-full flex flex-col min-h-0">
            <div className="flex-1 overflow-hidden min-h-0">
                <DailyEditor key={format(currentDate, 'yyyy-MM-dd')} daily={daily || undefined} date={currentDate} allTags={allTags} />
            </div>
        </div>
    );
}
