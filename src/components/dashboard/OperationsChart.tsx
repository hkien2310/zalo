'use client';

import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslations } from 'next-intl';

export function OperationsChart() {
  const t = useTranslations('Dashboard');
  const { data, isLoading } = useQuery({
    queryKey: ['round-report'],
    queryFn: () => fetch('/api/reports/rounds').then((r) => r.json()),
  });

  if (isLoading) {
    return (
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle className="text-sm font-medium">{t('sendTrend')}</CardTitle>
        </CardHeader>
        <CardContent className="h-[300px] flex items-center justify-center">
           <div className="animate-pulse bg-muted h-full w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  // Format data for chart: Take last 7 rounds
  const chartData = (data || [])
    .slice(0, 7)
    .reverse()
    .map((r: { roundNumber: number; sentCount: number; repliedCount: number }) => ({
      name: `#${r.roundNumber}`,
      sent: r.sentCount,
      replied: r.repliedCount,
    }));

  return (
    <Card className="col-span-2 glass-card border-none shadow-none">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          {t('sendTrend')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.4} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} 
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '12px',
                  fontSize: '12px'
                }} 
              />
              <Legend verticalAlign="top" height={36}/>
              <Line
                type="monotone"
                dataKey="sent"
                name={t('sent')}
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="replied"
                name={t('replied')}
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
