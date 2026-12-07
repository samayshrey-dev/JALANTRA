import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data available', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center">
      <Inbox className="h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-medium text-[#0B1F3A]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-[#64748B]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
