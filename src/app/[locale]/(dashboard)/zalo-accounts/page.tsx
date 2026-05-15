'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { 
  Plus, 
  MoreHorizontal, 
  Trash2, 
  Key,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ColumnDef } from '@tanstack/react-table';
import { PageLoading } from '@/components/ui/page-loading';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface ZaloAccount {
  id: string;
  name: string;
  phoneNumber: string;
  status: string;
  dailyLimit: number;
  sentToday: number;
  lastSendAt: string | null;
}

export default function ZaloAccountsPage() {
  const t = useTranslations('ZaloAccounts');
  const commonT = useTranslations('Common');
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    cookie: '',
    imei: '',
    userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : '',
  });

  const { data: accounts, isLoading } = useQuery<ZaloAccount[]>({
    queryKey: ['zalo-accounts'],
    queryFn: () => fetch('/api/zalo-accounts').then((res) => res.json()),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) =>
      fetch('/api/zalo-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          phoneNumber: data.phoneNumber,
          credentials: {
            cookie: data.cookie,
            imei: data.imei,
            userAgent: data.userAgent,
          }
        }),
      }).then((res) => {
        if (!res.ok) throw new Error('Failed to create account');
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['zalo-accounts'] });
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        phoneNumber: '',
        cookie: '',
        imei: '',
        userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : '',
      });
    },
  });

  const enableMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/zalo-accounts/${id}/enable`, {
        method: 'POST',
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['zalo-accounts'] }),
  });

  const disableMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/zalo-accounts/${id}/disable`, {
        method: 'POST',
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['zalo-accounts'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/zalo-accounts/${id}`, {
        method: 'DELETE',
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['zalo-accounts'] }),
  });

  const columns: ColumnDef<ZaloAccount>[] = [
    {
      accessorKey: 'name',
      header: t('name'),
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.getValue('name')}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.phoneNumber}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => {
        const status = row.getValue('status') as StatusType;
        let label = status as string;
        if (status === 'ACTIVE') label = t('active');
        if (status === 'INACTIVE') label = t('inactive');
        if (status === 'ERROR') label = t('error');
        if (status === 'NEED_LOGIN') label = t('needLogin');
        
        return <StatusBadge status={status} label={label} />;
      },
    },
    {
      accessorKey: 'sentToday',
      header: t('todaySent'),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-bold">{row.getValue('sentToday')}</span>
          <span className="text-muted-foreground text-xs">/ {row.original.dailyLimit}</span>
        </div>
      ),
    },
    {
      id: 'actions',
      header: t('actions'),
      cell: ({ row }) => {
        const account = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {account.status !== 'ACTIVE' ? (
                <DropdownMenuItem onClick={() => enableMutation.mutate(account.id)}>
                  {t('enable')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => disableMutation.mutate(account.id)}>
                  {t('disable')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem>
                <Key className="mr-2 h-4 w-4" /> {t('updateSession')}
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="text-destructive"
                onClick={() => {
                  if (confirm(commonT('confirmDelete') || 'Are you sure?')) {
                    deleteMutation.mutate(account.id);
                  }
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> {t('delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> {t('addAccount')}
        </Button>
      </div>

      {isLoading ? (
        <PageLoading />
      ) : (
        <DataTable columns={columns} data={accounts ?? []} />
      )}

      {/* Add Account Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t('addAccount')}</DialogTitle>
            <DialogDescription>
              {t('addAccountDescription')}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate(formData);
            }}
          >
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="name" className="text-right text-sm font-medium">{t('name')}</label>
                <Input
                  id="name"
                  className="col-span-3"
                  placeholder={t('namePlaceholder')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="phone" className="text-right text-sm font-medium">{t('phone')}</label>
                <Input
                  id="phone"
                  className="col-span-3"
                  placeholder={t('phonePlaceholder')}
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <label htmlFor="cookie" className="text-right pt-2 text-sm font-medium">{t('cookie')}</label>
                <Textarea
                  id="cookie"
                  className="col-span-3 min-h-[100px]"
                  placeholder={t('cookiePlaceholder')}
                  value={formData.cookie}
                  onChange={(e) => setFormData({ ...formData, cookie: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="imei" className="text-right text-sm font-medium">{t('imei')}</label>
                <Input
                  id="imei"
                  className="col-span-3"
                  placeholder={t('imeiPlaceholder')}
                  value={formData.imei}
                  onChange={(e) => setFormData({ ...formData, imei: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <label htmlFor="ua" className="text-right pt-2 text-sm font-medium">{t('userAgent')}</label>
                <Textarea
                  id="ua"
                  className="col-span-3 text-xs"
                  placeholder={t('userAgentPlaceholder')}
                  value={formData.userAgent}
                  onChange={(e) => setFormData({ ...formData, userAgent: e.target.value })}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
                {commonT('cancel')}
              </Button>
              <Button 
                type="submit"
                disabled={createMutation.isPending || !formData.name || !formData.phoneNumber || !formData.cookie || !formData.imei}
              >
                {createMutation.isPending ? commonT('loading') : commonT('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
