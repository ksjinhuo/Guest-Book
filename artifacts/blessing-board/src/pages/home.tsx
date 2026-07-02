import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useCreateRoom } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowRight, BookOpen, PenTool, Images, Monitor, Smartphone, Globe, X, ShieldCheck, Palette, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ForumPanel from '@/components/ForumPanel';
import ThemeModal from '@/components/ThemeModal';
import FeedbackModal from '@/components/FeedbackModal';
import { setAdminToken, useIsAdmin } from '@/lib/adminState';

function useElapsed(examDate: Date) {
  const [elapsed, setElapsed] = useState(() => Math.max(0, Date.now() - examDate.getTime()));
  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.max(0, Date.now() - examDate.getTime())), 1000);
    return () => clearInterval(t);
  }, [examDate]);
  return {
    days:    Math.floor(elapsed / 86400000),
    hours:   Math.floor((elapsed % 86400000) / 3600000),
    minutes: Math.floor((elapsed % 3600000) / 60000),
    seconds: Math.floor((elapsed % 60000) / 1000),
    passed:  elapsed > 0,
  };
}

interface DeviceInfo { name: string; lastSeen: string; }
function DeviceIcon({ name }: { name: string }) {
  if (/iPhone|Android/.test(name)) return <Smartphone className="w-3.5 h-3.5 text-primary/60" />;
  if (/iPad/.test(name)) return <Monitor className="w-3.5 h-3.5 text-primary/60" />;
  if (/Mac|Windows|Linux/.test(name)) return <Monitor className="w-3.5 h-3.5 text-primary/60" />;
  return <Globe className="w-3.5 h-3.5 text-primary/60" />;
}

