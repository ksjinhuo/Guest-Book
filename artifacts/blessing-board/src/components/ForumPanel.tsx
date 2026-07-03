import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, X, Users, Send, LogOut, Mic, MicOff, Camera, Smile, MapPin, Volume2 } from 'lucide-react';
import { getAdminToken, getIsAdmin } from '@/lib/adminState';
import VoiceCall from './VoiceCall';

const BTN = 64;
const AVATARS = ['😊','😎','🤓','😄','🥳','😍','🤩','😇','🤗','🦊','🐼','🐨','🦁','🐯','🐸'];

interface UserData { id: number; phone: string; realName: string; nickname: string; avatar?: string | null; }
interface Msg {
  id: number; userId: number; nickname: string; realName: string;
  content: string; type?: string; audioPath?: string | null;
  createdAt: string; avatar?: string | null; location?: string | null;
}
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

function AvatarView({ avatar, cls }: { avatar?: string | null; cls?: string }) {
  const base = cls ?? 'w-8 h-8';
  if (!avatar) return <div className={`${base} rounded-full bg-black/8 flex items-center justify-center text-xl`}>😊</div>;
  if (avatar.startsWith('/') || avatar.startsWith('http')) {
    const src = avatar.startsWith('/') ? `/api/storage${avatar}` : avatar;
    return <img src={src} className={`${base} rounded-full object-cover`} alt="" />;
  }
  return <div className={`${base} rounded-full bg-black/8 flex items-center justify-center text-xl`}>{avatar}</div>;
}

