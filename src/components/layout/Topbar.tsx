'use client';

import { Bell, Menu, Search, User, LogOut, Settings, LifeBuoy } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SidebarContent } from './Sidebar';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

export function Topbar() {
  const t = useTranslations('Topbar');

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b glass px-4 lg:px-8">
      <Sheet>
        <SheetTrigger
          className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), "lg:hidden hover:bg-muted")}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">{t('toggleNavigation')}</span>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 bg-white border-r">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 items-center">
        <div className="hidden md:flex relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
          <input
            type="search"
            placeholder={t('searchPlaceholder')}
            className="w-[280px] lg:w-[320px] bg-muted/30 border-none pl-10 pr-4 py-2 text-sm focus:ring-1 focus:ring-accent/50 focus:bg-white transition-all duration-300 rounded-xl outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="relative hover:bg-muted rounded-xl transition-colors">
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-destructive animate-pulse" />
        </Button>

        <div className="h-8 w-px bg-border/60 mx-1 hidden sm:block" />

        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-3 p-1 rounded-xl hover:bg-muted transition-colors outline-none"
          >
            <Avatar className="h-9 w-9 border border-border shadow-sm">
              <AvatarFallback className="bg-accent/10">
                <User className="h-4.5 w-4.5 text-accent" />
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:flex flex-col items-start leading-none text-left">
                <span className="text-sm font-semibold">Admin</span>
                <span className="text-[11px] text-muted-foreground">{t('admin')}</span>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 p-2 mt-2 rounded-2xl glass shadow-2xl shadow-black/10 border-border/40">
            <DropdownMenuLabel className="px-3 py-2 font-normal">
               <div className="flex flex-col space-y-1">
                  <p className="text-sm font-semibold leading-none">{t('admin')}</p>
                  <p className="text-xs leading-none text-muted-foreground">admin@autocs.com</p>
               </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="my-2 bg-border/40" />
            <DropdownMenuGroup className="space-y-1">
              <DropdownMenuItem className="rounded-xl px-3 py-2 focus:bg-muted cursor-pointer">
                <Settings className="mr-3 h-4 w-4 text-muted-foreground" />
                <span>{t('settings')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="rounded-xl px-3 py-2 focus:bg-muted cursor-pointer">
                <LifeBuoy className="mr-3 h-4 w-4 text-muted-foreground" />
                <span>{t('helpCenter')}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-2 bg-border/40" />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive focus:bg-destructive/10 rounded-xl px-3 py-2 cursor-pointer font-medium"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              <LogOut className="mr-3 h-4 w-4" />
              <span>{t('logout')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
