'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Search,
  Upload,
  MoreHorizontal,
  UserPlus,
  Ban,
  Trash2,
  Phone,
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

interface Contact {
  id: string;
  phoneNumber: string;
  name: string | null;
  source: string | null;
  zaloStatus: StatusType;
  isBlacklisted: boolean;
  createdAt: string;
  sendRecords?: {
    status: StatusType;
    sentAt: string | null;
    errorMessage: string | null;
  }[];
}

export default function ContactsPage() {
  const t = useTranslations('Contacts');
  const commonT = useTranslations('Common');
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roundFilter, setRoundFilter] = useState<'all' | 'sent' | 'unsent'>('all');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    message: string;
    stats: {
      total: number;
      invalid: number;
      duplicateInCsv: number;
      valid: number;
      inserted: number;
      alreadyInDb: number;
    };
  } | null>(null);

  const { data: loopData } = useQuery<{ currentRound: { id: string } | null }>({
    queryKey: ['loop'],
    queryFn: () => fetch('/api/loop').then((r) => r.json()),
  });

  const { data: contactsData, isLoading } = useQuery<{ data: Contact[]; total: number }>({
    queryKey: ['contacts', search, roundFilter, loopData?.currentRound?.id],
    queryFn: () => {
      let url = `/api/contacts?search=${search}`;
      if (roundFilter !== 'all' && loopData?.currentRound?.id) {
        url += `&roundId=${loopData.currentRound.id}&roundFilter=${roundFilter}`;
      }
      return fetch(url).then((res) => res.json());
    },
  });

  const contacts = contactsData?.data ?? [];

  const blacklistMutation = useMutation({
    mutationFn: ({ id, blacklist }: { id: string; blacklist: boolean }) =>
      fetch(`/api/contacts/${id}/blacklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBlacklisted: blacklist }),
      }).then((res) => res.json()),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contacts'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/contacts/${id}`, {
        method: 'DELETE',
      }).then((res) => res.json()),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contacts'] }),
  });

  const columns: ColumnDef<Contact>[] = [
    {
      accessorKey: 'phoneNumber',
      header: t('phone'),
      cell: ({ row }) => (
        <div className="flex items-center gap-2 font-medium">
          <Phone className="h-3 w-3 text-muted-foreground" />
          {row.getValue('phoneNumber')}
        </div>
      ),
    },
    {
      accessorKey: 'name',
      header: t('name'),
      cell: ({ row }) =>
        row.getValue('name') || (
          <span className="text-muted-foreground">N/A</span>
        ),
    },
    {
      accessorKey: 'zaloStatus',
      header: t('zaloStatus'),
      cell: ({ row }) => (
        <StatusBadge status={row.original.zaloStatus} />
      ),
    },
    {
      id: 'loopStatus',
      header: t('loopStatus'),
      cell: ({ row }) => {
        const record = row.original.sendRecords?.[0];
        if (!record) return <span className="text-xs text-muted-foreground italic">N/A</span>;
        
        return (
          <div className="flex flex-col gap-0.5">
            <StatusBadge status={record.status} />
            {record.errorMessage && (
              <span className="text-[10px] text-destructive truncate max-w-[150px]" title={record.errorMessage}>
                {record.errorMessage}
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'isBlacklisted',
      header: t('status'),
      cell: ({ row }) =>
        row.original.isBlacklisted ? (
          <StatusBadge status="ERROR" label={t('blacklisted')} />
        ) : (
          <StatusBadge status="ACTIVE" label={t('normal')} />
        ),
    },
    {
      id: 'actions',
      header: t('actions'),
      cell: ({ row }) => {
        const contact = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  blacklistMutation.mutate({
                    id: contact.id,
                    blacklist: !contact.isBlacklisted,
                  })
                }
              >
                <Ban className="mr-2 h-4 w-4" />{' '}
                {contact.isBlacklisted ? t('unblacklist') : t('blacklist')}
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="text-destructive"
                onClick={() => {
                  if (confirm(commonT('confirmDelete') || 'Are you sure?')) {
                    deleteMutation.mutate(contact.id);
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

  const addMutation = useMutation({
    mutationFn: (data: { phoneNumber: string; name?: string }) =>
      fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => {
        if (!res.ok) throw new Error('Failed to add contact');
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      setIsAddModalOpen(false);
    },
    onError: (error: any) => {
      alert(error.message || 'Failed to add contact');
    },
  });

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const phoneNumber = formData.get('phoneNumber') as string;
    const name = formData.get('name') as string;

    if (!phoneNumber) return;

    addMutation.mutate({ phoneNumber, name });
  };

  const handleImport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const file = formData.get('file') as File;
    if (!file) return;

    setImporting(true);
    setImportResult(null);

    const data = new FormData();
    data.append('file', file);

    try {
      const res = await fetch('/api/contacts/import', {
        method: 'POST',
        body: data,
      });

      const result = await res.json();
      
      if (res.ok) {
        setImportResult(result);
        queryClient.invalidateQueries({ queryKey: ['contacts'] });
      } else {
        alert(result.error || 'Import failed');
      }
    } catch {
      alert('An error occurred during import');
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
            <p className="text-muted-foreground">
              {t('subtitle')}
              {contactsData && (
                <span className="ml-1 font-medium">
                  ({contactsData.total} {t('phone').toLowerCase()})
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsImportModalOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" /> {t('importCsv')}
            </Button>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" /> {t('addContact')}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('searchPlaceholder')}
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-lg border border-border/60">
             <Button 
                variant={roundFilter === 'all' ? 'default' : 'ghost'} 
                size="xs" 
                onClick={() => setRoundFilter('all')}
                className="rounded-md"
             >
                {t('filterAll')}
             </Button>
             <Button 
                variant={roundFilter === 'sent' ? 'default' : 'ghost'} 
                size="xs" 
                onClick={() => setRoundFilter('sent')}
                className="rounded-md"
             >
                {t('filterSent')}
             </Button>
             <Button 
                variant={roundFilter === 'unsent' ? 'default' : 'ghost'} 
                size="xs" 
                onClick={() => setRoundFilter('unsent')}
                className="rounded-md"
             >
                {t('filterUnsent')}
             </Button>
          </div>
        </div>

        {isLoading ? (
          <PageLoading />
        ) : contacts.length > 0 ? (
          <DataTable columns={columns} data={contacts} />
        ) : (
          <EmptyState
            title={t('noContacts')}
            description={t('noContactsDesc')}
            icon={Phone}
            action={{
              label: t('importCsv'),
              onClick: () => setIsImportModalOpen(true),
            }}
          />
        )}

        {/* Import Modal */}
        <Dialog open={isImportModalOpen} onOpenChange={(open) => {
          setIsImportModalOpen(open);
          if (!open) setImportResult(null);
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('importTitle')}</DialogTitle>
              <DialogDescription>
                {importResult ? t('importResult') : t('importDesc')}
              </DialogDescription>
            </DialogHeader>

            {importResult ? (
              <div className="py-4 space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/50 rounded-xl">
                    <p className="text-xs text-muted-foreground uppercase font-bold">{t('totalRows')}</p>
                    <p className="text-xl font-bold">{importResult.stats.total}</p>
                  </div>
                  <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
                    <p className="text-xs uppercase font-bold">{t('inserted')}</p>
                    <p className="text-xl font-bold">{importResult.stats.inserted}</p>
                  </div>
                  <div className="p-3 bg-blue-500/10 text-blue-600 rounded-xl">
                    <p className="text-xs uppercase font-bold">{t('alreadyInDb')}</p>
                    <p className="text-xl font-bold">{importResult.stats.alreadyInDb}</p>
                  </div>
                  <div className="p-3 bg-orange-500/10 text-orange-600 rounded-xl">
                    <p className="text-xs uppercase font-bold">{t('duplicateInCsv')}</p>
                    <p className="text-xl font-bold">{importResult.stats.duplicateInCsv}</p>
                  </div>
                </div>
                {importResult.stats.invalid > 0 && (
                  <p className="text-sm text-destructive font-medium">
                    ⚠️ {t('invalidRows', { count: importResult.stats.invalid })}
                  </p>
                )}
                <DialogFooter>
                  <Button onClick={() => setIsImportModalOpen(false)}>{t('close')}</Button>
                </DialogFooter>
              </div>
            ) : (
              <form onSubmit={handleImport} className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t('csvFile')}</label>
                  <Input type="file" name="file" accept=".csv" required disabled={importing} />
                  <p className="text-xs text-muted-foreground">
                    {t('csvFormat')}
                  </p>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsImportModalOpen(false)}
                    disabled={importing}
                  >
                    {t('close')}
                  </Button>
                  <Button type="submit" disabled={importing}>
                    {importing ? t('processing') : t('importTitle')}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* Add Modal */}
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('addContact')}</DialogTitle>
              <DialogDescription>
                {t('addDesc')}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('phone')}</label>
                <Input
                  name="phoneNumber"
                  placeholder={t('phonePlaceholder')}
                  required
                  disabled={addMutation.isPending}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('name')} ({t('filterAll').toLowerCase()})</label>
                <Input name="name" placeholder={t('namePlaceholder')} disabled={addMutation.isPending} />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={addMutation.isPending}
                >
                  {t('close')}
                </Button>
                <Button type="submit" disabled={addMutation.isPending}>
                  {addMutation.isPending ? t('processing') : t('add')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
