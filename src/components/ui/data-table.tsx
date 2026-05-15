'use client';

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  pagination?: boolean;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  pagination = true,
}: DataTableProps<TData, TValue>) {
  const t = useTranslations('Common');
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    ...(pagination && { getPaginationRowModel: getPaginationRowModel() }),
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="glass-card overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/30 border-none hover:bg-muted/30">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="font-bold text-primary py-4 px-6 text-[11px] uppercase tracking-wider first:rounded-tl-2xl last:rounded-tr-2xl">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className="transition-all duration-200 border-border/40 hover:bg-muted/30 group"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-4 px-6 text-sm">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3 opacity-40">
                     <Inbox className="h-12 w-12" />
                     <p className="text-sm font-medium">{t('noData') || 'Không tìm thấy dữ liệu nào'}</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && table.getPageCount() > 1 && (
        <div className="flex items-center justify-between px-2 py-2 bg-muted/10 rounded-2xl border border-border/40">
          <div className="text-xs text-muted-foreground font-medium ml-4">
             {t('paginationInfo', { current: table.getState().pagination.pageIndex + 1, total: table.getPageCount() })}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-xl h-9 w-9 p-0"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex gap-1">
               {Array.from({ length: Math.min(table.getPageCount(), 5) }).map((_, i) => (
                  <Button
                    key={i}
                    variant={table.getState().pagination.pageIndex === i ? "default" : "ghost"}
                    size="sm"
                    className={cn(
                       "h-9 w-9 rounded-xl text-xs font-bold transition-all",
                       table.getState().pagination.pageIndex === i ? "bg-accent text-white shadow-md shadow-accent/20" : "text-muted-foreground"
                    )}
                    onClick={() => table.setPageIndex(i)}
                  >
                    {i + 1}
                  </Button>
               ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-xl h-9 w-9 p-0"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
