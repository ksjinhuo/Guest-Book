import React, { useState } from 'react';
import { X, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props { onClose: () => void }

export default function FeedbackModal({ onClose }: Props) {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;
    setLoading(true); setErr('');
    try {
      const r = await fetch('/api/forum/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), content: content.trim() }),
      });
      if (!r.ok) throw new Error();
      setDone(true);
    } catch { setErr('提交失败，请稍后重试'); }
    finally { setLoading(false); }
  };

  return (
    <div
      className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-sm bg-white/92 backdrop-blur-3xl rounded-t-3xl sm:rounded-3xl border border-white/60 shadow-2xl p-6 animate-in slide-in-from-bottom-6 duration-300">
        {done ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <p className="font-black text-xl">感谢你的反馈！</p>
              <p className="text-sm text-foreground/50 mt-1">我们会认真看哒 💪</p>
            </div>
            <Button className="w-full rounded-2xl" onClick={onClose}>关闭</Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/15 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-black text-lg leading-tight">意见反馈</h2>
                  <p className="text-xs text-foreground/50">管理员可以看到你的反馈</p>
                </div>
              </div>
              <button onClick={onClose} className="glass-btn w-9 h-9 rounded-full flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground/60 mb-1.5 block">你的姓名</label>
                <input className="forum-input" placeholder="请输入你的名字" value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground/60 mb-1.5 block">反馈内容</label>
                <textarea className="forum-input resize-none" rows={4} placeholder="说说你的想法、建议或者遇到的问题..." value={content} onChange={e => setContent(e.target.value)} required />
              </div>
              {err && <p className="text-xs text-red-500 text-center">{err}</p>}
              <Button type="submit" className="w-full rounded-2xl h-12 font-bold" disabled={loading || !name.trim() || !content.trim()}>
                {loading ? '提交中...' : (<><Send className="w-4 h-4 mr-2" />发送反馈</>)}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
