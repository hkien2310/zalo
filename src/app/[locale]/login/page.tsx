'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Zap, Loader2, Mail, Lock, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function LoginPage() {
  const t = useTranslations('Login');
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(t('errorInvalid'));
      } else {
        router.push('/');
        router.refresh();
      }
    } catch {
      setError(t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background selection:bg-accent/20">
      {/* Left Side - Decorative/Brand */}
      <div className="hidden lg:flex flex-1 relative bg-primary items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1639762681485-074b7f938ba0?q=80&w=2832&auto=format&fit=crop')] bg-cover bg-center opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-accent/30" />
        
        <div className="relative z-10 p-12 max-w-2xl text-white">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8 animate-fade-in">
            <Zap className="h-4 w-4 text-accent" />
            <span className="text-xs font-semibold tracking-wider uppercase">{t('brandBadge')}</span>
          </div>
          <h1 className="text-6xl font-bold tracking-tighter leading-tight mb-6">
            {t('brandTitle')} <br />
            <span className="text-accent">{t('brandTitleHighlight')}</span>
          </h1>
          <p className="text-lg text-primary-foreground/70 leading-relaxed max-w-lg mb-8">
            {t('brandDesc')}
          </p>
          <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/10">
             <div>
                <p className="text-3xl font-bold text-white">24/7</p>
                <p className="text-sm text-primary-foreground/50">{t('stat247')}</p>
             </div>
             <div>
                <p className="text-3xl font-bold text-white">100%</p>
                <p className="text-sm text-primary-foreground/50">{t('stat100')}</p>
             </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[30%] h-[30%] bg-blue-400/20 rounded-full blur-[100px]" />
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-[540px] flex flex-col justify-center items-center p-8 bg-background">
        <div className="w-full max-w-[380px] space-y-10">
          <div className="lg:hidden flex justify-center mb-8">
             <div className="bg-accent p-3 rounded-2xl shadow-xl shadow-accent/20">
                <Zap className="h-6 w-6 text-white" />
             </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">{t('title')}</h2>
            <p className="text-muted-foreground">{t('subtitle')}</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="space-y-2 group">
                <label className="text-[13px] font-semibold text-foreground/80 ml-1">{t('email')}</label>
                <div className="relative">
                   <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
                   <Input
                    type="email"
                    required
                    className="h-12 pl-11 bg-muted/30 border-none focus:ring-2 focus:ring-accent/20 focus:bg-background transition-all rounded-xl"
                    placeholder={t('emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2 group">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[13px] font-semibold text-foreground/80">{t('password')}</label>
                  <button type="button" className="text-[12px] font-medium text-accent hover:underline">{t('forgotPassword')}</button>
                </div>
                <div className="relative">
                   <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
                   <Input
                    type="password"
                    required
                    className="h-12 pl-11 bg-muted/30 border-none focus:ring-2 focus:ring-accent/20 focus:bg-background transition-all rounded-xl"
                    placeholder={t('passwordPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {error && (
               <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 animate-in fade-in slide-in-from-top-2">
                 <p className="text-xs font-medium text-destructive">{error}</p>
               </div>
            )}
            
            <Button type="submit" className="w-full h-12 rounded-xl bg-accent hover:bg-accent/90 text-white font-bold shadow-lg shadow-accent/25 transition-all active:scale-[0.98]" disabled={loading}>
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : null}
              {loading ? t('authenticating') : t('loginBtn')}
              {!loading && <ChevronRight className="h-4 w-4 ml-2 opacity-70" />}
            </Button>
          </form>

          <div className="space-y-4 pt-6 border-t border-border/50">
             <p className="text-center text-[12px] text-muted-foreground">
               {t('demoAccount')}
             </p>
             <div className="flex gap-2 justify-center">
                <span className="px-2 py-1 bg-muted rounded-md text-[11px] font-mono">admin@example.com</span>
                <span className="px-2 py-1 bg-muted rounded-md text-[11px] font-mono">admin</span>
             </div>
          </div>
          
          <p className="text-center text-[11px] text-muted-foreground/60 px-4">
             {t('terms')}
          </p>
        </div>
      </div>
    </div>
  );
}