function AdminModal({ onClose }: { onClose: () => void }) {
  const [pwd, setPwd] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      const r = await fetch('/api/admin/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pwd }) });
      const data = await r.json();
      if (!r.ok) { setErr('密码错误'); return; }
      setAdminToken(data.token); onClose();
    } catch { setErr('验证失败，请重试'); }
    finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/30 backdrop-blur-sm animate-in fade-in duration-200" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-xs bg-white/92 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/60 p-6 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
            <h2 className="font-black text-lg">管理员验证</h2>
          </div>
          <button onClick={onClose} className="glass-btn p-1.5 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input className="forum-input" type="password" placeholder="输入管理员密码" value={pwd} onChange={e => setPwd(e.target.value)} autoFocus required />
          {err && <p className="text-xs text-red-500 text-center">{err}</p>}
          <Button type="submit" className="w-full rounded-2xl h-11 font-bold" disabled={loading}>
            {loading ? '验证中...' : '进入管理员模式'}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createRoom = useCreateRoom();
  const [viewCode, setViewCode] = useState('');
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const isAdmin = useIsAdmin();

  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const handleTitleClick = () => {
    clickCountRef.current += 1;
    clearTimeout(clickTimerRef.current);
    if (clickCountRef.current >= 5) { clickCountRef.current = 0; setShowAdminModal(true); }
    else { clickTimerRef.current = setTimeout(() => { clickCountRef.current = 0; }, 3000); }
  };

  const examDate = new Date('2026-06-22T09:00:00');
  const elapsed = useElapsed(examDate);

  useEffect(() => {
    const fetch_ = () => fetch('/api/devices').then(r => r.ok ? r.json() : []).then(setDevices).catch(() => {});
    fetch_();
    const t = setInterval(fetch_, 10_000);
    return () => clearInterval(t);
  }, []);

  const handleCreate = () => {
    createRoom.mutate(undefined, {
      onSuccess: (room) => setLocation(`/code/${room.code}`),
      onError: () => toast({ title: '创建失败', description: '请稍后重试', variant: 'destructive' }),
    });
  };

  const handleView = (e: React.FormEvent) => {
    e.preventDefault();
    if (viewCode.trim().length === 4) setLocation(`/view/${viewCode.trim()}`);
    else toast({ title: '留言码无效', description: '请输入4位数字留言码', variant: 'destructive' });
  };

  return (
    <>
      <ForumPanel />
      {showAdminModal && <AdminModal onClose={() => setShowAdminModal(false)} />}
      {showThemeModal && <ThemeModal onClose={() => setShowThemeModal(false)} />}
      {showFeedbackModal && <FeedbackModal onClose={() => setShowFeedbackModal(false)} />}

      {/* Admin banner */}
      {isAdmin && (
        <div className="fixed top-4 left-4 z-50 flex items-center gap-1.5 bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
          <ShieldCheck className="w-3.5 h-3.5" />管理员模式
          <button onClick={() => setAdminToken(null)} className="ml-1 opacity-70 hover:opacity-100"><X className="w-3 h-3" /></button>
        </div>
      )}

      <div className="min-h-[100dvh] flex flex-col items-center px-4 py-8 pb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="max-w-lg w-full mx-auto space-y-4">

          {/* ── Header ── */}
          <div className="text-center py-2">
            <h1
              className="text-[3.5rem] font-black tracking-tight leading-none cursor-default select-none"
              style={{ background: 'linear-gradient(135deg, #1c0a00 0%, hsl(var(--primary)) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
              onClick={handleTitleClick}
            >毕业留言板</h1>
            <div className="flex items-center justify-center gap-3 mt-3">
              <div className="h-px w-12 bg-foreground/15 rounded" />
              <span className="text-sm text-foreground/50 font-semibold">九（30）班专属纪念册</span>
              <div className="h-px w-12 bg-foreground/15 rounded" />
            </div>
            <div className="mt-3 inline-flex items-center glass px-5 py-1.5 rounded-full">
              <span className="text-sm font-bold text-foreground/70 tracking-widest">by 闫</span>
            </div>
          </div>

          {/* ── Elapsed since 中考 ── */}
          <div className="rounded-3xl overflow-hidden shadow-xl">
            <div className="relative p-5" style={{
              background: 'linear-gradient(135deg, #059669 0%, #0891b2 45%, #7c3aed 100%)',
            }}>
              <div className="absolute inset-0 opacity-20"
                style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
              <div className="relative z-10">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <span className="text-white/90 text-xs font-bold tracking-[0.18em]">🎉 中考结束啦 · 2026.6.22</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: elapsed.days, label: '天', glow: true },
                    { value: elapsed.hours, label: '时' },
                    { value: elapsed.minutes, label: '分' },
                    { value: elapsed.seconds, label: '秒' },
                  ].map(({ value, label, glow }) => (
                    <div key={label} className={`flex flex-col items-center bg-white/15 rounded-2xl py-3 border border-white/20 ${glow ? 'elapsed-days' : ''}`}>
                      <span className="text-3xl font-black tabular-nums text-white leading-none">
                        {String(value).padStart(2, '0')}
                      </span>
                      <span className="text-xs mt-1 text-white/70">{label}</span>
                    </div>
                  ))}
                </div>
                <p className="text-center text-white/75 text-xs font-semibold mt-3 tracking-wider">
                  放松心情，青春正好 ✨
                </p>
              </div>
            </div>
          </div>

          {/* ── Create board ── */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ background: 'linear-gradient(135deg, #fde68a, #fbbf24)' }}>
                <PenTool className="w-6 h-6 text-amber-800" />
              </div>
              <div>
                <h2 className="font-black text-lg">创建留言板</h2>
                <p className="text-xs text-foreground/50">生成专属4位留言码，传给同学</p>
              </div>
            </div>
            <Button size="lg" className="w-full h-13 rounded-2xl text-base font-black shadow-lg active:scale-[0.98] transition-all"
              onClick={handleCreate} disabled={createRoom.isPending} data-testid="button-create-room">
              {createRoom.isPending ? '创建中...' : '✨ 创建我的留言板'}
            </Button>
          </div>

          {/* ── View board ── */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #a7f3d0, #6ee7b7)' }}>
                <BookOpen className="w-6 h-6 text-emerald-800" />
              </div>
              <div>
                <h2 className="font-black text-lg">查看留言板</h2>
                <p className="text-xs text-foreground/50">输入4位留言码，查看所有手写祝福</p>
              </div>
            </div>
            <form onSubmit={handleView} className="flex gap-2">
              <Input placeholder="输入留言码" value={viewCode} onChange={e => setViewCode(e.target.value.slice(0, 4))}
                className="h-12 text-center text-2xl tracking-[0.4em] font-mono bg-white/50 rounded-2xl border-white/50 flex-1"
                maxLength={4} data-testid="input-view-code" />
              <Button type="submit" size="lg" variant="secondary" className="h-12 px-5 rounded-2xl active:scale-95 transition-all" data-testid="button-view-room">
                <ArrowRight className="w-5 h-5" />
              </Button>
            </form>
          </div>

          {/* ── Gallery ── */}
          <button onClick={() => setLocation('/gallery')} className="glass-card p-6 w-full text-left transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #fecdd3, #fca5a5)' }}>
                  <Images className="w-6 h-6 text-rose-700" />
                </div>
                <div>
                  <h2 className="font-black text-lg">班级相册</h2>
                  <p className="text-xs text-foreground/50">照片与视频永久留存，共同回忆</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-foreground/30" />
            </div>
          </button>

          {/* ── Online devices ── */}
          {devices.length > 0 && (
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <h2 className="font-bold text-sm text-foreground">实时在线</h2>
                </div>
                <span className="text-xs font-bold text-green-600 bg-green-100/70 px-2.5 py-0.5 rounded-full">{devices.length} 台设备</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {devices.map((d, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white/40 rounded-xl px-3 py-2">
                    <DeviceIcon name={d.name} />
                    <span className="text-xs text-foreground/65 truncate font-medium">{d.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Bottom actions ── */}
          <div className="grid grid-cols-2 gap-3 pt-1 pb-2">
            <button
              onClick={() => setShowThemeModal(true)}
              className="glass-card flex flex-col items-center gap-2 py-5 px-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-400 to-pink-400 flex items-center justify-center">
                <Palette className="w-5 h-5 text-white" />
              </div>
              <div className="text-center">
                <p className="font-black text-sm">更换主题</p>
                <p className="text-[11px] text-foreground/45 mt-0.5">流动液体背景</p>
              </div>
            </button>
            <button
              onClick={() => setShowFeedbackModal(true)}
              className="glass-card flex flex-col items-center gap-2 py-5 px-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div className="text-center">
                <p className="font-black text-sm">意见反馈</p>
                <p className="text-[11px] text-foreground/45 mt-0.5">告诉我你的想法</p>
              </div>
            </button>
          </div>

        </div>
      </div>
    </>
  );
}
