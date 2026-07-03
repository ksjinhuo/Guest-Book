import React, { useState, useCallback } from 'react';
import { Phone, Lock, User, Eye, EyeOff } from 'lucide-react';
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
      {/* Non-dismissible backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />

      <div className="relative w-full max-w-sm mx-4 rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-400 sm:duration-200"
        style={{ background: 'linear-gradient(160deg, #0c0e1a 0%, #12103a 50%, #0e1f3a 100%)' }}>

        {/* Decorative rings — same as countdown card */}
        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full border border-white/[0.06] pointer-events-none" />
        <div className="absolute -top-4 -right-4 w-28 h-28 rounded-full border border-white/[0.04] pointer-events-none" />
        <div className="absolute -bottom-14 -left-14 w-52 h-52 rounded-full border border-white/[0.05] pointer-events-none" />
        {/* Amber glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-20 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(251,191,36,0.12) 0%, transparent 70%)' }} />
        {/* Bokeh dots */}
        <div className="absolute top-5 left-8 w-1.5 h-1.5 rounded-full bg-amber-400/25 pointer-events-none" />
        <div className="absolute top-10 right-14 w-1 h-1 rounded-full bg-violet-400/30 pointer-events-none" />
        <div className="absolute bottom-16 left-1/3 w-1 h-1 rounded-full bg-sky-400/25 pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 px-6 pt-7 pb-5">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-amber-400/70 text-xs font-bold tracking-wider">✦ 九（30）班 · 专属论坛</span>
          </div>
          <p className="text-white font-black text-2xl leading-tight">
            {tab === 'login' ? '欢迎回来 👋' : '加入大家庭 🎉'}
          </p>
          <p className="text-white/45 text-xs mt-1">请登录以参与班级讨论</p>
        </div>

        {/* Tabs */}
        <div className="flex mx-5 mb-4 rounded-2xl p-1" style={{ background: 'rgba(255,255,255,0.07)' }}>
          {(['login', 'register'] as Tab[]).map(t => (
            <button key={t} onClick={() => { setTab(t); setErr(''); }}
              className="flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-200"
              style={tab === t
                ? { background: 'rgba(255,255,255,0.12)', color: '#fff', backdropFilter: 'blur(8px)' }
                : { color: 'rgba(255,255,255,0.35)' }}>
              {t === 'login' ? '登录账号' : '注册账号'}
            </button>
          ))}
        </div>

        <div className="px-5 pb-6 relative z-10">
          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                <input
                  className="w-full pl-10 pr-4 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                  type="tel" placeholder="手机号" value={phone} onChange={e => setPhone(e.target.value)} required autoComplete="tel" />
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                <input
                  className="w-full pl-10 pr-10 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                  type={showPwd ? 'text' : 'password'} placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {err && <p className="text-xs text-red-400 text-center">{err}</p>}
              <button type="submit" disabled={loading}
                className="w-full h-12 rounded-2xl font-black text-base transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 50%, #fcd34d 100%)', color: '#1a0a00', boxShadow: '0 4px 20px rgba(251,191,36,0.35)' }}>
                {loading ? '登录中…' : '登 录'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                  <input
                    className="w-full pl-9 pr-3 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                    style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                    placeholder="真实姓名" value={realName} onChange={e => setRealName(e.target.value)} required />
                </div>
                <input
                  className="w-full px-3 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                  placeholder="昵称（可选）" value={nickname} onChange={e => setNickname(e.target.value)} />
              </div>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                <input
                  className="w-full pl-10 pr-4 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                  type="tel" placeholder="手机号" value={phone} onChange={e => setPhone(e.target.value)} required autoComplete="tel" />
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
                <input
                  className="w-full pl-10 pr-10 h-12 rounded-2xl text-sm text-white placeholder-white/30 outline-none focus:ring-2 focus:ring-amber-400/40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}
                  type={showPwd ? 'text' : 'password'} placeholder="设置密码" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" />
                <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {err && <p className="text-xs text-red-400 text-center">{err}</p>}
              <button type="submit" disabled={loading}
                className="w-full h-12 rounded-2xl font-black text-base transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 50%, #fcd34d 100%)', color: '#1a0a00', boxShadow: '0 4px 20px rgba(251,191,36,0.35)' }}>
                {loading ? '注册中…' : '注册并加入'}
              </button>
            </form>
          )}

          {/* 唯一关闭方式 */}
          <button onClick={onClose}
            className="w-full mt-4 py-2 text-xs font-medium transition-colors"
            style={{ color: 'rgba(255,255,255,0.28)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.55)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.28)')}>
            稍后再说，先浏览
          </button>
        </div>
      </div>
    </div>
  );
}
