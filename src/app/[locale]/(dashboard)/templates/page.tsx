'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/status-badge';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Trash2, 
  CheckCircle2, 
  MessageSquare,
  Loader2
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

interface Template {
  id: string;
  name: string;
  content: string;
  isActive: boolean;
  createdAt: string;
}

export default function TemplatesPage() {
  const t = useTranslations('Templates');
  const commonT = useTranslations('Common');
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTemplate, setNewTemplate] = useState({ name: '', content: '' });

  const { data: templates, isLoading } = useQuery<Template[]>({
    queryKey: ['templates', search],
    queryFn: () =>
      fetch(`/api/templates?search=${search}`).then((res) => res.json()),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof newTemplate) =>
      fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setIsAddModalOpen(false);
      setNewTemplate({ name: '', content: '' });
    },
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/templates/${id}/activate`, { method: 'POST' }).then((res) =>
        res.json(),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templates'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/templates/${id}`, { method: 'DELETE' }).then((res) =>
        res.json(),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templates'] }),
  });

  const columns: ColumnDef<Template>[] = [
    {
      accessorKey: 'name',
      header: t('name'),
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.getValue('name')}</span>
          <span className="text-xs text-muted-foreground line-clamp-1 max-w-[300px]">
            {row.original.content}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'isActive',
      header: t('status'),
      cell: ({ row }) => (
        <StatusBadge
          status={row.getValue('isActive') ? 'ACTIVE' : 'INACTIVE'}
          label={row.getValue('isActive') ? t('active') : t('inactive')}
        />
      ),
    },
    {
      accessorKey: 'createdAt',
      header: commonT('date') || 'Ngày tạo',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {new Date(row.getValue('createdAt')).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'actions',
      header: t('actions'),
      cell: ({ row }) => {
        const template = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!template.isActive && (
                <DropdownMenuItem
                  onClick={() => activateMutation.mutate(template.id)}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                  {t('activate')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="text-destructive" onClick={() => {
                if(confirm(commonT('confirmDelete') || 'Bạn có chắc chắn muốn xóa?')) {
                  deleteMutation.mutate(template.id);
                }
              }}>
                <Trash2 className="mr-2 h-4 w-4" />
                {t('delete')}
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
          <p className="text-muted-foreground">
            {t('subtitle')}
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> {t('addTemplate')}
        </Button>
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
      </div>

      {isLoading ? (
        <PageLoading />
      ) : templates && templates.length > 0 ? (
        <DataTable columns={columns} data={templates} />
      ) : (
        <div className="flex flex-col items-center justify-center py-20 border rounded-xl bg-muted/10">
          <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">{t('noTemplates') || 'Chưa có mẫu tin nào'}</h3>
          <Button variant="link" onClick={() => setIsAddModalOpen(true)}>{t('addFirst') || 'Thêm mẫu đầu tiên'}</Button>
        </div>
      )}

      {/* Add Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{t('addTemplate')}</DialogTitle>
            <DialogDescription>
              {t('addDescription') || 'Tạo mẫu tin nhắn mới. Khi lưu, mẫu này sẽ tự động được kích hoạt.'}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate(newTemplate);
            }}
          >
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('name')}</label>
                <Input
                  placeholder={t('namePlaceholder') || 'VD: Chào mừng khách hàng mới'}
                  value={newTemplate.name}
                  onChange={(e) =>
                    setNewTemplate({ ...newTemplate, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('content')}</label>
                <textarea
                  className="w-full min-h-[150px] rounded-md border bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder={t('contentPlaceholder', { tag: '{{name}}' })}
                  value={newTemplate.content}
                  onChange={(e) =>
                    setNewTemplate({ ...newTemplate, content: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddModalOpen(false)}
              >
                {commonT('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={!newTemplate.name || !newTemplate.content || createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t('saveAndActivate') || 'Lưu & Kích hoạt'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
