'use client';

import { useState, useRef, useEffect, use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageLoading } from '@/components/ui/page-loading';
import { ArrowLeft, Send, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  senderType: 'CUSTOMER' | 'CS' | 'SYSTEM';
  content: string;
  sentAt: string;
}

interface ConversationDetail {
  id: string;
  phoneContact: {
    phoneNumber: string;
    name: string | null;
  };
  zaloAccount: { name: string; phoneNumber: string } | null;
  messages: Message[];
}

export default function ConversationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading } = useQuery<ConversationDetail>({
    queryKey: ['conversation', id],
    queryFn: () =>
      fetch(`/api/conversations/${id}`).then((res) => res.json()),
    refetchInterval: 5000,
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      fetch(`/api/conversations/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      }).then((res) => res.json()),
    onSuccess: () => {
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['conversation', id] });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages]);

  if (isLoading) return <PageLoading />;
  if (!conversation) return <div>Không tìm thấy hội thoại</div>;

  const handleSend = () => {
    if (!replyText.trim()) return;
    sendMutation.mutate(replyText.trim());
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b">
        <Link href="/conversations">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="font-bold">
            {conversation.phoneContact.name || conversation.phoneContact.phoneNumber}
          </h1>
          <p className="text-xs text-muted-foreground">
            {conversation.phoneContact.phoneNumber}
            {conversation.zaloAccount && (
              <span> · qua {conversation.zaloAccount.name}</span>
            )}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-3">
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex',
              msg.direction === 'OUTBOUND' ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[70%] rounded-lg px-4 py-2 text-sm',
                msg.direction === 'OUTBOUND'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted',
              )}
            >
              {msg.senderType === 'SYSTEM' && (
                <div className="text-[10px] opacity-70 mb-1">Hệ thống</div>
              )}
              {msg.senderType === 'CS' && (
                <div className="text-[10px] opacity-70 mb-1">CS</div>
              )}
              <p className="whitespace-pre-wrap">{msg.content}</p>
              <div
                className={cn(
                  'text-[10px] mt-1',
                  msg.direction === 'OUTBOUND'
                    ? 'text-primary-foreground/70'
                    : 'text-muted-foreground',
                )}
              >
                {new Date(msg.sentAt).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Monitoring Mode Notice */}
      <div className="border-t pt-4 bg-muted/20 p-4 rounded-t-xl">
        <div className="flex items-center gap-3 text-muted-foreground justify-center text-center">
          <Info className="h-4 w-4 opacity-70" />
          <p className="text-xs font-medium italic">
            Chế độ giám sát: Bạn không thể gửi tin nhắn từ đây. Hãy trả lời khách trên thiết bị Zalo.
          </p>
        </div>
      </div>
    </div>
  );
}
