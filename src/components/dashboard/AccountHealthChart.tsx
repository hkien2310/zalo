'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslations } from 'next-intl';

interface AccountHealthChartProps {
  data: {
    active: number;
    error: number;
    total: number;
  };
}

export function AccountHealthChart({ data }: AccountHealthChartProps) {
  const t = useTranslations('Dashboard');

  const chartData = [
    { name: t('active'), value: data.active, color: '#10b981' },
    { name: t('error'), value: data.error, color: '#ef4444' },
    { name: t('other'), value: Math.max(0, data.total - data.active - data.error), color: '#94a3b8' },
  ].filter(d => d.value > 0);

  return (
    <Card className="glass-card border-none shadow-none">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          {t('accountHealthChart')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '12px',
                  fontSize: '12px'
                }} 
              />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
