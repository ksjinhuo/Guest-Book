import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, X, Users, Send, LogOut, Trash2 } from 'lucide-react';
import { getAdminToken, getIsAdmin } from '@/lib/adminState';

const BTN = 64;
const AVATARS = ['😊','😎','🤓','😄','🥳','😍','🤩','😇','🤗','🦊','🐼','🐨','🦁','🐯','🐸'];

interface UserData { id: number; phone: string; realName: string; nickname: string; avatar?: string | null; }
interface Msg { id: number; userId: number; nickname: string; realName: string; content: string; createdAt: string; avatar?: string | null; }
interface OnlineInfo { count: number; users: { nickname: string; realName: string }[]; }

function getDeviceId() {
  let id = localStorage.getItem('_did');
  if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('_did', id); }
  return id;
}
function getDeviceName() {
  const ua = navigator.userAgent;
  let os = 'Unknown';
  if (/iPhone/.test(ua)) os = 'iPhone';
  else if (/iPad/.test(ua)) os = 'iPad';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Mac/.test(ua)) os = 'Mac';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Linux/.test(ua)) os = 'Linux';
  let br = 'Browser';
  if (/Edg\//.test(ua)) br = 'Edge';
  else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) br = 'Chrome';
  else if (/Firefox\//.test(ua)) br = 'Firefox';
  else if (/Safari\//.test(ua)) br = 'Safari';
  return `${os} · ${br}`;
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

export default function ForumPanel() {
  const [btnPos, setBtnPos] = useState(() => ({
    x: window.innerWidth - BTN - 8,
    y: window.innerHeight * 0.5,
  }));
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('_ft'));
  const [user, setUser] = useState<UserData | null>(() => {
    try { return JSON.parse(localStorage.getItem('_fu') ?? 'null'); } catch { return null; }
  });
  const [messages, setMessages] = useState<Msg[]>([]);
  const [onlineInfo, setOnlineInfo] = useState<OnlineInfo>({ count: 0, users: [] });
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [realName, setRealName] = useState('');
  const [nickname, setNickname] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [formErr, setFormErr] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [showOnline, setShowOnline] = useState(false);

  const dragRef = useRef<{ sx: number; sy: number; bx: number; by: number; moved: boolean } | null>(null);
  const msgsEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Device presence
  useEffect(() => {
    const announce = () => fetch('/api/devices/hello', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: getDeviceId(), name: getDeviceName() }),
    }).catch(() => {});
    announce();
    const t = setInterval(announce, 15_000);
    return () => clearInterval(t);
  }, []);

  // Poll messages + online when open
  useEffect(() => {
    if (!isOpen || !token) return;
    const fetchAll = async () => {
      const [mr, or] = await Promise.all([fetch('/api/forum/messages'), fetch('/api/forum/online')]);
      if (mr.ok) setMessages(await mr.json());
      if (or.ok) setOnlineInfo(await or.json());
    };
    fetchAll();
    const t = setInterval(fetchAll, 3_000);
    return () => clearInterval(t);
  }, [isOpen, token]);

  // Heartbeat
  useEffect(() => {
    if (!token) return;
    const beat = () => fetch('/api/forum/heartbeat', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    beat();
    const t = setInterval(beat, 15_000);
    return () => clearInterval(t);
  }, [token]);

  // Scroll to bottom
  useEffect(() => { msgsEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Global drag handlers
  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragRef.current) return;
      const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const dx = cx - dragRef.current.sx, dy = cy - dragRef.current.sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
      setBtnPos({
        x: Math.max(0, Math.min(window.innerWidth - BTN, dragRef.current.bx + dx)),
        y: Math.max(BTN / 2, Math.min(window.innerHeight - BTN, dragRef.current.by + dy)),
      });
    };
    const onUp = () => {
      if (!dragRef.current) return;
      if (!dragRef.current.moved) {
        setIsOpen(o => !o);
      } else {
        setBtnPos(prev => ({
          x: prev.x + BTN / 2 < window.innerWidth / 2 ? 0 : window.innerWidth - BTN,
          y: Math.max(BTN, Math.min(window.innerHeight - BTN, prev.y)),
        }));
      }
      dragRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, []);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
    dragRef.current = { sx: cx, sy: cy, bx: btnPos.x, by: btnPos.y, moved: false };
    setIsDragging(true);
  }, [btnPos]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(''); setFormLoading(true);
    try {
      const r = await fetch('/api/forum/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, password }) });
      const data = await r.json();
      if (!r.ok) { setFormErr(data.error ?? '登录失败'); return; }
      localStorage.setItem('_ft', data.token); localStorage.setItem('_fu', JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
    } catch { setFormErr('网络错误，请重试'); }
    finally { setFormLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(''); setFormLoading(true);
    try {
      const r = await fetch('/api/forum/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, password, realName, nickname, avatar: selectedAvatar }) });
      const data = await r.json();
      if (!r.ok) { setFormErr(data.error ?? '注册失败'); return; }
      setAuthTab('login'); setFormErr('注册成功，请登录 ✓');
    } catch { setFormErr('网络错误，请重试'); }
    finally { setFormLoading(false); }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !token || sending) return;
    setSending(true);
    try {
      const r = await fetch('/api/forum/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ content: inputText.trim() }) });
      if (r.ok) { const msg = await r.json(); setMessages(prev => [...prev, msg]); setInputText(''); inputRef.current?.focus(); }
    } finally { setSending(false); }
  };

  const handleDeleteMsg = async (id: number) => {
    const adminToken = getAdminToken();
    if (!adminToken) return;
    await fetch(`/api/forum/messages/${id}`, { method: 'DELETE', headers: { 'x-admin-token': adminToken } });
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const handleLogout = () => {
    localStorage.removeItem('_ft'); localStorage.removeItem('_fu');
    setToken(null); setUser(null); setMessages([]);
  };

  const isAdmin = getIsAdmin();

  return (
    <>
      {/* Floating button */}
      <div
        className={`fixed z-[200] select-none touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{
          left: btnPos.x, top: btnPos.y, width: BTN, height: BTN,
          transition: isDragging ? 'none' : 'left 0.5s cubic-bezier(0.34,1.56,0.64,1), top 0.5s cubic-bezier(0.34,1.56,0.64,1)',
        }}
        onMouseDown={startDrag}
        onTouchStart={startDrag}
      >
        <div className={`w-full h-full rounded-2xl flex flex-col items-center justify-center gap-0.5 shadow-2xl border border-white/60 transition-colors duration-200 ${isOpen ? 'bg-primary text-primary-foreground' : 'bg-white/70 backdrop-blur-2xl text-foreground'}`}>
          <MessageCircle className="w-7 h-7" />
          <span className="text-[10px] font-bold leading-none">论坛</span>
          {onlineInfo.count > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-green-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
              {onlineInfo.count}
            </span>
          )}
        </div>
      </div>

      {/* Backdrop */}
      {isOpen && <div className="fixed inset-0 z-[190] bg-black/20 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={() => setIsOpen(false)} />}

      {/* Panel */}
      <div className={`fixed top-0 bottom-0 z-[195] w-[min(360px,100vw)] flex flex-col shadow-2xl border-l border-white/30 bg-white/85 backdrop-blur-3xl transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`} style={{ right: 0 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/10" style={{ background: 'linear-gradient(135deg,rgba(249,115,22,0.12) 0%,rgba(255,255,255,0.3) 100%)' }}>
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <span className="font-bold text-base">班级论坛</span>
            {isAdmin && <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded-full font-bold">管理员</span>}
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button className="flex items-center gap-1 text-xs glass-btn px-2 py-1 rounded-full" onClick={() => setShowOnline(s => !s)}>
                <Users className="w-3.5 h-3.5 text-green-500" />
                <span className="font-semibold text-green-600">{onlineInfo.count} 在线</span>
              </button>
            )}
            {user && <button onClick={handleLogout} className="glass-btn p-1.5 rounded-full text-foreground/50"><LogOut className="w-3.5 h-3.5" /></button>}
            <button onClick={() => setIsOpen(false)} className="glass-btn p-1.5 rounded-full text-foreground/60"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Online popup */}
        {showOnline && user && onlineInfo.users.length > 0 && (
          <div className="mx-3 mt-2 p-3 rounded-2xl bg-green-50/80 border border-green-200/50 text-xs animate-in fade-in duration-150">
            <p className="font-semibold text-green-700 mb-1.5">当前在线 {onlineInfo.count} 人</p>
            <div className="flex flex-wrap gap-1.5">
              {onlineInfo.users.map((u, i) => <span key={i} className="px-2 py-0.5 bg-white/70 rounded-full text-green-800 border border-green-200">{u.nickname}（{u.realName}）</span>)}
            </div>
          </div>
        )}

        {!token ? (
          /* Auth form */
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-5 text-center">
              <p className="text-lg font-bold">加入班级论坛</p>
              <p className="text-xs text-foreground/50 mt-1">用真实姓名和手机号注册</p>
            </div>
            <div className="flex rounded-2xl bg-black/5 p-1 mb-5">
              {(['login', 'register'] as const).map(tab => (
                <button key={tab} onClick={() => { setAuthTab(tab); setFormErr(''); }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all duration-200 ${authTab === tab ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
                  {tab === 'login' ? '登录' : '注册'}
                </button>
              ))}
            </div>
            {formErr && <p className={`text-xs mb-3 text-center font-medium ${formErr.includes('成功') ? 'text-green-600' : 'text-red-500'}`}>{formErr}</p>}
            {authTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-3">
                <input className="forum-input" placeholder="手机号" type="tel" value={phone} onChange={e => setPhone(e.target.value)} required />
                <input className="forum-input" placeholder="密码" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="submit" disabled={formLoading} className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg active:scale-95 transition-all disabled:opacity-60">
                  {formLoading ? '登录中...' : '登录'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <input className="forum-input" placeholder="手机号" type="tel" value={phone} onChange={e => setPhone(e.target.value)} required />
                <input className="forum-input" placeholder="真实姓名" value={realName} onChange={e => setRealName(e.target.value)} required />
                <input className="forum-input" placeholder="网名（聊天显示）" value={nickname} onChange={e => setNickname(e.target.value)} required />
                <input className="forum-input" placeholder="设置密码" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                <div>
                  <p className="text-xs text-foreground/50 mb-2 font-medium">选择头像</p>
                  <div className="grid grid-cols-5 gap-2">
                    {AVATARS.map(a => (
                      <button key={a} type="button" onClick={() => setSelectedAvatar(a)}
                        className={`text-2xl w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-150 ${selectedAvatar === a ? 'bg-primary/20 ring-2 ring-primary scale-110' : 'bg-black/5 hover:bg-black/10'}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={formLoading} className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg active:scale-95 transition-all disabled:opacity-60">
                  {formLoading ? '注册中...' : '注册账号'}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Chat view */
          <>
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-40 text-foreground/30 text-sm gap-2">
                  <MessageCircle className="w-8 h-8 opacity-30" />
                  <p>还没有消息，来说点什么吧</p>
                </div>
              )}
              {messages.map(msg => {
                const isMine = msg.userId === user?.id;
                const avatar = msg.avatar ?? '😊';
                return (
                  <div key={msg.id} className={`flex gap-2 ${isMine ? 'flex-row-reverse' : ''} group`}>
                    <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center text-lg flex-shrink-0 mt-1">{avatar}</div>
                    <div className={`flex flex-col max-w-[75%] gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] text-foreground/40 px-1">
                        {isMine ? '我' : `${msg.nickname}（${msg.realName}）`} · {formatTime(msg.createdAt)}
                      </span>
                      <div className="relative">
                        <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${isMine ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-black/8 text-foreground rounded-tl-sm'}`}>
                          {msg.content}
                        </div>
                        {isAdmin && (
                          <button onClick={() => handleDeleteMsg(msg.id)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full items-center justify-center hidden group-hover:flex">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={msgsEndRef} />
            </div>

            <div className="px-3 pb-1 pt-0.5">
              <span className="text-[10px] text-foreground/40">
                以 <span className="font-semibold text-foreground/60">{user?.avatar ?? '😊'} {user?.nickname}（{user?.realName}）</span> 的身份发言
              </span>
            </div>

            <form onSubmit={handleSend} className="flex gap-2 px-3 pb-4 pt-1">
              <input ref={inputRef} className="flex-1 rounded-2xl border border-black/10 bg-white/60 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-foreground/30" placeholder="说点什么..." value={inputText} onChange={e => setInputText(e.target.value)} maxLength={500} />
              <button type="submit" disabled={!inputText.trim() || sending} className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-md active:scale-90 transition-all disabled:opacity-40">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </>
  );
}
