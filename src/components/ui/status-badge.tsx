'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

export type StatusType = 
  | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED' // templates, users
  | 'UNKNOWN' | 'FOUND' | 'NOT_FOUND' | 'ERROR' // zalo status
  | 'RUNNING' | 'COMPLETED' | 'STOPPED' | 'FAILED' | 'PAUSED' // send_rounds
  | 'PENDING' | 'CHECKING' | 'ZALO_NOT_FOUND' | 'NO_ZALO' | 'QUEUED' | 'SENDING' | 'SENT' | 'SEND_FAILED' | 'REPLIED' // recipients
  | 'SUCCESS' | 'DRAFT' // send logs, templates
  | 'NEW_REPLY' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'CLOSED' // conversations
  | 'NEED_LOGIN' | 'RATE_LIMITED'; // accounts

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
  label?: string;
}

const statusConfig: Record<StatusType, { className: string }> = {
  ACTIVE: { className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  INACTIVE: { className: 'bg-slate-500/10 text-slate-600 border-slate-500/20' },
  ARCHIVED: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  
  UNKNOWN: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  FOUND: { className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  NOT_FOUND: { className: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
  ERROR: { className: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
  
  DRAFT: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  RUNNING: { className: 'bg-blue-500/10 text-blue-600 border-blue-500/20 shadow-[0_0_12px_rgba(59,130,246,0.2)]' },
  PAUSED: { className: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  COMPLETED: { className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  STOPPED: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  FAILED: { className: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
  
  PENDING: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  CHECKING: { className: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  ZALO_NOT_FOUND: { className: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  NO_ZALO: { className: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  QUEUED: { className: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  SENDING: { className: 'bg-blue-500/10 text-blue-600 border-blue-500/20 shadow-[0_0_8px_rgba(59,130,246,0.15)]' },
  SENT: { className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  SEND_FAILED: { className: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
  REPLIED: { className: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 font-bold' },
  
  SUCCESS: { className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  
  NEW_REPLY: { className: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 font-bold shadow-[0_0_12px_rgba(99,102,241,0.2)]' },
  ASSIGNED: { className: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  IN_PROGRESS: { className: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  WAITING_CUSTOMER: { className: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  CLOSED: { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
  
  NEED_LOGIN: { className: 'bg-rose-500/10 text-rose-600 border-rose-500/20 font-bold animate-pulse' },
  RATE_LIMITED: { className: 'bg-amber-500/10 text-amber-600 border-amber-500/20 shadow-[0_0_8px_rgba(245,158,11,0.2)]' },
};

export function StatusBadge({ status, className, label }: StatusBadgeProps) {
  const t = useTranslations('Status');
  const config = statusConfig[status] || { className: 'bg-slate-500/10 text-slate-500 border-slate-500/20' };
  const displayLabel = label || t(status) || status;
  
  return (
    <Badge 
      variant="outline" 
      className={cn('px-2.5 py-0.5 rounded-full border font-semibold text-[10px] uppercase tracking-wider whitespace-nowrap transition-all duration-300', config.className, className)}
    >
      {displayLabel}
    </Badge>
  );
}
