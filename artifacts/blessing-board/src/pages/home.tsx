import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useCreateRoom } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowRight, BookOpen, PenTool, Sparkles, Images, Monitor, Smartphone, Globe, X, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTheme, THEMES, ThemeName } from '@/contexts/ThemeContext';
import ForumPanel from '@/components/ForumPanel';
import { setAdminToken, useIsAdmin } from '@/lib/adminState';

function useCountdown(targetDate: Date) {
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, targetDate.getTime() - Date.now()));
  useEffect(() => {
    const t = setInterval(() => setTimeLeft(Math.max(0, targetDate.getTime() - Date.now())), 1000);
    return () => clearInterval(t);
  }, [targetDate]);
  return {
    days:    Math.floor(timeLeft / 86400000),
    hours:   Math.floor((timeLeft % 86400000) / 3600000),
    minutes: Math.floor((timeLeft % 3600000) / 60000),
    seconds: Math.floor((timeLeft % 60000) / 1000),
    done: timeLeft === 0,
  };
}

interface DeviceInfo { name: string; lastSeen: string; }

function DeviceIcon({ name }: { name: string }) {
  if (/iPhone|Android/.test(name)) return <Smartphone className="w-4 h-4 text-primary/70" />;
  if (/iPad/.test(name)) return <Monitor className="w-4 h-4 text-primary/70" />;
  if (/Mac|Windows|Linux/.test(name)) return <Monitor className="w-4 h-4 text-primary/70" />;
  return <Globe className="w-4 h-4 text-primary/70" />;
}

