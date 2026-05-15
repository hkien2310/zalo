'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-4 text-center">
      <h2 className="text-2xl font-bold tracking-tight text-destructive">Đã có lỗi xảy ra!</h2>
      <p className="mt-2 text-muted-foreground max-w-md">
        Hệ thống gặp sự cố không mong muốn. Vui lòng thử lại hoặc liên hệ quản trị viên nếu lỗi tiếp tục xảy ra.
      </p>
      <div className="mt-6 flex gap-4">
        <Button onClick={() => reset()} variant="default">
          Thử lại
        </Button>
        <Button onClick={() => (window.location.href = '/')} variant="outline">
          Về trang chủ
        </Button>
      </div>
    </div>
  );
}
