'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { DataTable } from '@/components/ui/data-table';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Phone, User, ShieldCheck, AlertCircle, MessageCircle } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { PageLoading } from '@/components/ui/page-loading';
import { useTranslations } from 'next-intl';

interface RoundDetail {
  id: string;
  roundNumber: number;
  status: string;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  repliedCount: number;
  startedAt: string;
  completedAt: string | null;
  template: { name: string; content: string };
  records: {
    id: string;
    status: string;
    errorMessage: string | null;
    sentAt: string | null;
    phoneContact: { phoneNumber: string; name: string | null };
    zaloAccount: { name: string } | null;
  }[];
}

export default function RoundDetailPage() {
  const t = useTranslations('ReportsDetail');
  const { id, locale } = useParams();
  const router = useRouter();

  const { data: round, isLoading } = useQuery<RoundDetail>({
    queryKey: ['round-detail', id],
    queryFn: () => fetch(`/api/loop/rounds/${id}`).then((r) => r.json()),
  });

  if (isLoading) return <PageLoading />;
  if (!round) return <div className="p-8 text-center">{t('notFound')}</div>;

  const columns: ColumnDef<RoundDetail['records'][0]>[] = [
    {
      accessorKey: 'phoneContact.phoneNumber',
      header: t('phone'),
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-bold flex items-center gap-1.5">
            <Phone className="h-3 w-3" />
            {row.original.phoneContact.phoneNumber}
          </span>
          {row.original.phoneContact.name && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <User className="h-2.5 w-2.5" />
              {row.original.phoneContact.name}
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.getValue('status') as StatusType} />,
    },
    {
      accessorKey: 'zaloAccount.name',
      header: t('sendingAccount'),
      cell: ({ row }) => row.original.zaloAccount?.name || '-',
    },
    {
      accessorKey: 'errorMessage',
      header: t('errorDetail'),
      cell: ({ row }) => (
        <span className="text-xs text-destructive font-medium italic">
          {row.getValue('errorMessage') || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'sentAt',
      header: t('time'),
      cell: ({ row }) => 
        row.original.sentAt 
          ? new Date(row.original.sentAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', { timeStyle: 'short', dateStyle: 'short' })
          : '-',
    },
  ];

  const progress = Math.round((round.sentCount / (round.totalCount || 1)) * 100);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('title', { number: round.roundNumber })}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="ml-auto">
          <StatusBadge status={round.status as StatusType} className="px-4 py-1.5 text-sm" />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <StatCard label={t('totalRecipients')} value={round.totalCount} icon={<User className="h-4 w-4" />} />
        <StatCard label={t('sent')} value={round.sentCount} icon={<ShieldCheck className="h-4 w-4" />} color="emerald" />
        <StatCard label={t('failed')} value={round.failedCount} icon={<AlertCircle className="h-4 w-4" />} color="red" />
        <StatCard label={t('replied')} value={round.repliedCount} icon={<MessageCircle className="h-4 w-4" />} color="purple" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">{t('progress')}</h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm font-bold">
                <span>{t('completionRate')}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-4 w-full bg-muted rounded-full overflow-hidden p-0.5 border border-border/30">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                <p>{t('startedAt')}: {new Date(round.startedAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}</p>
                <p>{t('completedAt')}: {round.completedAt ? new Date(round.completedAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US') : t('running')}</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-0 overflow-hidden">
             <div className="px-6 py-4 border-b border-border/40 bg-muted/20">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{t('logs')}</h3>
             </div>
             <DataTable columns={columns} data={round.records} />
          </div>
        </div>

        <div className="space-y-6">
           <div className="glass-card p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">{t('activeTemplate')}</h3>
              <div className="p-4 bg-muted/30 rounded-xl border border-border/40">
                 <p className="text-sm font-bold text-primary mb-2">{round.template.name}</p>
                 <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">{round.template.content}</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color = 'blue' }: { label: string; value: number; icon: React.ReactNode; color?: 'blue' | 'emerald' | 'red' | 'purple' }) {
  const colors = {
    blue: "bg-blue-500/10 text-blue-600",
    emerald: "bg-emerald-500/10 text-emerald-600",
    red: "bg-red-500/10 text-red-600",
    purple: "bg-purple-500/10 text-purple-600"
  };

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${colors[color]}`}>{icon}</div>
        <span className="text-xs font-bold text-muted-foreground uppercase">{label}</span>
      </div>
      <p className="text-2xl font-bold">{value.toLocaleString()}</p>
    </div>
  );
}
