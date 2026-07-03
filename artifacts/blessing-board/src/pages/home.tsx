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

/* ─── Garden illustration with grow animations ─────────────────────────── */
function GardenDecoration() {
  return (
    <div className="w-full overflow-visible pt-3 pb-0 select-none pointer-events-none">
      <svg viewBox="0 0 320 90" width="100%" height="90" xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: 'visible' }}>
        <defs>
          <style>{`
            @keyframes bbStemGrow {
              from { transform: scaleY(0); }
              to   { transform: scaleY(1); }
            }
            @keyframes bbLeafOpen {
              from { transform: scale(0) rotate(-25deg); opacity: 0; }
              to   { transform: scale(1) rotate(0deg);  opacity: 1; }
            }
            @keyframes bbFlowerBloom {
              from { transform: scale(0) rotate(-40deg); opacity: 0; }
              to   { transform: scale(1) rotate(0deg);  opacity: 1; }
            }
            .bb-stem {
              transform-box: fill-box;
              transform-origin: bottom center;
              animation: bbStemGrow 0.55s cubic-bezier(0.34,1.2,0.64,1) both;
            }
            .bb-leaf {
              transform-box: fill-box;
              transform-origin: center;
              animation: bbLeafOpen 0.4s cubic-bezier(0.34,1.56,0.64,1) both;
            }
            .bb-flower {
              transform-box: fill-box;
              transform-origin: center;
              animation: bbFlowerBloom 0.45s cubic-bezier(0.34,1.56,0.64,1) both;
            }
          `}</style>
        </defs>

        {/* ── subtle ground line ── */}
        <path d="M0,87 Q80,85 160,86 Q240,87 320,85" stroke="#86c84a" strokeWidth="1.5"
          fill="none" opacity="0.22" />

        {/* ════ Plant A — tall tulip (x≈36) ════ */}
        {/* stem */}
        <path className="bb-stem" style={{ animationDelay:'0s' }}
          d="M36,87 C34,72 38,54 36,36 C34,22 36,12 36,12"
          stroke="#4a7c22" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* leaf left at ~y60 */}
        <path className="bb-leaf" style={{ animationDelay:'0.28s' }}
          d="M36,62 C26,56 14,60 10,54 C18,46 32,52 36,62 Z"
          fill="#68a838" />
        {/* leaf right at ~y44 */}
        <path className="bb-leaf" style={{ animationDelay:'0.38s' }}
          d="M36,44 C46,38 58,42 62,37 C56,30 42,36 36,44 Z"
          fill="#5a9630" />
        {/* tulip — 3 petals wrapping upward */}
        <g className="bb-flower" style={{ animationDelay:'0.56s' }}>
          <path d="M36,20 C30,16 28,8 30,4 C32,0 36,2 36,12 C36,2 40,0 42,4 C44,8 42,16 36,20 Z"
            fill="#fce7f3" />
          <path d="M36,20 C28,18 24,10 27,5 C29,1 34,3 36,12 Z" fill="#f9a8d4" />
          <path d="M36,20 C44,18 48,10 45,5 C43,1 38,3 36,12 Z" fill="#f472b6" />
        </g>

        {/* ════ Plant B — short daisy (x≈72) ════ */}
        <path className="bb-stem" style={{ animationDelay:'0.1s' }}
          d="M72,87 C70,80 74,72 72,65"
          stroke="#4a7c22" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* leaf left */}
        <path className="bb-leaf" style={{ animationDelay:'0.32s' }}
          d="M72,74 C62,68 53,72 50,67 C57,60 70,66 72,74 Z"
          fill="#86c84a" />
        {/* 6-petal daisy at y=60 */}
        <g className="bb-flower" style={{ animationDelay:'0.55s' }}>
          <g transform="translate(72,59)">
            {[0,60,120,180,240,300].map(a => (
              <path key={a} transform={`rotate(${a})`}
                d="M0,0 Q3.5,-7 0,-14 Q-3.5,-7 0,0"
                fill="#fde68a" />
            ))}
            <circle r="4.5" fill="#f97316" />
            <circle r="2" fill="#c2410c" />
          </g>
        </g>

        {/* ════ Plant C — tall lavender daisy (x≈122) ════ */}
        <path className="bb-stem" style={{ animationDelay:'0.18s' }}
          d="M122,87 C120,70 124,50 122,32 C120,20 122,12 122,12"
          stroke="#4a7c22" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.4s' }}
          d="M122,60 C110,54 98,58 94,52 C102,44 118,50 122,60 Z"
          fill="#68a838" />
        <path className="bb-leaf" style={{ animationDelay:'0.5s' }}
          d="M122,40 C134,34 146,38 150,33 C142,26 128,32 122,40 Z"
          fill="#5a9630" />
        {/* 8-petal lavender at y=9 */}
        <g className="bb-flower" style={{ animationDelay:'0.65s' }}>
          <g transform="translate(122,9)">
            {[0,45,90,135,180,225,270,315].map(a => (
              <path key={a} transform={`rotate(${a})`}
                d="M0,0 Q3,-6.5 0,-13 Q-3,-6.5 0,0"
                fill="#c4b5fd" />
            ))}
            <circle r="5" fill="#fbbf24" />
            <circle r="2.5" fill="#d97706" />
          </g>
        </g>

        {/* ════ Plant D — sunflower (x≈172) ════ */}
        <path className="bb-stem" style={{ animationDelay:'0.26s' }}
          d="M172,87 C170,70 174,50 172,32 C170,20 172,14 172,14"
          stroke="#4a7c22" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.46s' }}
          d="M172,62 C160,56 148,60 144,54 C152,46 168,52 172,62 Z"
          fill="#68a838" />
        <path className="bb-leaf" style={{ animationDelay:'0.54s' }}
          d="M172,44 C184,38 196,42 200,37 C192,30 178,36 172,44 Z"
          fill="#5a9630" />
        {/* 12-petal sunflower at y=10 */}
        <g className="bb-flower" style={{ animationDelay:'0.72s' }}>
          <g transform="translate(172,10)">
            {[0,30,60,90,120,150,180,210,240,270,300,330].map(a => (
              <path key={a} transform={`rotate(${a})`}
                d="M0,0 Q3.5,-7 0,-15 Q-3.5,-7 0,0"
                fill="#fcd34d" />
            ))}
            <circle r="6.5" fill="#92400e" />
            <circle r="4" fill="#78350f" />
          </g>
        </g>

        {/* ════ Plant E — medium rose-pink (x≈214) ════ */}
        <path className="bb-stem" style={{ animationDelay:'0.34s' }}
          d="M214,87 C212,78 216,64 214,52"
          stroke="#4a7c22" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.54s' }}
          d="M214,68 C204,62 194,66 190,61 C197,54 212,60 214,68 Z"
          fill="#86c84a" />
        {/* 5-petal at y=46 */}
        <g className="bb-flower" style={{ animationDelay:'0.76s' }}>
          <g transform="translate(214,46)">
            {[0,72,144,216,288].map(a => (
              <path key={a} transform={`rotate(${a})`}
                d="M0,0 Q4,-7 0,-14 Q-4,-7 0,0"
                fill="#fca5a5" />
            ))}
            <circle r="4.5" fill="#fbbf24" />
            <circle r="2" fill="#d97706" />
          </g>
        </g>

        {/* ════ Right leaf cluster (x≈248–300) ════ */}
        {/* branch 1 — arching left */}
        <path className="bb-stem" style={{ animationDelay:'0.44s' }}
          d="M256,87 C252,78 246,68 240,60"
          stroke="#4a7c22" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.62s' }}
          d="M240,60 C228,52 218,56 216,50 C224,42 238,50 240,60 Z"
          fill="#86c84a" />
        {/* branch 2 — arching right */}
        <path className="bb-stem" style={{ animationDelay:'0.5s' }}
          d="M272,87 C276,76 282,64 285,54"
          stroke="#4a7c22" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.68s' }}
          d="M285,54 C297,46 307,50 310,45 C304,38 290,44 285,54 Z"
          fill="#68a838" />
        {/* branch 3 — straight up with side leaves */}
        <path className="bb-stem" style={{ animationDelay:'0.56s' }}
          d="M288,87 C287,78 288,68 288,60"
          stroke="#4a7c22" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path className="bb-leaf" style={{ animationDelay:'0.72s' }}
          d="M288,64 C300,58 308,62 312,58 C306,52 292,58 288,64 Z"
          fill="#5a9630" />
        <path className="bb-leaf" style={{ animationDelay:'0.74s' }}
          d="M288,68 C276,62 268,66 264,62 C270,56 286,62 288,68 Z"
          fill="#86c84a" />
        {/* mini tulip bud on branch 2 */}
        <g className="bb-flower" style={{ animationDelay:'0.9s' }}>
          <path transform="translate(285,49)"
            d="M0,6 C-4,4 -5,-2 -3,-6 C-1,-9 0,-8 0,0 C0,-8 1,-9 3,-6 C5,-2 4,4 0,6 Z"
            fill="#fce7f3" />
          <path transform="translate(285,49)"
            d="M0,6 C-5,4 -6,-2 -4,-7 C-2,-10 0,-8 0,0 Z" fill="#f9a8d4" />
          <path transform="translate(285,49)"
            d="M0,6 C5,4 6,-2 4,-7 C2,-10 0,-8 0,0 Z" fill="#ec4899" />
        </g>

        {/* ════ Small grass blades scattered ════ */}
        {([10,92,148,200,244,308] as number[]).map((x,i) => (
          <path key={x} className="bb-stem"
            style={{ animationDelay: `${0.04*i}s` }}
            d={`M${x},87 C${x-3},82 ${x-2},78 ${x-1},74`}
            stroke="#86c84a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        ))}
      </svg>
    </div>
  );
}

function useElapsed(examDate: Date) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  // Calculate full calendar years / months / days
  let years  = now.getFullYear() - examDate.getFullYear();
  let months = now.getMonth()    - examDate.getMonth();
  let days   = now.getDate()     - examDate.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) { years -= 1; months += 12; }
  const passed = now > examDate;
  return { years: Math.max(0, years), months: Math.max(0, months), days: Math.max(0, days), passed };
}

