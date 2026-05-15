export default function Loading() {
  return (
    <div className="w-full">
      <div className="flex items-center gap-3 py-6 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
        <span className="text-sm font-medium">Đang tải dữ liệu...</span>
      </div>
    </div>
  );
}
