import React, { useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { useListGalleryItems, useCreateGalleryItem, getListGalleryItemsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload, ImageIcon, Film, Loader2, X, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type Tab = 'photo' | 'video';

async function uploadFileToServer(file: File): Promise<{ objectPath: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/storage/uploads/file', { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Upload failed');
  return res.json();
}

function itemUrl(objectPath: string) {
  return `/api/storage${objectPath}`;
}

export default function Gallery() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('photo');
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createGalleryItem = useCreateGalleryItem();

  const { data: allItems = [], isLoading } = useListGalleryItems(
    {},
    { query: { queryKey: getListGalleryItemsQueryKey({}), refetchInterval: 10000 } }
  );
  const photoItems = allItems.filter(i => i.type === 'photo');
  const videoItems = allItems.filter(i => i.type === 'video');
  const items = tab === 'photo' ? photoItems : videoItems;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    let successCount = 0;
    for (const file of files) {
      try {
        const { objectPath } = await uploadFileToServer(file);
        await new Promise<void>((resolve, reject) =>
          createGalleryItem.mutate(
            { data: { type: tab, objectPath, fileName: file.name } },
            {
              onSuccess: () => { successCount++; resolve(); },
              onError: reject,
            }
          )
        );
      } catch {
        toast({ title: `上传失败: ${file.name}`, variant: 'destructive' });
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (successCount > 0) {
      queryClient.invalidateQueries({ queryKey: getListGalleryItemsQueryKey({}) });
      toast({ title: `成功上传 ${successCount} 个文件` });
    }
  };

  const accept = tab === 'photo' ? 'image/*' : 'video/*';

  return (
    <div className="min-h-[100dvh] flex flex-col animate-in fade-in duration-300">
      {/* Header */}
      <header className="glass-header sticky top-0 z-20 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation('/')} className="glass-btn p-2 rounded-full transition-all duration-200 active:scale-95">
              <ArrowLeft className="w-5 h-5 text-foreground/70" />
            </button>
            <div>
              <h1 className="text-base font-bold text-foreground">九（30）班 · 班级相册</h1>
              <p className="text-xs text-foreground/50">照片与视频永久保存，所有人可见</p>
            </div>
          </div>
          <Button size="sm" className="rounded-full gap-1.5 shadow-md active:scale-95 transition-all duration-150"
            onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? '上传中...' : '上传'}
          </Button>
          <input ref={fileInputRef} type="file" accept={accept} multiple className="hidden" onChange={handleFileChange} />
        </div>
      </header>

      {/* Tabs */}
      <div className="sticky top-[57px] z-10 glass-header border-t border-white/20">
        <div className="max-w-5xl mx-auto flex px-4">
          {(['photo', 'video'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all duration-200 ${tab === t ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}>
              {t === 'photo' ? <ImageIcon className="w-4 h-4" /> : <Film className="w-4 h-4" />}
              {t === 'photo' ? '照片' : '视频'}
              <span className="text-xs opacity-60">({t === 'photo' ? photoItems.length : videoItems.length})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full p-4">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="glass w-20 h-20 rounded-full flex items-center justify-center">
              {tab === 'photo' ? <ImageIcon className="w-9 h-9 text-primary" /> : <Film className="w-9 h-9 text-primary" />}
            </div>
            <p className="font-bold text-lg text-foreground">还没有{tab === 'photo' ? '照片' : '视频'}</p>
            <p className="text-sm text-foreground/50">点击右上角「上传」按钮添加</p>
          </div>
        ) : tab === 'photo' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-in fade-in duration-300">
            {items.map(item => (
              <button key={item.id} onClick={() => setLightbox(itemUrl(item.objectPath))}
                className="aspect-square glass-card overflow-hidden rounded-2xl transition-all duration-200 active:scale-95 hover:scale-[1.02] hover:shadow-2xl">
                <img src={itemUrl(item.objectPath)} alt={item.fileName ?? ''} className="w-full h-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-300">
            {items.map(item => (
              <div key={item.id} className="glass-card overflow-hidden rounded-2xl">
                <video src={itemUrl(item.objectPath)} controls className="w-full max-h-64 object-contain bg-black/20" preload="metadata" />
                {item.fileName && <p className="px-4 py-2 text-xs text-foreground/50 truncate">{item.fileName}</p>}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setLightbox(null)}>
          <div className="absolute top-4 right-4 flex gap-2" onClick={e => e.stopPropagation()}>
            <a href={lightbox} download
              className="glass-btn p-2 rounded-full flex items-center justify-center"
              title="下载照片">
              <Download className="w-5 h-5 text-white" />
            </a>
            <button className="glass-btn p-2 rounded-full" onClick={() => setLightbox(null)} title="关闭">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
          <img src={lightbox} alt="" className="max-w-[92vw] max-h-[88dvh] object-contain rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
