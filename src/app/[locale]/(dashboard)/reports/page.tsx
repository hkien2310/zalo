'use client';

import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { BarChart3, TrendingUp, MessageCircle, ExternalLink } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { PageLoading } from '@/components/ui/page-loading';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface RoundReport {
  id: string;
  roundNumber: number;
  status: string;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  repliedCount: number;
  startedAt: string;
  template: { name: string };
}

interface TemplateReport {
  templateName: string;
  totalSent: number;
  totalReplied: number;
  roundsUsed: number;
  replyRate: number;
}

export default function ReportsPage() {
  const t = useTranslations('Reports');
  const { locale } = useParams();
  const { data: roundReport, isLoading: roundLoading } = useQuery<RoundReport[]>({
    queryKey: ['round-report'],
    queryFn: () => fetch('/api/reports/rounds').then((r) => r.json()),
  });

  const { data: templateReport, isLoading: templateLoading } = useQuery<
    TemplateReport[]
  >({
    queryKey: ['template-report'],
    queryFn: () => fetch('/api/reports/templates').then((r) => r.json()),
  });

  const roundColumns: ColumnDef<RoundReport>[] = [
    {
      accessorKey: 'roundNumber',
      header: t('loopNumber'),
      cell: ({ row }) => (
        <Link 
          href={`/${locale}/reports/${row.original.id}`}
          className="font-bold text-accent hover:underline flex items-center gap-1"
        >
          #{row.getValue('roundNumber')}
          <ExternalLink className="h-3 w-3" />
        </Link>
      ),
    },
    {
      accessorKey: 'template.name',
      header: t('template'),
      cell: ({ row }) => (
        <span className="text-sm">{row.original.template.name}</span>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => (
        <StatusBadge status={row.getValue('status') as StatusType} />
      ),
    },
    { accessorKey: 'totalCount', header: t('totalContacts') },
    { accessorKey: 'sentCount', header: t('sent') },
    {
      header: t('replyRate'),
      cell: ({ row }) => {
        const { repliedCount, sentCount } = row.original;
        const rate =
          sentCount > 0 ? Math.round((repliedCount / sentCount) * 100) : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500"
                style={{ width: `${rate}%` }}
              />
            </div>
            <span className="text-xs font-bold">{rate}%</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'startedAt',
      header: t('date'),
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.getValue('startedAt')).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const templateColumns: ColumnDef<TemplateReport>[] = [
    {
      accessorKey: 'templateName',
      header: t('template'),
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue('templateName')}</span>
      ),
    },
    { accessorKey: 'roundsUsed', header: t('roundsUsed') },
    { accessorKey: 'totalSent', header: t('sent') },
    { accessorKey: 'totalReplied', header: t('totalReplied') },
    {
      accessorKey: 'replyRate',
      header: t('replyRate'),
      cell: ({ row }) => {
        const rate = row.getValue('replyRate') as number;
        return (
          <div className="flex items-center gap-2">
            <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500"
                style={{ width: `${rate}%` }}
              />
            </div>
            <span className="text-xs font-bold">{rate}%</span>
          </div>
        );
      },
    },
  ];

  // Summary stats
  const totalSent =
    roundReport?.reduce((acc, r) => acc + r.sentCount, 0) ?? 0;
  const totalReplied =
    roundReport?.reduce((acc, r) => acc + r.repliedCount, 0) ?? 0;
  const avgReplyRate =
    totalSent > 0 ? Math.round((totalReplied / totalSent) * 100) : 0;

  return (
    <div className="flex flex-col gap-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground">
          {t('subtitle')}
        </p>
      </div>

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-medium">{t('totalSent')}</h3>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold">{totalSent.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-medium">{t('totalReplied')}</h3>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold">
            {totalReplied.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-medium">{t('avgReplyRate')}</h3>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {avgReplyRate}%
          </div>
        </div>
      </div>

      {/* Round Report */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          {t('byLoop')}
        </h2>
        {roundLoading ? (
          <PageLoading />
        ) : (
          <DataTable columns={roundColumns} data={roundReport ?? []} />
        )}
      </div>

      {/* Template Report */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          {t('byTemplate')}
        </h2>
        {templateLoading ? (
          <PageLoading />
        ) : (
          <DataTable columns={templateColumns} data={templateReport ?? []} />
        )}
      </div>
    </div>
  );
}