async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=zh`, { headers: { 'User-Agent': 'ClassGuestBook/1.0' } });
    const d = await r.json();
    const a = d.address ?? {};
    return a.city || a.county || a.town || a.municipality || a.state || null;
  } catch { return null; }
}

export default function ForumPanel() {
  const [btnPos, setBtnPos] = useState(() => ({ x: window.innerWidth - BTN - 8, y: window.innerHeight * 0.5 }));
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
  const [avatarTab, setAvatarTab] = useState<'emoji' | 'photo'>('emoji');
  const [selectedEmoji, setSelectedEmoji] = useState(AVATARS[0]);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showOnline, setShowOnline] = useState(false);
  const [myLocation, setMyLocation] = useState<string | null>(() => localStorage.getItem('_loc'));
  const [cleanupStatus, setCleanupStatus] = useState<{ willCleanTomorrow: boolean; nextCleanupAt: string; daysUntilCleanup: number } | null>(null);
  const [cleanupBannerDismissed, setCleanupBannerDismissed] = useState(false);

  // Voice message recording
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<any>(null);
  const transcriptRef = useRef('');

  const dragRef = useRef<{ sx: number; sy: number; bx: number; by: number; moved: boolean } | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const isAdmin = getIsAdmin();

  // Listen for LoginModal auth event
  useEffect(() => {
    const handler = () => {
      const t = localStorage.getItem('_ft');
      const u: UserData | null = JSON.parse(localStorage.getItem('_fu') ?? 'null');
      if (t && u) { setToken(t); setUser(u); fetchLocation(); }
    };
    window.addEventListener('bb-forum-authed', handler);
    return () => window.removeEventListener('bb-forum-authed', handler);
  }, []);

  const fetchLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const city = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        if (city) { setMyLocation(city); localStorage.setItem('_loc', city); }
      },
      () => {},
      { timeout: 10_000 }
    );
  }, []);

  // Device presence beacon
  useEffect(() => {
    const announce = () => fetch('/api/devices/hello', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: getDeviceId(), name: getDeviceName() }),
    }).catch(() => {});
    announce();
    const t = setInterval(announce, 15_000);
    return () => clearInterval(t);
  }, []);

  // Poll messages + online when open (5s interval for better performance)
  useEffect(() => {
    if (!isOpen || !token) return;
    const fetchAll = async () => {
      const [mr, or] = await Promise.all([fetch('/api/forum/messages'), fetch('/api/forum/online')]);
      if (mr.ok) setMessages(await mr.json());
      if (or.ok) setOnlineInfo(await or.json());
    };
    fetchAll();
    const t = setInterval(fetchAll, 5_000);
    return () => clearInterval(t);
  }, [isOpen, token]);

  // Cleanup status — check when panel opens
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/forum/cleanup-status')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setCleanupStatus(d); })
      .catch(() => {});
  }, [isOpen]);

  // Forum heartbeat
  useEffect(() => {
    if (!token) return;
    const beat = () => fetch('/api/forum/heartbeat', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    beat();
    const t = setInterval(beat, 15_000);
    return () => clearInterval(t);
  }, [token]);

  // iOS scroll fix: only auto-scroll when already at bottom
  const onChatScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    isAtBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }, []);

  useEffect(() => {
    if (isAtBottomRef.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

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

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatarFile(f);
    setAvatarPreview(URL.createObjectURL(f));
  };

  const uploadAvatarFile = async (file: File): Promise<string | null> => {
    setAvatarUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await fetch('/api/storage/uploads/file', { method: 'POST', body: fd });
      if (!r.ok) return null;
      const { objectPath } = await r.json();
      return objectPath as string;
    } catch { return null; }
    finally { setAvatarUploading(false); }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(''); setFormLoading(true);
    try {
      const r = await fetch('/api/forum/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, password }) });
      const data = await r.json();
      if (!r.ok) { setFormErr(data.error ?? '登录失败'); return; }
      localStorage.setItem('_ft', data.token); localStorage.setItem('_fu', JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
      fetchLocation();
    } catch { setFormErr('网络错误，请重试'); }
    finally { setFormLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(''); setFormLoading(true);
    try {
      let avatar: string | null = null;
      if (avatarTab === 'photo' && avatarFile) {
        avatar = await uploadAvatarFile(avatarFile);
        if (!avatar) { setFormErr('头像上传失败，请重试'); return; }
      } else { avatar = selectedEmoji; }
      const r = await fetch('/api/forum/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, password, realName, nickname, avatar }) });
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
      const r = await fetch('/api/forum/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: inputText.trim(), type: 'text', location: myLocation }),
      });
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
    if (isRecording) stopVoiceRecording();
    localStorage.removeItem('_ft'); localStorage.removeItem('_fu');
    setToken(null); setUser(null); setMessages([]); setShowLogoutConfirm(false);
  };

  const exportMessages = () => {
    const lines = messages.map(m => {
      const t = new Date(m.createdAt).toLocaleString('zh-CN');
      const loc = m.location ? `[${m.location}]` : '';
      return `[${t}] ${m.nickname}（${m.realName}）${loc}: ${m.content}`;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `班级论坛_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  // ── Voice message (record + auto-transcribe) ────────────────
  const stopVoiceRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    speechRecRef.current?.stop();
    setIsRecording(false);
  }, []);

  const toggleVoiceRecording = useCallback(async () => {
    if (isRecording) { stopVoiceRecording(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      transcriptRef.current = '';

      // Start speech recognition for transcript
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SR) {
        const rec = new SR();
        rec.lang = 'zh-CN';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev: any) => {
          let t = '';
          for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
          transcriptRef.current = t;
        };
        rec.onerror = () => {};
        rec.start();
        speechRecRef.current = rec;
      }

      // Start MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };

      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 500 || !token) return;

        // Upload audio
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const fd = new FormData();
        fd.append('file', blob, `voice-${Date.now()}.${ext}`);
        const upRes = await fetch('/api/storage/uploads/file', { method: 'POST', body: fd });
        if (!upRes.ok) return;
        const { objectPath } = await upRes.json();

        // Send voice message
        const transcript = transcriptRef.current.trim();
        const msgRes = await fetch('/api/forum/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ content: transcript || '[语音消息]', type: 'voice', audioPath: objectPath, location: myLocation }),
        });
        if (msgRes.ok) { const msg = await msgRes.json(); setMessages(prev => [...prev, msg]); }
      };

      mr.start(500);
      setIsRecording(true);
    } catch { alert('无法访问麦克风，请检查权限设置'); }
  }, [isRecording, token, myLocation, stopVoiceRecording]);

  return (
    <>
      {/* Floating button */}
      {!isOpen && (
        <div
          className={`fixed z-[200] select-none touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{
            left: btnPos.x, top: btnPos.y, width: BTN, height: BTN,
            transition: isDragging ? 'none' : 'left 0.5s cubic-bezier(0.34,1.56,0.64,1), top 0.5s cubic-bezier(0.34,1.56,0.64,1)',
          }}
          onMouseDown={startDrag}
          onTouchStart={startDrag}
        >
          <div className="relative w-full h-full rounded-2xl flex flex-col items-center justify-center gap-0.5 shadow-2xl border border-white/60 bg-white/75 backdrop-blur-2xl text-foreground">
            <MessageCircle className="w-7 h-7" />
            <span className="text-[10px] font-bold leading-none">论坛</span>
            {onlineInfo.count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-green-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                {onlineInfo.count}
              </span>
            )}
          </div>
        </div>
      )}

      {isOpen && <div className="fixed inset-0 z-[190] bg-black/20 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={() => setIsOpen(false)} />}

      <div className={`fixed top-0 bottom-0 z-[195] w-[min(360px,100vw)] flex flex-col shadow-2xl border-l border-white/30 bg-white/90 backdrop-blur-3xl transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`} style={{ right: 0 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/10 flex-shrink-0" style={{ background: 'linear-gradient(135deg,rgba(249,115,22,0.10) 0%,rgba(255,255,255,0.25) 100%)' }}>
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <span className="font-black text-base">班级论坛</span>
            {isAdmin && <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded-full font-bold">管理员</span>}
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button className="flex items-center gap-1 text-xs glass-btn px-2 py-1 rounded-full" onClick={() => setShowOnline(s => !s)}>
                <Users className="w-3.5 h-3.5 text-green-500" />
                <span className="font-semibold text-green-600">{onlineInfo.count} 在线</span>
              </button>
            )}
            {user && (
              <button onClick={() => setShowLogoutConfirm(true)} className="glass-btn p-1.5 rounded-full text-foreground/50" title="退出账号">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={() => setIsOpen(false)} className="glass-btn p-1.5 rounded-full text-foreground/60"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Logout confirm */}
        {showLogoutConfirm && (
          <div className="mx-3 mt-2 p-3 rounded-2xl bg-orange-50/90 border border-orange-200/60 flex items-center justify-between gap-3 flex-shrink-0 animate-in fade-in duration-150">
            <p className="text-sm font-medium text-orange-800">确定退出账号？</p>
            <div className="flex gap-2">
              <button onClick={() => setShowLogoutConfirm(false)} className="text-xs px-3 py-1.5 rounded-xl bg-white border border-orange-200 text-foreground/70 font-semibold">取消</button>
              <button onClick={handleLogout} className="text-xs px-3 py-1.5 rounded-xl bg-orange-500 text-white font-semibold">退出</button>
            </div>
          </div>
        )}

        {/* Online popup */}
        {showOnline && user && onlineInfo.users.length > 0 && (
          <div className="mx-3 mt-2 p-3 rounded-2xl bg-green-50/80 border border-green-200/50 text-xs animate-in fade-in duration-150 flex-shrink-0">
            <p className="font-semibold text-green-700 mb-1.5">当前在线 {onlineInfo.count} 人</p>
            <div className="flex flex-wrap gap-1.5">
              {onlineInfo.users.map((u, i) => <span key={i} className="px-2 py-0.5 bg-white/70 rounded-full text-green-800 border border-green-200">{u.nickname}（{u.realName}）</span>)}
            </div>
          </div>
        )}

        {/* Cleanup warning banner */}
        {cleanupStatus?.willCleanTomorrow && !cleanupBannerDismissed && (
          <div className="mx-3 mt-2 rounded-2xl bg-amber-50 border border-amber-300 flex-shrink-0 animate-in fade-in duration-200 overflow-hidden">
            <div className="flex items-start gap-2 px-3.5 pt-3 pb-2">
              <span className="text-lg mt-0.5 flex-shrink-0">🗑️</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-amber-800">论坛将于明天清理</p>
                <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                  论坛内容每5天自动清理一次，如需保留请及时导出
                </p>
              </div>
              <button onClick={() => setCleanupBannerDismissed(true)} className="text-amber-400 hover:text-amber-600 flex-shrink-0 mt-0.5">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-2 px-3.5 pb-3">
              <button onClick={exportMessages}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold active:scale-95 transition-all">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                导出论坛内容
              </button>
              <button onClick={() => setCleanupBannerDismissed(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-amber-700 text-xs font-semibold active:scale-95 transition-all">
                知道了
              </button>
            </div>
          </div>
        )}

        {!token ? (
          /* ── Auth form ── */
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-5 text-center">
              <p className="text-lg font-black">加入班级论坛</p>
              <p className="text-xs text-foreground/50 mt-1">用真实姓名和手机号注册</p>
            </div>
            <div className="flex rounded-2xl bg-black/5 p-1 mb-5">
              {(['login', 'register'] as const).map(tab => (
                <button key={tab} onClick={() => { setAuthTab(tab); setFormErr(''); }}
                  className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all duration-200 ${authTab === tab ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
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
                  <div className="flex rounded-xl bg-black/5 p-0.5 mb-3">
                    <button type="button" onClick={() => setAvatarTab('emoji')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-all ${avatarTab === 'emoji' ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
                      <Smile className="w-3.5 h-3.5" />表情
                    </button>
                    <button type="button" onClick={() => setAvatarTab('photo')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-all ${avatarTab === 'photo' ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
                      <Camera className="w-3.5 h-3.5" />上传照片
                    </button>
                  </div>
                  {avatarTab === 'emoji' ? (
                    <div className="grid grid-cols-5 gap-2">
                      {AVATARS.map(a => (
                        <button key={a} type="button" onClick={() => setSelectedEmoji(a)}
                          className={`text-2xl w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${selectedEmoji === a ? 'bg-primary/20 ring-2 ring-primary scale-110' : 'bg-black/5 hover:bg-black/10'}`}>
                          {a}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div>
                      {avatarPreview ? (
                        <div className="flex items-center gap-3">
                          <img src={avatarPreview} className="w-14 h-14 rounded-2xl object-cover border-2 border-primary/30" alt="预览" />
                          <button type="button" onClick={() => { setAvatarFile(null); setAvatarPreview(null); }} className="text-xs text-foreground/50 underline">重新选择</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => avatarFileRef.current?.click()}
                          className="w-full border-2 border-dashed border-black/15 rounded-2xl py-5 text-xs text-foreground/40 hover:border-primary/40 hover:text-primary transition-colors flex flex-col items-center gap-1.5">
                          <Camera className="w-6 h-6" />点击上传头像照片
                        </button>
                      )}
                      <input ref={avatarFileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFileChange} />
                    </div>
                  )}
                </div>
                <button type="submit" disabled={formLoading || avatarUploading} className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg active:scale-95 transition-all disabled:opacity-60">
                  {avatarUploading ? '上传头像中...' : formLoading ? '注册中...' : '注册账号'}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* ── Chat ── */
          <>
            {/* Messages */}
            <div
              ref={chatContainerRef}
              onScroll={onChatScroll}
              className="flex-1 overflow-y-auto px-3 py-3 space-y-3"
              style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
            >
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-40 text-foreground/30 text-sm gap-2">
                  <MessageCircle className="w-8 h-8 opacity-30" />
                  <p>还没有消息，来说点什么吧</p>
                </div>
              )}
              {messages.map(msg => {
                const isMine = msg.userId === user?.id;
                const isVoice = msg.type === 'voice';
                return (
                  <div key={msg.id} className={`flex gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                    <AvatarView avatar={msg.avatar} cls="w-8 h-8 flex-shrink-0 mt-1" />
                    <div className={`flex flex-col max-w-[78%] gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-1.5 px-1">
                        <span className="text-[10px] text-foreground/40">
                          {isMine ? '我' : `${msg.nickname}（${msg.realName}）`} · {formatTime(msg.createdAt)}
                        </span>
                        {msg.location && (
                          <span className="flex items-center gap-0.5 text-[9px] text-foreground/30">
                            <MapPin className="w-2.5 h-2.5" />{msg.location}
                          </span>
                        )}
                      </div>
                      <div className="flex items-start gap-1.5">
                        {isVoice ? (
                          <div className={`px-3 py-2 rounded-2xl space-y-1.5 ${isMine ? 'bg-primary/90 text-primary-foreground rounded-tr-sm' : 'bg-black/8 text-foreground rounded-tl-sm'}`}>
                            <div className="flex items-center gap-2">
                              <Volume2 className="w-4 h-4 flex-shrink-0 opacity-70" />
                              <audio
                                src={`/api/storage${msg.audioPath}`}
                                controls
                                className="max-w-[140px]"
                                onError={e => (e.currentTarget.style.display = 'none')}
                              />
                            </div>
                            {msg.content && msg.content !== '[语音消息]' && (
                              <p className="text-xs opacity-80 break-words leading-snug border-t border-current/10 pt-1.5">{msg.content}</p>
                            )}
                          </div>
                        ) : (
                          <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${isMine ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-black/8 text-foreground rounded-tl-sm'}`}>
                            {msg.content}
                          </div>
                        )}
                        {isAdmin && (
                          <button onClick={() => handleDeleteMsg(msg.id)}
                            className="flex-shrink-0 mt-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md active:scale-90 transition-all"
                            title="撤回">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Identity bar */}
            <div className="px-3 pt-1 pb-0.5 flex-shrink-0 flex items-center gap-1.5">
              <AvatarView avatar={user?.avatar} cls="w-5 h-5" />
              <span className="text-[10px] text-foreground/40">
                <span className="font-semibold text-foreground/60">{user?.nickname}（{user?.realName}）</span>
                {myLocation && <span className="ml-1 text-foreground/30"><MapPin className="inline w-2.5 h-2.5" />{myLocation}</span>}
              </span>
            </div>

            {/* Input row */}
            <form onSubmit={handleSend} className="flex gap-2 px-3 pb-3 pt-1 flex-shrink-0">
              {/* Voice message button */}
              <button
                type="button"
                onClick={toggleVoiceRecording}
                className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all flex-shrink-0 ${isRecording ? 'bg-red-500 text-white recording-btn' : 'bg-black/8 text-foreground/60 hover:bg-black/12'}`}
                title={isRecording ? '点击停止录音' : '点击发送语音消息'}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                ref={inputRef}
                className="flex-1 rounded-2xl border border-black/10 bg-white/60 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-foreground/30 min-w-0"
                placeholder={isRecording ? '🔴 录音中，再按停止...' : '说点什么...'}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                maxLength={500}
                disabled={isRecording}
              />
              <button
                type="submit"
                disabled={!inputText.trim() || sending || isRecording}
                className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-md active:scale-90 transition-all disabled:opacity-40 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {token && user && <VoiceCall token={token} user={user} />}
          </>
        )}
      </div>
    </>
  );
}
