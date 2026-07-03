import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { useListGalleryItems, getListGalleryItemsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload, ImageIcon, Film, Loader2, X, Download, Trash2, CheckCircle2, XCircle, ClipboardList, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useIsAdmin, getAdminToken } from '@/lib/adminState';

type Tab = 'photo' | 'video' | 'requests';

async function uploadFileToServer(file: File): Promise<{ objectPath: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/storage/uploads/file', { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Upload failed');
  return res.json();
}

function itemUrl(objectPath: string) { return `/api/storage${objectPath}`; }

interface GalleryReq { id: number; type: string; objectPath: string; fileName: string | null; requesterName: string; status: string; createdAt: string; }

// ── Request Modal (for regular users) ─────────────────────────────────────────
function UploadModal({ uploadType, onClose }: { uploadType: Tab; onClose: () => void }) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name.trim()) return;
    setLoading(true);
    try {
      const { objectPath } = await uploadFileToServer(file);
      const r = await fetch('/api/gallery/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: uploadType === 'photo' ? 'photo' : 'video', objectPath, fileName: file.name, requesterName: name.trim() }),
      });
      if (!r.ok) throw new Error();
      setDone(true);
    } catch { toast({ title: '提交失败', description: '请稍后重试', variant: 'destructive' }); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-sm bg-white/92 backdrop-blur-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-white/60 p-6 animate-in slide-in-from-bottom-4 duration-300">
        {done ? (
          <div className="text-center py-4 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
            <p className="font-black text-lg">申请已提交！</p>
            <p className="text-sm text-foreground/60">管理员审核通过后将出现在相册中</p>
            <Button className="w-full rounded-2xl" onClick={onClose}>好的</Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-black text-lg">申请上传{uploadType === 'photo' ? '照片' : '视频'}</h2>
                <p className="text-xs text-foreground/50 mt-0.5">上传申请将由管理员审核</p>
              </div>
              <button onClick={onClose} className="glass-btn p-2 rounded-full"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 mb-4">
              <span className="text-amber-500 text-base mt-0.5 flex-shrink-0">⚠️</span>
              <p className="text-xs text-amber-700 leading-relaxed">
                请勿上传内存占用过大的照片或视频，如有需要请联系作者
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground/60 mb-1.5 block">你的姓名</label>
                <input className="forum-input" placeholder="请输入真实姓名" value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground/60 mb-1.5 block">选择文件</label>
                {file ? (
                  <div className="flex items-center gap-2 p-3 rounded-2xl bg-primary/10 border border-primary/20">
                    <span className="flex-1 text-sm truncate text-foreground/70">{file.name}</span>
                    <button type="button" onClick={() => setFile(null)}><X className="w-4 h-4 text-foreground/40" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="w-full border-2 border-dashed border-black/15 rounded-2xl py-6 text-sm text-foreground/40 hover:border-primary/40 hover:text-primary transition-colors flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6" />点击选择{uploadType === 'photo' ? '图片' : '视频'}
                  </button>
                )}
                <input ref={fileRef} type="file" accept={uploadType === 'photo' ? 'image/*' : 'video/*'} className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
              </div>
              <Button type="submit" className="w-full rounded-2xl h-12 font-bold" disabled={!file || !name.trim() || loading}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />上传中...</> : '提交申请'}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

// ── Admin Direct Upload Modal ──────────────────────────────────────────────────
function AdminUploadModal({ uploadType, onClose, onSuccess }: { uploadType: Tab; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    try {
      const { objectPath } = await uploadFileToServer(file);
      const r = await fetch('/api/gallery/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': getAdminToken() ?? '' },
        body: JSON.stringify({ type: uploadType === 'photo' ? 'photo' : 'video', objectPath, fileName: file.name }),
      });
      if (!r.ok) throw new Error();
      toast({ title: '✅ 已直接添加到相册' });
      onSuccess();
      onClose();
    } catch { toast({ title: '上传失败', description: '请稍后重试', variant: 'destructive' }); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-sm bg-white/92 backdrop-blur-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-white/60 p-6 animate-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h2 className="font-black text-lg">直接上传{uploadType === 'photo' ? '照片' : '视频'}</h2>
            </div>
            <p className="text-xs text-amber-600/70 mt-0.5">管理员特权，无需审核</p>
          </div>
          <button onClick={onClose} className="glass-btn p-2 rounded-full"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {file ? (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200">
              <span className="flex-1 text-sm truncate text-foreground/70">{file.name}</span>
              <button type="button" onClick={() => setFile(null)}><X className="w-4 h-4 text-foreground/40" /></button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-amber-200 rounded-2xl py-8 text-sm text-amber-400 hover:border-amber-400 hover:text-amber-600 transition-colors flex flex-col items-center gap-2">
              <Upload className="w-7 h-7" />点击选择{uploadType === 'photo' ? '图片' : '视频'}
            </button>
          )}
          <input ref={fileRef} type="file" accept={uploadType === 'photo' ? 'image/*' : 'video/*'} className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
          <Button type="submit" className="w-full rounded-2xl h-12 font-bold bg-amber-500 hover:bg-amber-600" disabled={!file || loading}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />上传中...</> : '⚡ 直接添加到相册'}
          </Button>
        </form>
      </div>
    </div>
  );
}