interface DeviceInfo { name: string; lastSeen: string; }
function DeviceIcon({ name }: { name: string }) {
  if (/iPhone|Android/.test(name)) return <Smartphone className="w-3.5 h-3.5 text-primary/60" />;
  if (/iPad/.test(name)) return <Monitor className="w-3.5 h-3.5 text-primary/60" />;
  if (/Mac|Windows|Linux/.test(name)) return <Monitor className="w-3.5 h-3.5 text-primary/60" />;
  return <Globe className="w-3.5 h-3.5 text-primary/60" />;
}

// ── Social accounts ────────────────────────────────────────────────
const AppIcon = ({ src, alt }: { src: string; alt: string }) => (
  <img src={src} alt={alt} className="w-7 h-7 flex-shrink-0"
    style={{ filter: 'brightness(0) invert(1)', objectFit: 'contain' }} />
);

const CONTACTS = [
  {
    key: 'wechat',
    label: '微信',
    hint: '点击复制微信号',
    icon: <AppIcon src="/icon-wechat.svg" alt="WeChat" />,
    gradient: 'linear-gradient(135deg, #07c160 0%, #1aad19 100%)',
    action: () => {
      navigator.clipboard.writeText('kangkangcxy').catch(() => {});
      setTimeout(() => { window.location.href = 'weixin://'; }, 400);
    },
  },
  {
    key: 'qq',
    label: 'QQ',
    hint: '点击跳转QQ添加',
    icon: <AppIcon src="/icon-qq.svg" alt="QQ" />,
    gradient: 'linear-gradient(135deg, #12B7F5 0%, #1296db 100%)',
    action: () => { window.open('https://qm.qq.com/q/HyqwEBzsk0', '_blank'); },
  },
  {
    key: 'douyin',
    label: '抖音',
    hint: '78042766270',
    icon: <AppIcon src="/icon-douyin.svg" alt="抖音" />,
    gradient: 'linear-gradient(135deg, #161823 0%, #fe2c55 100%)',
    action: () => { navigator.clipboard.writeText('78042766270').catch(() => {}); },
  },
  {
    key: 'kuaishou',
    label: '快手',
    hint: 'jinhuoyyds',
    icon: <AppIcon src="/icon-kuaishou.svg" alt="快手" />,
    gradient: 'linear-gradient(135deg, #ff7903 0%, #f03e00 100%)',
    action: () => { navigator.clipboard.writeText('jinhuoyyds').catch(() => {}); },
  },
];

