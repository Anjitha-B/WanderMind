import type { Status } from '../types/models';

interface StatusMessageProps {
  status: Status | null;
  className?: string;
}

const STYLES: Record<Status['type'], string> = {
  success: 'bg-success-soft text-success border border-success/30',
  error: 'bg-danger-soft text-danger border border-danger/30',
};

/** An inline success or error message, announced to screen readers. */
export default function StatusMessage({ status, className = '' }: StatusMessageProps) {
  if (!status) return null;
  return (
    <div
      role={status.type === 'error' ? 'alert' : 'status'}
      className={`p-3 rounded-control text-sm font-medium ${STYLES[status.type]} ${className}`}
    >
      {status.text}
    </div>
  );
}
