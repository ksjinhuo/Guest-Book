import React from 'react';
import { useParams, useLocation } from 'wouter';
import { useGetRoomStats, getGetRoomStatsQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PenTool, BookOpen, Users } from 'lucide-react';

export default function Code() {
  const params = useParams();
  const code = params.code as string;
  const [, setLocation] = useLocation();

  const { data: stats } = useGetRoomStats(code, {
    query: { enabled: !!code, queryKey: getGetRoomStatsQueryKey(code), refetchInterval: 5000 },
  });

  const digits = code.split('');

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 animate-in fade-in slide-in-from-bottom-4 duration-400">

      <button onClick={() => setLocation('/')} className="fixed top-4 left-4 glass-btn p-2.5 rounded-full z-50 transition-all duration-200 active:scale-95">
        <ArrowLeft className="w-5 h-5 text-foreground/70" />
      </button>

      <div className="max-w-sm w-full mx-auto space-y-6 text-center">

        <div>
          <p className="text-sm font-semibold text-foreground/50 tracking-widest uppercase mb-1">九（30）班留言码</p>
          <h1 className="text-2xl font-bold text-foreground">毕业留言板</h1>
        </div>

        {/* Big code display */}
        <div className="glass-card p-8 space-y-4">
          <p className="text-xs text-foreground/40 font-semibold tracking-[0.3em] uppercase">留言码</p>
          <div className="flex justify-center gap-3">
            {digits.map((d, i) => (
              <div key={i} className="w-16 h-20 glass rounded-2xl flex items-center justify-center"
                style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.12), inset 0 2px 4px rgba(0,0,0,0.06)' }}>
                <span className="text-5xl font-black text-primary tabular-nums">{d}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-foreground/40">将此码告知同学，即可在手机查看所有留言</p>
          {stats !== undefined && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <div className="glass-btn px-4 py-2 rounded-full flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-foreground">已有 <span className="text-primary">{stats.totalEntries}</span> 位同学留言</span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button size="lg" className="w-full h-14 rounded-2xl text-base font-bold shadow-xl gap-2 transition-all duration-150 active:scale-[0.98]"
            onClick={() => setLocation(`/entry/${code}`)} data-testid="button-start-entry">
            <PenTool className="w-5 h-5" /> 开始录入留言
          </Button>
          <Button size="lg" variant="outline"
            className="w-full h-12 rounded-2xl font-semibold glass-btn border-0 gap-2 transition-all duration-150 active:scale-[0.98]"
            onClick={() => setLocation(`/view/${code}`)} data-testid="button-view-entries">
            <BookOpen className="w-5 h-5" /> 查看所有留言
          </Button>
        </div>

        <p className="text-xs text-foreground/30">by 闫</p>
      </div>
    </div>
  );
}
