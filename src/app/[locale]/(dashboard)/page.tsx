'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { PageLoading } from '@/components/ui/page-loading';
import {
  Play,
  Pause,
  Settings,
  RefreshCw,
  Users,
  MessageCircle,
  Zap,
  Loader2,
  TrendingUp,
  Activity,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { OperationsChart } from '@/components/dashboard/OperationsChart';
import { AccountHealthChart } from '@/components/dashboard/AccountHealthChart';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { EVENTS } from '@/lib/event-constants';

interface LoopData {
  config: {
    id: string;
    intervalDays: number;
    isActive: boolean;
    lastRunAt: string | null;
    nextRunAt: string | null;
  };
  currentRound: {
    id: string;
    roundNumber: number;
    status: StatusType;
    sentCount: number;
    totalCount: number;
    template: { name: string };
    errorMessage?: string;
    records?: any[];
  } | null;
}

interface DashboardStats {
  totalContacts: number;
  todaySent: number;
  totalConversations: number;
  currentRound: { roundNumber: number; sentCount: number; totalCount: number } | null;
  accountHealth: { total: number; active: number; error: number };
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const t = useTranslations('Dashboard');
  const { locale } = useParams();

  const { data: loopData, isLoading: loopLoading } = useQuery<LoopData>({
    queryKey: ['loop'],
    queryFn: () => fetch('/api/loop').then((r) => r.json()),
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => fetch('/api/reports/stats').then((r) => r.json()),
  });

  // SSE for Realtime Updates
  useEffect(() => {
    const eventSource = new EventSource('/api/events');

    eventSource.addEventListener(EVENTS.ROUND_UPDATED, () => {
      queryClient.invalidateQueries({ queryKey: ['loop'] });
    });

    eventSource.addEventListener(EVENTS.STATS_UPDATED, () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    });

    eventSource.addEventListener(EVENTS.ACCOUNT_STATUS_CHANGED, () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    });

    return () => {
      eventSource.close();
    };
  }, [queryClient]);

  const toggleLoop = useMutation({
    mutationFn: (isActive: boolean) =>
      fetch('/api/loop', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intervalDays: loopData?.config.intervalDays ?? 7,
          isActive,
        }),
      }).then((r) => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['loop'] }),
  });

  const updateInterval = useMutation({
    mutationFn: (intervalDays: number) =>
      fetch('/api/loop', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intervalDays,
          isActive: loopData?.config.isActive ?? false,
        }),
      }).then((r) => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['loop'] }),
  });

  const triggerRound = useMutation({
    mutationFn: () =>
      fetch('/api/loop/start', { method: 'POST' }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loop'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });

  const stopRound = useMutation({
    mutationFn: () =>
      fetch('/api/loop/stop', { method: 'POST' }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loop'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
  });

  if (loopLoading || statsLoading) return <PageLoading />;

  const config = loopData?.config;
  const currentRound = loopData?.currentRound;

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-accent font-semibold mb-1">
            <Activity className="h-4 w-4" />
            <span className="text-xs uppercase tracking-[0.2em]">{t('operationOverview')}</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-primary">{t('title')}</h1>
          <p className="text-muted-foreground mt-1 max-w-md">
            {t('subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
           <Button variant="outline" size="sm" className="rounded-xl border-border/60 hover:bg-muted transition-colors">
              <TrendingUp className="mr-2 h-4 w-4" />
              {t('viewDetailReport')}
           </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t('totalContacts')}
          value={stats?.totalContacts ?? 0}
          icon={<Users className="h-5 w-5" />}
          trend={t('fromLastMonth', { text: '+12%' })}
          trendUp={true}
          color="blue"
        />
        <StatCard
          label={t('todaySent')}
          value={stats?.todaySent ?? 0}
          icon={<Zap className="h-5 w-5" />}
          trend={t('realtime')}
          color="orange"
        />
        <StatCard
          label={t('conversations')}
          value={stats?.totalConversations ?? 0}
          icon={<MessageCircle className="h-5 w-5" />}
          trend={t('fromLastMonth', { text: '+5' })}
          trendUp={true}
          color="green"
        />
        <div className="glass-card p-6 group hover:scale-[1.02] transition-all duration-300">
          <div className="flex items-center justify-between pb-4">
            <h3 className="text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">{t('zaloAccounts')}</h3>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors duration-300">
               <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="flex flex-col gap-3">
             <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">{stats?.accountHealth?.active ?? 0}</span>
                <span className="text-sm text-muted-foreground">{t('active')}</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                   <div 
                      className="h-full bg-indigo-500" 
                      style={{ width: `${(stats?.accountHealth?.active || 0) / (stats?.accountHealth?.total || 1) * 100}%` }}
                   />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">{stats?.accountHealth?.total ?? 0} {t('total')}</span>
             </div>
             {(stats?.accountHealth?.error ?? 0) > 0 && (
                <div className="flex items-center gap-1.5 text-destructive font-medium text-xs mt-1">
                   <AlertCircle className="h-3.5 w-3.5" />
                   <span>{t('accountError', { count: stats?.accountHealth?.error ?? 0 })}</span>
                </div>
             )}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <OperationsChart />
        <AccountHealthChart data={stats?.accountHealth ?? { total: 0, active: 0, error: 0 }} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
         {/* Loop Config & Execution */}
         <div className="lg:col-span-2 space-y-6">
            <div className="glass-card overflow-hidden">
               <div className="px-6 py-5 border-b border-border/40 flex items-center justify-between bg-muted/20">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-lg">
                       <Settings className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                       <h2 className="text-base font-bold leading-none">{t('loopConfig')}</h2>
                       <p className="text-[11px] text-muted-foreground mt-1">{t('manageLoop')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={config?.isActive ? 'destructive' : 'default'}
                      size="sm"
                      className="rounded-xl shadow-sm px-4"
                      onClick={() => toggleLoop.mutate(!config?.isActive)}
                      disabled={toggleLoop.isPending}
                    >
                      {toggleLoop.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : config?.isActive ? (
                        <Pause className="mr-2 h-4 w-4" />
                      ) : (
                        <Play className="mr-2 h-4 w-4" />
                      )}
                      {config?.isActive ? t('autoOff') : t('autoOn')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl bg-background hover:bg-muted border-border/60"
                      onClick={() => triggerRound.mutate()}
                      disabled={triggerRound.isPending || (!!currentRound && currentRound.status === 'RUNNING')}
                    >
                      {triggerRound.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="mr-2 h-4 w-4" />
                      )}
                      {t('runNow')}
                    </Button>
                    {currentRound?.status === 'RUNNING' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="rounded-xl shadow-sm px-4"
                        onClick={() => stopRound.mutate()}
                        disabled={stopRound.isPending}
                      >
                        {stopRound.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Pause className="mr-2 h-4 w-4" />
                        )}
                        {t('stop')}
                      </Button>
                    )}
                  </div>
               </div>

               <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-4">
                     <div>
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">{t('status')}</span>
                        <div className="mt-2">
                           <StatusBadge status={config?.isActive ? 'ACTIVE' : 'INACTIVE'} className="px-3 py-1 rounded-full text-xs" />
                        </div>
                     </div>
                     <div>
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">{t('interval')}</span>
                        <div className="mt-2 flex items-center gap-3">
                           <div className="relative">
                              <Input
                                type="number"
                                className="w-24 h-10 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-accent"
                                defaultValue={config?.intervalDays ?? 7}
                                min={1}
                                onBlur={(e) => {
                                  const val = parseInt(e.target.value);
                                  if (val > 0 && val !== config?.intervalDays) {
                                    updateInterval.mutate(val);
                                  }
                                }}
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">{t('days')}</span>
                           </div>
                           <p className="text-[11px] text-muted-foreground italic leading-tight">{t('receiveInfo', { days: config?.intervalDays ?? 7 })}</p>
                        </div>
                     </div>
                  </div>

                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-muted/10 p-5 rounded-2xl border border-border/40">
                     <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase">{t('lastRun')}</p>
                        <p className="text-sm font-bold text-primary">
                           {config?.lastRunAt
                              ? new Date(config.lastRunAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
                              : t('never')}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-accent mt-1">
                           <ShieldCheck className="h-3 w-3" />
                           <span>{t('safeOperation')}</span>
                        </div>
                     </div>
                     <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase">{t('nextRun')}</p>
                        <p className="text-sm font-bold text-primary">
                           {config?.nextRunAt
                              ? new Date(config.nextRunAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
                              : t('paused')}
                        </p>
                        {config?.isActive && (
                           <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1">
                              <RefreshCw className="h-3 w-3 animate-spin-slow" />
                              <span>{t('autoActivate')}</span>
                           </div>
                        )}
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Current Operation Status */}
         <div className="space-y-6">
            {currentRound ? (
               <div className={cn(
                 "glass-card p-6 border-accent/20",
                 currentRound.status === 'FAILED' ? "bg-destructive/5 border-destructive/20" : "bg-accent/[0.02]"
               )}>
                  <div className="flex items-center justify-between mb-6">
                     <div className="flex items-center gap-2">
                        {currentRound.status === 'RUNNING' && <div className="h-2 w-2 rounded-full bg-accent animate-ping" />}
                        <h2 className="text-base font-bold">{t('roundProgress', { number: currentRound.roundNumber })}</h2>
                     </div>
                     <StatusBadge status={currentRound.status} />
                  </div>
                  
                  <div className="space-y-6">
                     <div>
                        <div className="flex justify-between text-sm mb-2">
                           <span className="text-muted-foreground font-medium">{t('overallProgress')}</span>
                           <span className="font-bold">{Math.round((currentRound.sentCount / (currentRound.totalCount || 1)) * 100)}%</span>
                        </div>
                        <div className="h-3 w-full bg-muted rounded-full overflow-hidden p-0.5 border border-border/30">
                           <div
                              className={cn(
                                "h-full rounded-full transition-all duration-1000 ease-in-out shadow-sm",
                                currentRound.status === 'FAILED' ? "bg-destructive" : "bg-accent"
                              )}
                              style={{ width: `${(currentRound.sentCount / (currentRound.totalCount || 1)) * 100}%` }}
                           />
                        </div>
                        <div className="flex justify-between mt-2 text-[11px] text-muted-foreground">
                           <span>{t('sent')}: <strong>{currentRound.sentCount}</strong></span>
                           <span>{t('total')}: <strong>{currentRound.totalCount}</strong></span>
                        </div>
                     </div>

                     {currentRound.errorMessage && (
                       <div className="p-3 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 text-xs flex gap-2">
                         <AlertCircle className="h-4 w-4 shrink-0" />
                         <span>{currentRound.errorMessage}</span>
                       </div>
                     )}

                     {currentRound.records && currentRound.records.some((r: any) => r.status === 'FAILED') && (
                       <div className="space-y-3 mt-4">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{t('failureDetails')}</p>
                          <div className="max-h-52 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                             {currentRound.records
                               .filter((r: any) => r.status === 'FAILED')
                               .map((record: any) => (
                                 <div key={record.id} className="p-3 bg-muted/30 rounded-xl border border-border/40 text-[11px] group hover:bg-muted/50 transition-colors">
                                    <div className="flex justify-between items-center mb-1">
                                       <span className="font-bold text-primary">{record.phoneContact?.name || record.phoneContact?.phoneNumber}</span>
                                       <span className="text-[9px] font-bold text-destructive uppercase tracking-tighter">FAILED</span>
                                    </div>
                                    <p className="text-muted-foreground leading-tight italic">{record.errorMessage || t('unknownError')}</p>
                                 </div>
                               ))}
                          </div>
                       </div>
                     )}

                     <div className="p-4 bg-background/50 rounded-xl border border-border/40">
                        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2">{t('activeTemplate')}</p>
                        <p className="text-sm font-semibold truncate text-primary">{currentRound.template.name}</p>
                     </div>

                     <Button
                        nativeButton={false}
                        render={<Link href={`/${locale}/reports/${currentRound.id}`} />}
                        className={cn(
                          "w-full rounded-xl shadow-lg h-10 text-xs font-bold",
                          currentRound.status === 'FAILED' ? "bg-destructive hover:bg-destructive/90 shadow-destructive/20" : "bg-primary text-white shadow-primary/20"
                        )}
                     >
                        {t('trackRealtime')}
                     </Button>
                  </div>
               </div>
            ) : (
               <div className="glass-card p-6 flex flex-col items-center justify-center text-center h-full min-h-[300px] border-dashed">
                  <div className="bg-muted p-4 rounded-full mb-4">
                     <Activity className="h-8 w-8 text-muted-foreground/40" />
                  </div>
                  <h3 className="text-base font-bold text-primary">{t('systemWaiting')}</h3>
                  <p className="text-xs text-muted-foreground mt-2 max-w-[200px]">
                     {t('waitingDesc')}
                  </p>
               </div>
            )}
         </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  trend,
  trendUp,
  color = 'blue'
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  color?: 'blue' | 'orange' | 'green';
}) {
  const colorStyles = {
    blue: "bg-blue-500/10 text-blue-500 group-hover:bg-blue-500",
    orange: "bg-orange-500/10 text-orange-500 group-hover:bg-orange-500",
    green: "bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500"
  };

  return (
    <div className="glass-card p-6 group hover:scale-[1.02] transition-all duration-300">
      <div className="flex items-center justify-between pb-4">
        <h3 className="text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">{label}</h3>
        <div className={cn("p-2 rounded-lg group-hover:text-white transition-colors duration-300", colorStyles[color])}>
           {icon}
        </div>
      </div>
      <div className="space-y-1">
         <div className="text-3xl font-bold tracking-tight">{value.toLocaleString()}</div>
         {trend && (
            <div className={cn(
               "flex items-center gap-1 text-[11px] font-medium",
               trendUp ? "text-emerald-500" : "text-muted-foreground"
            )}>
               {trendUp && <ArrowUpRight className="h-3 w-3" />}
               {trend}
            </div>
         )}
      </div>
    </div>
  );
}
