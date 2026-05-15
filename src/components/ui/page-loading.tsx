import { Loader2 } from "lucide-react";

interface PageLoadingProps {
  text?: string;
}

export function PageLoading({ text = "Đang tải dữ liệu..." }: PageLoadingProps) {
  return (
    <div className="flex w-full items-center gap-3 py-4 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <span className="text-sm font-medium">{text}</span>
    </div>
  );
}