// ─── Admin Password Modal ─────────────────────────────────────────────────────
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
      setAdminToken(data.token);
      onClose();
    } catch { setErr('验证失败，请重试'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/30 backdrop-blur-sm animate-in fade-in duration-200" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-xs bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/60 p-6 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
            <h2 className="font-bold text-lg">管理员验证</h2>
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
  const { theme, setTheme } = useTheme();
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const isAdmin = useIsAdmin();

  // Admin trigger: click title 5 times within 3 seconds
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const handleTitleClick = () => {
    clickCountRef.current += 1;
    clearTimeout(clickTimerRef.current);
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      setShowAdminModal(true);
    } else {
      clickTimerRef.current = setTimeout(() => { clickCountRef.current = 0; }, 3000);
    }
  };

  const examDate = new Date('2026-06-22T00:00:00');
  const cd = useCountdown(examDate);

  // Poll devices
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
    if (viewCode.trim().length === 4) {
      setLocation(`/view/${viewCode.trim()}`);
    } else {
      toast({ title: '留言码无效', description: '请输入4位数字留言码', variant: 'destructive' });
    }
  };

  return (
    <>
      <ForumPanel />
      {showAdminModal && <AdminModal onClose={() => setShowAdminModal(false)} />}

      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

        {/* Theme switcher */}
        <div className="fixed top-4 right-4 flex gap-2 z-50">
          {(Object.keys(THEMES) as ThemeName[]).map(t => (
            <button key={t} onClick={() => setTheme(t)} title={THEMES[t].label}
              className={`w-7 h-7 rounded-full border-2 transition-all duration-200 ${theme === t ? 'scale-125 border-white shadow-lg' : 'border-white/40 hover:scale-110'}`}
              style={{ background: THEMES[t].color }} data-testid={`theme-${t}`} />
          ))}
        </div>

        {/* Admin banner */}
        {isAdmin && (
          <div className="fixed top-4 left-4 z-50 flex items-center gap-1.5 bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
            <ShieldCheck className="w-3.5 h-3.5" />管理员模式
            <button onClick={() => setAdminToken(null)} className="ml-1 opacity-70 hover:opacity-100">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="max-w-xl w-full mx-auto space-y-5">

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full glass mb-4">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h1
              className="text-5xl font-bold tracking-tight text-foreground drop-shadow-sm cursor-default select-none"
              onClick={handleTitleClick}
            >毕业留言板</h1>
            <p className="mt-2 text-sm text-foreground/60 font-medium">九（30）班专属纪念册</p>
            <div className="mt-3 inline-flex items-center glass px-4 py-1.5 rounded-full">
              <span className="text-sm font-bold text-foreground/80 tracking-wide">by 闫</span>
            </div>
          </div>

          {/* Countdown */}
          <div className="rounded-3xl overflow-hidden shadow-2xl">
            <div className="relative p-5" style={{ background: 'linear-gradient(135deg, #7f0000 0%, #b91c1c 40%, #991b1b 100%)' }}>
              <div className="absolute inset-0 bg-black/20" />
              <div className="relative z-10">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <span className="text-red-200 text-xs font-bold tracking-[0.2em] countdown-urgent">⚠ 中考倒计时 · 2026年6月22日 ⚠</span>
                </div>
                {cd.done ? (
                  <p className="text-center text-white text-2xl font-black">中考已到！全力以赴！</p>
                ) : (
                  <>
                    <div className="grid grid-cols-4 gap-2 mt-3">
                      {[
                        { value: cd.days, label: '天' },
                        { value: cd.hours, label: '时' },
                        { value: cd.minutes, label: '分' },
                        { value: cd.seconds, label: '秒', urgent: true },
                      ].map(({ value, label, urgent }) => (
                        <div key={label} className="flex flex-col items-center bg-black/30 rounded-2xl py-3 border border-white/10">
                          <span className={`text-4xl font-black tabular-nums text-white leading-none ${urgent ? 'countdown-digit-seconds' : ''}`}
                            style={urgent ? { color: '#fca5a5' } : {}}>
                            {String(value).padStart(2, '0')}
                          </span>
                          <span className="text-xs mt-1 text-red-200">{label}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-center text-red-300 text-xs font-semibold mt-3 tracking-wider countdown-urgent">时不我待，全力冲刺！</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Create */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/20 flex items-center justify-center"><PenTool className="w-5 h-5 text-primary" /></div>
              <div><h2 className="font-bold text-lg text-foreground">创建留言板</h2><p className="text-xs text-foreground/50">生成专属4位留言码，传递给同学</p></div>
            </div>
            <Button size="lg" className="w-full h-13 rounded-2xl text-base font-bold shadow-lg transition-all duration-150 active:scale-[0.98]"
              onClick={handleCreate} disabled={createRoom.isPending} data-testid="button-create-room">
              {createRoom.isPending ? '创建中...' : '创建留言板'}
            </Button>
          </div>

          {/* View */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-secondary/40 flex items-center justify-center"><BookOpen className="w-5 h-5 text-secondary-foreground" /></div>
              <div><h2 className="font-bold text-lg text-foreground">查看留言板</h2><p className="text-xs text-foreground/50">输入留言码，查看所有手写祝福</p></div>
            </div>
            <form onSubmit={handleView} className="flex gap-2">
              <Input placeholder="输入留言码" value={viewCode} onChange={e => setViewCode(e.target.value.slice(0, 4))}
                className="h-12 text-center text-2xl tracking-[0.3em] font-mono bg-white/50 rounded-2xl border-white/50"
                maxLength={4} data-testid="input-view-code" />
              <Button type="submit" size="lg" variant="secondary" className="h-12 px-6 rounded-2xl transition-all duration-150 active:scale-95" data-testid="button-view-room">
                <ArrowRight className="w-5 h-5" />
              </Button>
            </form>
          </div>

          {/* Gallery */}
          <button onClick={() => setLocation('/gallery')} className="glass-card p-6 w-full text-left space-y-3 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-accent/60 flex items-center justify-center"><Images className="w-5 h-5 text-accent-foreground" /></div>
                <div><h2 className="font-bold text-lg text-foreground">班级相册</h2><p className="text-xs text-foreground/50">照片与视频永久展示，所有人可见</p></div>
              </div>
              <ArrowRight className="w-5 h-5 text-foreground/30" />
            </div>
          </button>

          {/* Online Devices */}
          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-primary" />
                <h2 className="font-bold text-base text-foreground">实时在线设备</h2>
              </div>
              <span className="text-xs font-semibold text-green-600 bg-green-100/60 px-2 py-0.5 rounded-full">{devices.length} 台</span>
            </div>
            {devices.length === 0 ? (
              <p className="text-xs text-foreground/40 text-center py-3">暂无在线设备</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {devices.map((d, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white/40 rounded-xl px-3 py-2">
                    <DeviceIcon name={d.name} />
                    <span className="text-xs text-foreground/70 truncate font-medium">{d.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}