const COPY_FLASH: Record<string, { bg: string; title: string; sub: string; note?: string }> = {
  wechat:   { bg: 'rgba(7,193,96,0.95)',   title: '✓ 已复制微信号', sub: 'kangkangcxy',    note: '正在打开微信…' },
  douyin:   { bg: 'rgba(22,24,35,0.96)',   title: '✓ 已复制抖音号', sub: '78042766270' },
  kuaishou: { bg: 'rgba(200,75,0,0.95)',   title: '✓ 已复制快手号', sub: 'jinhuoyyds' },
};

function ContactSection() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleClick = (c: typeof CONTACTS[number]) => {
    if (c.key === 'wechat') {
      navigator.clipboard.writeText('kangkangcxy').catch(() => {});
      setCopiedKey('wechat');
      setTimeout(() => setCopiedKey(null), 2500);
      setTimeout(() => { window.location.href = 'weixin://'; }, 400);
    } else if (c.key === 'douyin') {
      navigator.clipboard.writeText('78042766270').catch(() => {});
      setCopiedKey('douyin');
      setTimeout(() => setCopiedKey(null), 2000);
    } else if (c.key === 'kuaishou') {
      navigator.clipboard.writeText('jinhuoyyds').catch(() => {});
      setCopiedKey('kuaishou');
      setTimeout(() => setCopiedKey(null), 2000);
    } else {
      c.action();
    }
  };

  return (
    <div className="rounded-3xl overflow-hidden shadow-xl relative"
      style={{ background: 'linear-gradient(160deg, #1a0a2e 0%, #2d1b4e 50%, #1a1230 100%)' }}>

      <div className="absolute -top-8 -left-8 w-36 h-36 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.15) 0%, transparent 70%)' }} />
      <div className="absolute -bottom-6 -right-6 w-28 h-28 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)' }} />
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(167,139,250,0.5), transparent)' }} />

      <div className="relative z-10 px-5 pt-5 pb-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex flex-col">
            <span className="text-white/40 text-[10px] tracking-[0.2em] font-semibold uppercase">Contact</span>
            <p className="text-white font-black text-lg leading-snug mt-0.5">联系作者</p>
          </div>
          <div className="ml-auto text-2xl select-none opacity-50">💻</div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {CONTACTS.map(c => {
            const flash = COPY_FLASH[c.key];
            const showFlash = copiedKey === c.key && !!flash;
            const showId = c.key === 'wechat' || c.key === 'douyin' || c.key === 'kuaishou';
            const idText = c.key === 'wechat' ? 'kangkangcxy' : c.hint;
            return (
              <button
                key={c.key}
                onClick={() => handleClick(c)}
                className="relative flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left transition-all duration-200 active:scale-[0.96] hover:scale-[1.02] overflow-hidden"
                style={{ background: c.gradient, color: '#fff' }}
              >
                <div className="absolute inset-x-0 top-0 h-1/2 rounded-t-2xl pointer-events-none"
                  style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.15), transparent)' }} />

                {showFlash && flash && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl z-20 animate-in fade-in duration-150"
                    style={{ background: flash.bg }}>
                    <span className="text-white font-black text-sm">{flash.title}</span>
                    <span className="text-white/90 text-[11px] mt-0.5 font-mono font-medium">{flash.sub}</span>
                    {flash.note && <span className="text-white/55 text-[10px] mt-0.5">{flash.note}</span>}
                  </div>
                )}

                <div className="relative z-10 flex items-center gap-2.5 w-full">
                  <div className="flex-shrink-0 opacity-95">{c.icon}</div>
                  <div className="min-w-0">
                    <p className="font-black text-sm leading-none">{c.label}</p>
                    {showId ? (
                      <>
                        <p className="text-[10px] mt-0.5 opacity-85 font-mono tracking-wide truncate">{idText}</p>
                        <p className="text-[9px] mt-0.5 opacity-45 tracking-wide">点击复制</p>
                      </>
                    ) : (
                      <p className="text-[10px] mt-1 opacity-70 truncate">{c.hint}</p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-white/20 text-[10px] mt-4 tracking-wider">
          有 bug 或建议也欢迎来找我
        </p>
      </div>
    </div>
  );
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

  const examDate = new Date('2026-06-24T09:00:00');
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

          {/* ── Garden illustration ── */}
          <GardenDecoration />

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

          {/* ── 班级毕业照 ── */}
          <div className="rounded-3xl overflow-hidden shadow-xl relative">
            <img
              src="/class-photo.jpeg"
              alt="九（30）班毕业合影"
              className="w-full object-cover"
              style={{ height: '220px', objectPosition: 'center 15%' }}
            />
            <div className="absolute inset-x-0 bottom-0 pt-10 pb-4 px-5"
              style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 100%)' }}>
              <p className="text-white font-black text-sm drop-shadow">📸 九（30）班 · 毕业留影</p>
              <p className="text-white/60 text-xs mt-0.5">以梦为马，不负韶华</p>
            </div>
          </div>

          {/* ── Elapsed since 中考 ── */}
          <div className="rounded-3xl overflow-hidden shadow-2xl relative"
            style={{ background: 'linear-gradient(160deg, #0c0e1a 0%, #12103a 40%, #0e1f3a 100%)' }}>

            {/* Decorative rings */}
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full border border-white/[0.06] pointer-events-none" />
            <div className="absolute -top-4 -right-4 w-28 h-28 rounded-full border border-white/[0.04] pointer-events-none" />
            <div className="absolute -bottom-14 -left-14 w-52 h-52 rounded-full border border-white/[0.05] pointer-events-none" />
            {/* Ambient glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-32 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse, rgba(251,191,36,0.07) 0%, transparent 70%)' }} />
            {/* Ink-wash bokeh dots */}
            <div className="absolute top-6 left-8 w-1.5 h-1.5 rounded-full bg-amber-400/20 pointer-events-none" />
            <div className="absolute top-12 right-16 w-1 h-1 rounded-full bg-violet-400/25 pointer-events-none" />
            <div className="absolute bottom-8 left-1/3 w-1 h-1 rounded-full bg-sky-400/20 pointer-events-none" />
            <div className="absolute bottom-5 right-8 w-2 h-2 rounded-full bg-amber-300/15 pointer-events-none" />

            <div className="relative z-10 px-5 pt-5 pb-6">
              {/* Top label */}
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-white/35 text-[10px] tracking-[0.22em] font-semibold uppercase mb-0.5">Since · 2026.06.24</p>
                  <p className="text-white/80 text-sm font-bold">中考已落幕，青春继续 ✦</p>
                </div>
                <div className="text-3xl opacity-60 select-none">🎓</div>
              </div>

              {/* Counters */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: elapsed.years,  label: '年' },
                  { value: elapsed.months, label: '月' },
                  { value: elapsed.days,   label: '日' },
                ].map(({ value, label }) => (
                  <div key={label} className="flex flex-col items-center rounded-2xl py-3.5 relative overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}>
                    {/* Inner shimmer */}
                    <div className="absolute inset-x-0 top-0 h-px"
                      style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.35), transparent)' }} />
                    <span className="text-3xl font-black tabular-nums leading-none"
                      style={{ color: '#fbbf24', textShadow: '0 0 20px rgba(251,191,36,0.4)' }}>
                      {String(value).padStart(2, '0')}
                    </span>
                    <span className="text-[11px] mt-1.5 font-semibold tracking-widest"
                      style={{ color: 'rgba(255,255,255,0.35)' }}>{label}</span>
                  </div>
                ))}
              </div>

              {/* Bottom quote */}
              <div className="mt-5 flex items-center gap-3">
                <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08))' }} />
                <p className="text-[11px] font-medium tracking-widest" style={{ color: 'rgba(255,255,255,0.25)' }}>
                  少年不惧岁月长，彼方尚有荣光在
                </p>
                <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0.08), transparent)' }} />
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

          {/* ── Online devices (admin only) ── */}
          {isAdmin && devices.length > 0 && (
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

          {/* ── Contact author ── */}
          <ContactSection />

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
