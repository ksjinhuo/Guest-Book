import React, { useState, useCallback } from 'react';
import { X, Phone, Lock, User, Sparkles, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function getForumToken(): string | null { try { return localStorage.getItem('_ft'); } catch { return null; } }

interface Props {
  onClose: () => void;
  onLogin: (token: string, user: { id: number; nickname: string; realName: string; avatar: string | null }) => void;
}

type Tab = 'login' | 'register';

export default function LoginModal({ onClose, onLogin }: Props) {
  const [tab, setTab] = useState<Tab>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [realName, setRealName] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const doLogin = useCallback(async (ph: string, pw: string) => {
    const r = await fetch('/api/forum/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: ph, password: pw }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error ?? '登录失败');
    localStorage.setItem('_ft', data.token);
    localStorage.setItem('_fu', JSON.stringify(data.user));
    window.dispatchEvent(new CustomEvent('bb-forum-authed'));
    onLogin(data.token, data.user);
  }, [onLogin]);

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try { await doLogin(phone, password); }
    catch (ex: any) { setErr(ex.message ?? '登录失败'); }
    finally { setLoading(false); }
  }, [phone, password, doLogin]);

  const handleRegister = useCallback(async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      const r = await fetch('/api/forum/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password, nickname: nickname.trim() || realName, realName }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? '注册失败');
      await doLogin(phone, password);
    } catch (ex: any) { setErr(ex.message ?? '注册失败'); }
    finally { setLoading(false); }
  }, [phone, password, nickname, realName, doLogin]);

  return (
    <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" onClick={onClose} />

      <div className="relative w-full max-w-sm mx-4 bg-white/95 backdrop-blur-3xl rounded-t-[2rem] sm:rounded-[2rem] border border-white/60 shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-400 sm:duration-200">
        {/* Branding header */}
        <div className="relative px-6 pt-7 pb-6 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #ff6b35 0%, #f7931e 50%, #fbbf24 100%)' }}>
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15" />
          <div className="absolute -left-3 bottom-0 w-16 h-16 rounded-full bg-white/10" />
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-4 h-4 text-white/80" />
                <span className="text-white/80 text-xs font-bold tracking-wider">九（30）班 · 专属论坛</span>
              </div>
              <p className="text-white font-black text-2xl leading-tight">
                {tab === 'login' ? '欢迎回来 👋' : '加入大家庭 🎉'}
              </p>
              <p className="text-white/70 text-xs mt-1">请登录以参与班级讨论</p>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors flex-shrink-0">
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex mx-5 mt-5 mb-4 bg-black/5 rounded-2xl p-1">
          {(['login', 'register'] as Tab[]).map(t => (
            <button key={t} onClick={() => { setTab(t); setErr(''); }}
              className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 ${tab === t ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
              {t === 'login' ? '登录账号' : '注册账号'}
            </button>
          ))}
        </div>

        <div className="px-5 pb-6">
          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
                <input className="forum-input pl-10" type="tel" placeholder="手机号" value={phone} onChange={e => setPhone(e.target.value)} required autoComplete="tel" />
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
                <input className="forum-input pl-10 pr-10" type={showPwd ? 'text' : 'password'} placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/30">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {err && <p className="text-xs text-red-500 text-center">{err}</p>}
              <Button type="submit" className="w-full h-12 rounded-2xl font-bold text-base" disabled={loading}>
                {loading ? '登录中...' : '登录'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
                  <input className="forum-input pl-9" placeholder="真实姓名" value={realName} onChange={e => setRealName(e.target.value)} required />
                </div>
                <input className="forum-input" placeholder="昵称（可选）" value={nickname} onChange={e => setNickname(e.target.value)} />
              </div>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
                <input className="forum-input pl-10" type="tel" placeholder="手机号" value={phone} onChange={e => setPhone(e.target.value)} required autoComplete="tel" />
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
                <input className="forum-input pl-10 pr-10" type={showPwd ? 'text' : 'password'} placeholder="设置密码" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/30">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {err && <p className="text-xs text-red-500 text-center">{err}</p>}
              <Button type="submit" className="w-full h-12 rounded-2xl font-bold text-base" disabled={loading}>
                {loading ? '注册中...' : '注册并加入'}
              </Button>
            </form>
          )}

          <button onClick={onClose} className="w-full mt-3 py-2 text-xs text-foreground/35 hover:text-foreground/60 transition-colors">
            稍后再说，先浏览
          </button>
        </div>
      </div>
    </div>
  );
}