function SlowNetworkTip({ onClose }: { onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[500] flex items-end justify-center p-4 bg-black/30 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/60 p-6 pb-7 animate-in slide-in-from-bottom-4 duration-300 text-center">
        <div className="text-4xl mb-3">📡</div>
        <h2 className="font-black text-lg mb-1.5">正在加载相册</h2>
        <p className="text-sm text-foreground/60 leading-relaxed">
          如果网速较慢，照片和视频<br />可能需要加载一会儿，请耐心等待～
        </p>
        <button onClick={onClose} className="mt-4 text-xs text-foreground/35 underline-offset-2 underline">我知道了</button>
      </div>
    </div>
  );
}

export default function Gallery() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<Tab>('photo');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showAdminUploadModal, setShowAdminUploadModal] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [requests, setRequests] = useState<GalleryReq[]>([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [showLoadingTip, setShowLoadingTip] = useState(true);

  const { data: allItems = [], isLoading } = useListGalleryItems(
    {}, { query: { queryKey: getListGalleryItemsQueryKey({}), refetchInterval: 10000 } }
  );
  const photoItems = allItems.filter(i => i.type === 'photo');
  const videoItems = allItems.filter(i => i.type === 'video');
  const items = tab === 'photo' ? photoItems : videoItems;

  const loadRequests = async () => {
    setReqLoading(true);
    try {
      const r = await fetch('/api/gallery/requests', { headers: { 'x-admin-token': getAdminToken() ?? '' } });
      if (r.ok) setRequests(await r.json());
    } finally { setReqLoading(false); }
  };

  const handleTabChange = (t: Tab) => { setTab(t); if (t === 'requests') loadRequests(); };

  const handleDeleteItem = async (id: number) => {
    if (!confirm('确定删除这张照片/视频？')) return;
    const r = await fetch(`/api/gallery/items/${id}`, { method: 'DELETE', headers: { 'x-admin-token': getAdminToken() ?? '' } });
    if (r.ok) { queryClient.invalidateQueries({ queryKey: getListGalleryItemsQueryKey({}) }); toast({ title: '已删除' }); }
  };

  const handleRequest = async (id: number, action: 'approve' | 'reject') => {
    const r = await fetch(`/api/gallery/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': getAdminToken() ?? '' },
      body: JSON.stringify({ action }),
    });
    if (r.ok) {
      toast({ title: action === 'approve' ? '✅ 已通过' : '❌ 已拒绝' });
      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: action === 'approve' ? 'approved' : 'rejected' } : req));
      if (action === 'approve') queryClient.invalidateQueries({ queryKey: getListGalleryItemsQueryKey({}) });
    }
  };

  const refreshGallery = () => queryClient.invalidateQueries({ queryKey: getListGalleryItemsQueryKey({}) });

  const tabs: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'photo', label: '照片', icon: <ImageIcon className="w-4 h-4" />, count: photoItems.length },
    { key: 'video', label: '视频', icon: <Film className="w-4 h-4" />, count: videoItems.length },
    ...(isAdmin ? [{ key: 'requests' as Tab, label: '申请管理', icon: <ClipboardList className="w-4 h-4" />, count: requests.filter(r => r.status === 'pending').length || undefined }] : []),
  ];

  const statusColor = (s: string) => s === 'pending' ? 'text-amber-600 bg-amber-50' : s === 'approved' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';
  const statusLabel = (s: string) => s === 'pending' ? '待审核' : s === 'approved' ? '已通过' : '已拒绝';

  return (
    <div className="min-h-[100dvh] flex flex-col animate-in fade-in duration-300">
      {showLoadingTip && <SlowNetworkTip onClose={() => setShowLoadingTip(false)} />}
      <header className="glass-header sticky top-0 z-20 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation('/')} className="glass-btn p-2 rounded-full active:scale-95">
              <ArrowLeft className="w-5 h-5 text-foreground/70" />
            </button>
            <div>
              <h1 className="text-base font-black text-foreground">九（30）班 · 班级相册</h1>
              <p className="text-xs text-foreground/50">照片与视频永久保存</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && <span className="flex items-center gap-1 text-xs bg-amber-500 text-white px-2 py-1 rounded-full font-bold"><ShieldCheck className="w-3.5 h-3.5" />管理员</span>}
            {isAdmin ? (
              <Button size="sm" className="rounded-full gap-1.5 shadow-md active:scale-95 bg-amber-500 hover:bg-amber-600" onClick={() => setShowAdminUploadModal(true)}>
                <Zap className="w-4 h-4" />直接上传
              </Button>
            ) : (
              <Button size="sm" className="rounded-full gap-1.5 shadow-md active:scale-95" onClick={() => setShowUploadModal(true)}>
                <Upload className="w-4 h-4" />申请上传
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-[57px] z-10 glass-header border-t border-white/20">
        <div className="max-w-5xl mx-auto flex px-4">
          {tabs.map(t => (
            <button key={t.key} onClick={() => handleTabChange(t.key)}
              className={`relative flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all duration-200 ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}>
              {t.icon}{t.label}
              {t.count !== undefined && <span className="text-xs opacity-60">({t.count})</span>}
              {t.key === 'requests' && requests.filter(r => r.status === 'pending').length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto w-full p-4">
        {tab === 'requests' ? (
          reqLoading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
              <ClipboardList className="w-12 h-12 text-foreground/20" />
              <p className="font-bold text-lg">暂无上传申请</p>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in duration-300">
              {requests.map(req => (
                <div key={req.id} className="glass-card p-4 rounded-2xl flex gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-black/5 flex-shrink-0">
                    {req.type === 'photo' ? <img src={itemUrl(req.objectPath)} alt="" className="w-full h-full object-cover" /> : <video src={itemUrl(req.objectPath)} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm truncate">{req.fileName ?? '未命名'}</p>
                        <p className="text-xs text-foreground/50 mt-0.5">申请人：{req.requesterName} · {req.type === 'photo' ? '照片' : '视频'}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${statusColor(req.status)}`}>{statusLabel(req.status)}</span>
                    </div>
                    {req.status === 'pending' && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => handleRequest(req.id, 'approve')}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-green-500 text-white text-xs font-bold active:scale-95 transition-all">
                          <CheckCircle2 className="w-3.5 h-3.5" />同意
                        </button>
                        <button onClick={() => handleRequest(req.id, 'reject')}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-red-400 text-white text-xs font-bold active:scale-95 transition-all">
                          <XCircle className="w-3.5 h-3.5" />拒绝
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="glass w-20 h-20 rounded-full flex items-center justify-center">
              {tab === 'photo' ? <ImageIcon className="w-9 h-9 text-primary" /> : <Film className="w-9 h-9 text-primary" />}
            </div>
            <p className="font-black text-lg text-foreground">还没有{tab === 'photo' ? '照片' : '视频'}</p>
            <p className="text-sm text-foreground/50">
              {isAdmin ? '点击右上角「直接上传」添加' : '点击右上角「申请上传」添加'}
            </p>
          </div>
        ) : tab === 'photo' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-in fade-in duration-300">
            {items.map(item => (
              <div key={item.id} className="relative group aspect-square">
                <button onClick={() => setLightbox(itemUrl(item.objectPath))}
                  className="w-full h-full glass-card overflow-hidden rounded-2xl transition-all duration-200 active:scale-95 hover:scale-[1.02] hover:shadow-2xl">
                  <img src={itemUrl(item.objectPath)} alt={item.fileName ?? ''} className="w-full h-full object-cover" loading="lazy" />
                </button>
                {isAdmin && (
                  <button onClick={() => handleDeleteItem(item.id)}
                    className="absolute top-1.5 right-1.5 w-7 h-7 bg-red-500 text-white rounded-full items-center justify-center hidden group-hover:flex shadow-lg active:scale-90">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-300">
            {items.map(item => (
              <div key={item.id} className="relative group glass-card overflow-hidden rounded-2xl">
                <video src={itemUrl(item.objectPath)} controls className="w-full max-h-64 object-contain bg-black/20" preload="metadata" />
                {item.fileName && <p className="px-4 py-2 text-xs text-foreground/50 truncate">{item.fileName}</p>}
                {isAdmin && (
                  <button onClick={() => handleDeleteItem(item.id)}
                    className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full items-center justify-center hidden group-hover:flex shadow-lg active:scale-90">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setLightbox(null)}>
          <div className="absolute top-4 right-4 flex gap-2" onClick={e => e.stopPropagation()}>
            <a href={lightbox} download className="glass-btn p-2 rounded-full flex items-center justify-center" title="下载">
              <Download className="w-5 h-5 text-white" />
            </a>
            <button className="glass-btn p-2 rounded-full" onClick={() => setLightbox(null)}><X className="w-5 h-5 text-white" /></button>
          </div>
          <img src={lightbox} alt="" className="max-w-[92vw] max-h-[88dvh] object-contain rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {showUploadModal && <UploadModal uploadType={tab === 'requests' ? 'photo' : tab} onClose={() => setShowUploadModal(false)} />}
      {showAdminUploadModal && <AdminUploadModal uploadType={tab === 'requests' ? 'photo' : tab} onClose={() => setShowAdminUploadModal(false)} onSuccess={refreshGallery} />}
    </div>
  );
}
