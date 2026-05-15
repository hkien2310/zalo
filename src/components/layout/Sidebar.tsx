'use client';

import { Link } from '@/i18n/routing';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Smartphone,
  MessageCircle,
  BarChart3,
  Zap,
} from 'lucide-react';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  return (
    <aside className={cn("w-64 h-screen sticky top-0 bg-white border-r border-border hidden lg:flex flex-col shrink-0 z-40", className)}>
      <SidebarContent />
    </aside>
  );
}

export function SidebarContent() {
  const pathname = usePathname();
  const t = useTranslations('Sidebar');

  const navItems = [
    { name: t('dashboard'), href: '/', icon: LayoutDashboard },
    { name: t('templates'), href: '/templates', icon: MessageSquare },
    { name: t('contacts'), href: '/contacts', icon: Users },
    { name: t('conversations'), href: '/conversations', icon: MessageCircle },
    { name: t('accounts'), href: '/zalo-accounts', icon: Smartphone },
    { name: t('reports'), href: '/reports', icon: BarChart3 },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex h-16 items-center px-6 mb-2">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-accent p-2 rounded-xl group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-accent/20">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">
            AutoCS
          </span>
        </Link>
      </div>
      
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-8">
        <div>
          <h2 className="px-2 mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
            {t('mainMenu')}
          </h2>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const currentPath = pathname.replace(/^\/(vi|en)/, '') || '/';
              const isActive = currentPath === item.href || (item.href !== '/' && currentPath.startsWith(item.href));
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive 
                      ? 'bg-accent text-white shadow-md shadow-accent/25' 
                      : 'text-muted-foreground hover:bg-muted hover:text-primary'
                  )}
                >
                  <item.icon className={cn(
                    "h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110",
                    isActive ? "text-white" : "text-muted-foreground group-hover:text-primary"
                  )} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-8 mt-auto border-t border-border/40">
           <div className="rounded-2xl bg-primary/5 p-4 border border-primary/10">
              <p className="text-xs font-medium text-primary mb-1">{t('needSupport')}</p>
              <p className="text-[11px] text-muted-foreground mb-3">{t('supportDesc')}</p>
              <button className="w-full py-2 px-3 bg-white text-[11px] font-semibold rounded-lg border border-border hover:bg-muted transition-colors">
                {t('sendRequest')}
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}
