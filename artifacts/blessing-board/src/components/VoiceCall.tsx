import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2 } from 'lucide-react';

const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };

interface Participant { userId: number; nickname: string; avatar: string | null; }
interface Signal { id: string; from: number; fromNickname: string; to: number; type: string; data: string; createdAt: number; }

interface Props { token: string; user: { id: number; nickname: string; avatar?: string | null }; }

export default function VoiceCall({ token, user }: Props) {
  const [inCall, setInCall] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);

  const localStream = useRef<MediaStream | null>(null);
  const pcs = useRef<Map<number, RTCPeerConnection>>(new Map());
  const audioEls = useRef<Map<number, HTMLAudioElement>>(new Map());
  const pollRef = useRef<ReturnType<typeof setInterval>>();
  const hbRef = useRef<ReturnType<typeof setInterval>>();
  const authH = { Authorization: `Bearer ${token}` };

  const sendSignal = async (to: number, type: string, data: string) => {
    await fetch('/api/forum/voice/signal', {
      method: 'POST',
      headers: { ...authH, 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, type, data }),
    }).catch(() => {});
  };

  const makePc = (userId: number): RTCPeerConnection => {
    const pc = new RTCPeerConnection(ICE);
    localStream.current?.getTracks().forEach(t => pc.addTrack(t, localStream.current!));
    pc.ontrack = e => {
      let el = audioEls.current.get(userId);
      if (!el) { el = new Audio(); el.autoplay = true; audioEls.current.set(userId, el); }
      el.srcObject = e.streams[0];
      el.play().catch(() => {});
    };
    pc.onicecandidate = e => { if (e.candidate) sendSignal(userId, 'ice', JSON.stringify(e.candidate)); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        pcs.current.delete(userId);
        audioEls.current.get(userId)?.remove();
        audioEls.current.delete(userId);
      }
    };
    pcs.current.set(userId, pc);
    return pc;
  };

  const pollSignals = async () => {
    try {
      const r = await fetch('/api/forum/voice/signals', { headers: authH });
      if (!r.ok) return;
      const { signals }: { signals: Signal[] } = await r.json();
      for (const sig of signals) {
        if (sig.type === 'offer') {
          let pc = pcs.current.get(sig.from) ?? makePc(sig.from);
          await pc.setRemoteDescription(JSON.parse(sig.data));
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          await sendSignal(sig.from, 'answer', JSON.stringify(ans));
        } else if (sig.type === 'answer') {
          const pc = pcs.current.get(sig.from);
          if (pc && pc.signalingState !== 'stable') await pc.setRemoteDescription(JSON.parse(sig.data));
        } else if (sig.type === 'ice') {
          const pc = pcs.current.get(sig.from);
          if (pc) try { await pc.addIceCandidate(JSON.parse(sig.data)); } catch {}
        }
      }
    } catch {}
  };

  const joinCall = async () => {
    setError(''); setConnecting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStream.current = stream;

      const r = await fetch('/api/forum/voice/join', {
        method: 'POST',
        headers: { ...authH, 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: user.avatar }),
      });
      const { participants: existing }: { participants: Participant[] } = await r.json();
      setParticipants(existing.filter(p => p.userId !== user.id));
      setInCall(true);

      for (const p of existing) {
        if (p.userId === user.id) continue;
        const pc = makePc(p.userId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendSignal(p.userId, 'offer', JSON.stringify(offer));
      }

      pollRef.current = setInterval(pollSignals, 600);
      hbRef.current = setInterval(async () => {
        await fetch('/api/forum/voice/heartbeat', { method: 'POST', headers: authH }).catch(() => {});
        const rr = await fetch('/api/forum/voice/room', { headers: authH }).catch(() => null);
        if (rr?.ok) {
          const { participants: all } = await rr.json();
          setParticipants((all as Participant[]).filter(p => p.userId !== user.id));
        }
      }, 4_000);
    } catch (err: unknown) {
      const name = (err as { name?: string }).name;
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') setError('请允许麦克风权限后重试');
      else setError('加入通话失败，请重试');
      localStream.current?.getTracks().forEach(t => t.stop());
      localStream.current = null;
    } finally { setConnecting(false); }
  };

  const leaveCall = () => {
    clearInterval(pollRef.current); clearInterval(hbRef.current);
    pcs.current.forEach(pc => pc.close()); pcs.current.clear();
    audioEls.current.forEach(el => { el.srcObject = null; }); audioEls.current.clear();
    localStream.current?.getTracks().forEach(t => t.stop()); localStream.current = null;
    fetch('/api/forum/voice/join', { method: 'DELETE', headers: authH }).catch(() => {});
    setInCall(false); setParticipants([]); setMuted(false);
  };

  const toggleMute = () => {
    localStream.current?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setMuted(m => !m);
  };

  useEffect(() => () => { if (inCall) leaveCall(); }, []);

  return (
    <div className="px-3 pb-2">
      {!inCall ? (
        <div>
          <button onClick={joinCall} disabled={connecting}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-2xl bg-green-500 text-white text-sm font-semibold active:scale-95 transition-all shadow-md disabled:opacity-60">
            <Phone className="w-4 h-4" />
            {connecting ? '连接中...' : '加入语音通话'}
          </button>
          {error && <p className="text-center text-xs text-red-500 mt-1">{error}</p>}
        </div>
      ) : (
        <div className="rounded-2xl bg-green-50/90 border border-green-200/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-green-700 text-xs font-bold">
              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
              语音通话中 · {participants.length + 1} 人
            </div>
            <div className="flex gap-1.5">
              <button onClick={toggleMute}
                className={`p-1.5 rounded-full transition-colors ${muted ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              <button onClick={leaveCall} className="p-1.5 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors">
                <PhoneOff className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 bg-green-200/60 rounded-full text-green-800 font-medium">
              {muted ? <MicOff className="w-2.5 h-2.5" /> : <Mic className="w-2.5 h-2.5" />}
              {user.nickname}（我）
            </span>
            {participants.map(p => (
              <span key={p.userId} className="text-[11px] px-2 py-0.5 bg-white/70 rounded-full text-green-700 border border-green-100">{p.nickname}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
