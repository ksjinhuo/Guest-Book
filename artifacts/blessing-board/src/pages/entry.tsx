import React, { useRef, useState, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { useGetRoom, useCreateEntry, useGetRoomStats, getGetRoomStatsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { DrawingCanvas, DrawingCanvasRef } from '@/components/DrawingCanvas';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Eraser, CheckCircle2, ArrowLeft, ArrowRight, Loader2, Undo2, Trash2 } from 'lucide-react';

const COLORS = [
  '#1a1a1a', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#a855f7', '#ec4899',
];


export default function Entry() {
  const params = useParams();
  const code = params.code as string;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: room, isLoading: isRoomLoading, isError: isRoomError } = useGetRoom(code, {
    query: { enabled: !!code, queryKey: ['getRoom', code] },
  });
  const { data: stats } = useGetRoomStats(code, {
    query: { enabled: !!code, queryKey: getGetRoomStatsQueryKey(code) },
  });
  const createEntry = useCreateEntry();

  const blessingRef = useRef<DrawingCanvasRef>(null);
  const signatureRef = useRef<DrawingCanvasRef>(null);

  const [color, setColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState([5]);
  const [isEraser, setIsEraser] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [alert, setAlert] = useState<{ icon: string; title: string; desc: string } | null>(null);

  useEffect(() => {
    if (isRoomError) {
      setAlert({ icon: '🔑', title: '留言码无效', desc: '请检查留言码后重试' });
    }
  }, [isRoomError]);

  const handleSubmit = () => {
    if (!blessingRef.current || !signatureRef.current) return;
    if (blessingRef.current.isEmpty()) {
      setAlert({ icon: '✏️', title: '还没写祝福呢', desc: '在画布上写下你的祝福再提交吧！' });
      return;
    }
    if (signatureRef.current.isEmpty()) {
      setAlert({ icon: '🖊️', title: '别忘了签名', desc: '在下方签上你的大名吧！' });
      return;
    }

    setIsSubmitting(true);
    createEntry.mutate(
      { code, data: { blessingImage: blessingRef.current.toDataURL(), signatureImage: signatureRef.current.toDataURL() } },
      {
        onSuccess: () => {
          setIsSubmitting(false);
          setShowSuccess(true);
          blessingRef.current?.clear();
          signatureRef.current?.clear();
          queryClient.invalidateQueries({ queryKey: getGetRoomStatsQueryKey(code) });
          setTimeout(() => setShowSuccess(false), 2500);
        },
        onError: () => {
          setIsSubmitting(false);
          setAlert({ icon: '⚠️', title: '保存失败', desc: '网络好像出了点问题，请重试' });
        },
      }
    );
  };

  if (isRoomLoading || !room) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-[100dvh] flex flex-col animate-in fade-in duration-300">

      {/* Apple-style glass alert */}
      {alert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setAlert(null)}
        >
          <div
            className="mx-6 w-full max-w-[280px] rounded-3xl border border-white/50 bg-white/70 shadow-2xl backdrop-blur-2xl animate-in zoom-in-95 fade-in duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex flex-col items-center gap-2 px-6 pb-5 pt-7 text-center">
              <span className="text-4xl leading-none">{alert.icon}</span>
              <p className="mt-1 text-[17px] font-semibold tracking-tight text-gray-900">{alert.title}</p>
              <p className="text-[13px] text-gray-500 leading-snug">{alert.desc}</p>
            </div>
            <div className="border-t border-black/10">
              <button
                className="w-full rounded-b-3xl py-3.5 text-[17px] font-semibold text-blue-500 transition-colors active:bg-black/5"
                onClick={() => {
                  setAlert(null);
                  if (isRoomError) setLocation('/');
                }}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="glass-header sticky top-0 z-20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => setLocation(`/code/${code}`)} className="glass-btn p-2 rounded-full transition-all duration-200 active:scale-95">
            <ArrowLeft className="w-4 h-4 text-foreground/70" />
          </button>
          <div>
            <p className="text-xs text-foreground/50 font-semibold tracking-widest">留言码 · {code}</p>
            <p className="text-sm font-bold text-foreground">已收集 <span className="text-primary">{stats?.totalEntries ?? 0}</span> 份祝福</p>
          </div>
        </div>
        <button onClick={() => setLocation(`/view/${code}`)} className="glass-btn px-3 py-2 rounded-full flex items-center gap-1.5 text-sm font-semibold transition-all duration-200 active:scale-95">
          查看留言 <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col md:flex-row gap-4 p-4 min-h-0">

        {/* Blessing canvas column */}
        <div className="flex-1 flex flex-col gap-3 min-h-0">

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2">

            {/* Colors */}
            <div className="glass flex items-center gap-1.5 px-3 py-2 rounded-2xl">
              {COLORS.map(c => (
                <button key={c} onClick={() => { setColor(c); setIsEraser(false); }}
                  className={`w-6 h-6 rounded-full border-2 transition-all duration-150 active:scale-90 ${color === c && !isEraser ? 'scale-125 border-white shadow-md' : 'border-white/0 hover:scale-110'}`}
                  style={{ background: c }} />
              ))}
            </div>

            {/* Size */}
            <div className="glass flex items-center gap-2 px-3 py-2 rounded-2xl min-w-[120px]">
              <div className="bg-foreground rounded-full shrink-0 transition-all duration-150"
                style={{ width: Math.min(brushSize[0], 16), height: Math.min(brushSize[0], 16) }} />
              <Slider value={brushSize} onValueChange={setBrushSize} max={24} min={2} step={1} className="w-full" />
            </div>

            {/* Eraser / Undo / Clear */}
            <div className="glass flex items-center gap-1 px-2 py-1.5 rounded-2xl">
              <button onClick={() => setIsEraser(e => !e)} title="橡皮擦"
                className={`p-1.5 rounded-xl transition-all duration-150 active:scale-90 ${isEraser ? 'bg-primary text-primary-foreground' : 'hover:bg-white/40 text-foreground/60'}`}>
                <Eraser className="w-4 h-4" />
              </button>
              <button onClick={() => blessingRef.current?.undo()} title="撤销"
                className="p-1.5 rounded-xl hover:bg-white/40 text-foreground/60 transition-all duration-150 active:scale-90">
                <Undo2 className="w-4 h-4" />
              </button>
              <button onClick={() => blessingRef.current?.clear()} title="清空"
                className="p-1.5 rounded-xl hover:bg-white/40 text-foreground/60 transition-all duration-150 active:scale-90">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Canvas — fills remaining height */}
          <div className="canvas-container relative" style={{ flex: '1 1 0', minHeight: 'min(55dvh, 500px)' }}>
            {showSuccess && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm animate-in fade-in zoom-in duration-300 gap-3">
                <CheckCircle2 className="w-14 h-14 text-primary" />
                <p className="text-xl font-bold text-foreground">已保存！请传递给下一位</p>
              </div>
            )}
            <DrawingCanvas
              ref={blessingRef}
              width={1200} height={900}
              color={color}
              lineWidth={brushSize[0]}
              isEraser={isEraser}
            />
          </div>
        </div>

        {/* Right column: Signature + actions */}
        <div className="md:w-72 shrink-0 flex flex-col md:self-stretch">

          {/* Vertically centered signature */}
          <div className="flex-1 flex flex-col justify-center gap-3 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">签下大名</h2>
              <div className="flex gap-1">
                <button onClick={() => signatureRef.current?.undo()} title="撤销"
                  className="glass-btn p-1.5 rounded-xl text-foreground/50 transition-all duration-150 active:scale-90">
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => signatureRef.current?.clear()} title="清空"
                  className="glass-btn p-1.5 rounded-xl text-foreground/50 transition-all duration-150 active:scale-90">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="canvas-container relative" style={{ height: 160 }}>
              <DrawingCanvas
                ref={signatureRef}
                width={600} height={240}
                color="#1a1a1a"
                lineWidth={5}
              />
              <p className="absolute bottom-2 right-3 text-xs text-foreground/20 pointer-events-none select-none">在此签名</p>
            </div>
          </div>

          {/* Action buttons pinned to bottom */}
          <div className="space-y-3 pb-2">
            <Button size="lg" className="w-full h-14 rounded-2xl text-base font-bold shadow-xl transition-all duration-150 active:scale-95"
              onClick={handleSubmit} disabled={isSubmitting || showSuccess} data-testid="button-submit">
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />保存中...</> : '提交并继续'}
            </Button>
            <Button variant="outline" size="lg"
              className="w-full h-12 rounded-2xl font-semibold glass-btn border-0 transition-all duration-150 active:scale-95"
              onClick={() => setLocation(`/code/${code}`)} data-testid="button-done">
              完成录入
            </Button>
          </div>
        </div>

      </main>
    </div>
  );
}
