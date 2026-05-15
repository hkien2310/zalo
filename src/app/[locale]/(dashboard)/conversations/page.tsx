'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Search, 
  Send, 
  Loader2, 
  User, 
  MessageCircle,
  Smartphone,
  CheckCheck,
  MoreVertical,
  Filter,
  Info
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';
import { EVENTS } from '@/lib/event-constants';

interface Message {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  senderType: 'CUSTOMER' | 'CS' | 'SYSTEM';
  content: string;
  sentAt: string;
}

interface Conversation {
  id: string;
  phoneContact: {
    phoneNumber: string;
    name: string | null;
  };
  zaloAccount: { name: string } | null;
  lastMessageAt: string;
  messages: Message[];
}

export default function ConversationsPage() {
  const t = useTranslations('Conversations');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Conversations List
  const { data: conversationsData, isLoading: listLoading } = useQuery({
    queryKey: ['conversations', search],
    queryFn: () =>
      fetch(`/api/conversations?search=${search}`).then((res) => res.json()),
    refetchInterval: 10000,
  });

  const conversations: Conversation[] = conversationsData?.data ?? [];

  // SSE for Realtime Updates
  useEffect(() => {
    const eventSource = new EventSource('/api/events');

    eventSource.addEventListener(EVENTS.NEW_MESSAGE, (e: any) => {
      const { conversationId } = JSON.parse(e.data);
      
      // Invalidate current list
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      // If this conversation is currently selected, invalidate it too
      if (selectedId === conversationId) {
        queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
      }
    });

    return () => {
      eventSource.close();
    };
  }, [queryClient, selectedId]);

  // 2. Fetch Selected Conversation Detail
  const { data: selectedConversation, isLoading: detailLoading } = useQuery<Conversation>({
    queryKey: ['conversation', selectedId],
    queryFn: () =>
      fetch(`/api/conversations/${selectedId}`).then((res) => res.json()),
    enabled: !!selectedId,
    refetchInterval: 5000,
  });

  // 3. Send Message Mutation
  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      fetch(`/api/conversations/${selectedId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      }).then((res) => res.json()),
    onSuccess: () => {
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['conversation', selectedId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConversation?.messages]);

  const handleSend = () => {
    if (!replyText.trim() || !selectedId) return;
    sendMutation.mutate(replyText.trim());
  };

  return (
    <div className="flex h-[calc(100vh-140px)] gap-6 animate-in fade-in duration-500">
      {/* LEFT PANE: List */}
      <div className="w-[380px] flex flex-col glass-card overflow-hidden">
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-accent" />
              {t('title')}
            </h2>
            <Button variant="ghost" size="icon" className="rounded-xl hover:bg-muted">
              <Filter className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
            <Input
              placeholder={t('searchPlaceholder')}
              className="pl-10 h-11 bg-muted/30 border-none rounded-xl focus:ring-1 focus:ring-accent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          {listLoading ? (
             Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex gap-3 animate-pulse">
                   <div className="h-12 w-12 rounded-full bg-muted" />
                   <div className="flex-1 space-y-2 py-1">
                      <div className="h-3 w-1/2 bg-muted rounded" />
                      <div className="h-2 w-full bg-muted rounded" />
                   </div>
                </div>
             ))
          ) : conversations.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="bg-muted p-4 rounded-full w-fit mx-auto">
                 <MessageCircle className="h-10 w-10 text-muted-foreground/30" />
              </div>
              <p className="text-sm text-muted-foreground font-medium">{t('noHistory')}</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => setSelectedId(conv.id)}
                className={cn(
                  "p-3 rounded-2xl cursor-pointer transition-all duration-200 group flex items-start gap-3",
                  selectedId === conv.id 
                    ? "bg-accent/10 shadow-sm border border-accent/20" 
                    : "hover:bg-muted/50 border border-transparent"
                )}
              >
                <div className="relative shrink-0">
                  <Avatar className="h-12 w-12 border border-border/50">
                    <AvatarFallback className={cn(
                       "bg-primary/5 text-primary",
                       selectedId === conv.id && "bg-accent/20 text-accent"
                    )}>
                      <User className="h-6 w-6" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute bottom-0 right-0 h-3.5 w-3.5 bg-emerald-500 border-2 border-white rounded-full" />
                </div>
                
                <div className="flex-1 min-w-0 py-0.5">
                  <div className="flex justify-between items-center mb-1">
                    <span className={cn(
                       "font-bold text-sm truncate",
                       selectedId === conv.id ? "text-accent" : "text-primary"
                    )}>
                      {conv.phoneContact.name || conv.phoneContact.phoneNumber}
                    </span>
                    <span className="text-[10px] font-medium text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded-md">
                      {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[13px] text-muted-foreground truncate mb-2">
                    {conv.messages?.[0]?.content || "..."}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary/40 uppercase tracking-tighter">
                    <Smartphone className="h-3 w-3" />
                    <span>{conv.zaloAccount?.name}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RIGHT PANE: Chat */}
      <div className="flex-1 flex flex-col glass-card overflow-hidden relative">
        {!selectedId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-6">
            <div className="h-32 w-32 relative">
               <div className="absolute inset-0 bg-accent/20 rounded-full blur-3xl animate-pulse" />
               <div className="relative h-full w-full rounded-full bg-accent/5 border-2 border-dashed border-accent/20 flex items-center justify-center">
                  <MessageCircle className="h-16 w-16 text-accent opacity-40" />
               </div>
            </div>
            <div className="space-y-2 max-w-sm">
               <h3 className="text-xl font-bold text-primary">{t('readyToReply')}</h3>
               <p className="text-sm text-muted-foreground">{t('noConversation')}</p>
            </div>
          </div>
        ) : detailLoading && !selectedConversation ? (
           <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                 <Loader2 className="h-10 w-10 animate-spin text-accent mx-auto" />
                 <p className="text-sm font-medium text-muted-foreground">{t('loadingHistory')}</p>
              </div>
           </div>
        ) : !selectedConversation ? (
          <div className="flex-1 flex items-center justify-center">
             <div className="text-center text-destructive p-8 glass rounded-2xl">
                <Info className="h-8 w-8 mx-auto mb-2" />
                <p className="font-bold">{t('loadError')}</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => queryClient.invalidateQueries({ queryKey: ['conversation', selectedId] })}>{t('retry')}</Button>
             </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-6 py-4 border-b flex justify-between items-center bg-muted/5">
              <div className="flex items-center gap-4">
                <Avatar className="h-11 w-11 border-2 border-accent/20">
                  <AvatarFallback className="bg-accent/10 text-accent">
                    <User className="h-6 w-6" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-primary leading-tight">
                    {selectedConversation.phoneContact.name || selectedConversation.phoneContact.phoneNumber}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                     <span className="text-xs font-medium text-muted-foreground">{selectedConversation.phoneContact.phoneNumber}</span>
                     <span className="h-1 w-1 rounded-full bg-border" />
                     <span className="text-[10px] font-bold text-accent uppercase tracking-wider">{t('viaAccount')}: {selectedConversation.zaloAccount?.name}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                 <Button variant="ghost" size="icon" className="rounded-xl hover:bg-muted"><Smartphone className="h-4 w-4" /></Button>
                 <Button variant="ghost" size="icon" className="rounded-xl hover:bg-muted"><MoreVertical className="h-4 w-4" /></Button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-background/30 custom-scrollbar">
              {selectedConversation.messages.map((msg, idx) => {
                 const isOutbound = msg.direction === 'OUTBOUND';
                 const isFirstInGroup = idx === 0 || selectedConversation.messages[idx - 1].direction !== msg.direction;

                 return (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex items-end gap-2',
                      isOutbound ? 'flex-row-reverse' : 'flex-row',
                    )}
                  >
                    {!isOutbound && isFirstInGroup ? (
                       <Avatar className="h-8 w-8 mb-4 shrink-0">
                          <AvatarFallback className="text-[10px] bg-muted">K</AvatarFallback>
                       </Avatar>
                    ) : !isOutbound ? (
                       <div className="w-8" />
                    ) : null}

                    <div className={cn(
                       "flex flex-col max-w-[70%]",
                       isOutbound ? "items-end" : "items-start"
                    )}>
                      <div
                        className={cn(
                          'px-4 py-3 text-[13.5px] leading-relaxed relative group/msg',
                          isOutbound
                            ? 'bg-accent text-white rounded-2xl rounded-br-none shadow-md shadow-accent/10'
                            : 'bg-white border border-border/40 rounded-2xl rounded-bl-none shadow-sm text-primary',
                        )}
                      >
                        {msg.senderType === 'SYSTEM' && (
                          <div className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-60 mb-2 border-b border-white/20 pb-1">{t('systemAuto')}</div>
                        )}
                        {msg.senderType === 'CS' && (
                          <div className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-60 mb-2 border-b border-white/20 pb-1">{t('csReply')}</div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        
                        {isOutbound && (
                           <CheckCheck className="h-3 w-3 absolute -left-5 bottom-1 text-accent opacity-0 group-hover/msg:opacity-100 transition-opacity" />
                        )}
                      </div>
                      <span className={cn(
                        "text-[10px] mt-1.5 font-medium text-muted-foreground/60 px-1 uppercase tracking-tight",
                        isOutbound ? "text-right" : "text-left"
                      )}>
                        {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area (Monitoring Only - Disabled) */}
            <div className="p-6 border-t bg-muted/10 backdrop-blur-sm">
              <div className="max-w-5xl mx-auto flex items-center justify-center p-4 bg-muted/30 rounded-2xl border border-dashed border-border/50">
                 <div className="flex items-center gap-3 text-muted-foreground">
                    <Info className="h-5 w-5 opacity-60" />
                    <p className="text-sm font-medium italic tracking-tight">
                       Chế độ giám sát: Bạn không thể gửi tin nhắn từ đây. Hãy trả lời khách trên thiết bị Zalo.
                    </p>
                 </div>
              </div>
              <div className="flex items-center justify-center gap-2 mt-4 opacity-50">
                 <div className="h-px w-8 bg-border" />
                 <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">
                   {t('viaAccount')}: {selectedConversation.zaloAccount?.name}
                 </p>
                 <div className="h-px w-8 bg-border" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
