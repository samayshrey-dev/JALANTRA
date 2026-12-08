import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data available', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-[#081529]/60 px-6 py-10 text-center">
      <Inbox className="h-8 w-8 text-[#7E96B5]" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-medium text-[#F4F8FF]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-[#A8BCD6]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
