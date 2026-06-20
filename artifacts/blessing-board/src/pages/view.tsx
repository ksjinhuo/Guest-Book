import React, { useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useListEntries, useGetRoom, useGetRoomStats, getListEntriesQueryKey, getGetRoomStatsQueryKey } from '@workspace/api-client-react';
import { ArrowLeft, Loader2, ImageIcon, Users } from 'lucide-react';

export default function View() {
  const params = useParams();
  const code = params.code as string;
  const [, setLocation] = useLocation();

  const { data: room, isError: isRoomError } = useGetRoom(code, {
    query: { enabled: !!code, queryKey: ['getRoom', code] },
  });
  const { data: entries, isLoading } = useListEntries(code, {
    query: { enabled: !!code, queryKey: getListEntriesQueryKey(code), refetchInterval: 5000 },
  });
  const { data: stats } = useGetRoomStats(code, {
    query: { enabled: !!code, queryKey: getGetRoomStatsQueryKey(code), refetchInterval: 5000 },
  });

  useEffect(() => {
    if (isRoomError) setLocation('/');
  }, [isRoomError, setLocation]);

  if (isLoading || !room) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-foreground/50 font-medium text-sm">加载留言中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh]">

      {/* Header */}
      <header className="glass-header sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLocation(`/code/${code}`)}
              className="glass-btn p-2 rounded-full"
            >
              <ArrowLeft className="w-5 h-5 text-foreground/70" />
            </button>
            <div>
              <p className="text-xs text-foreground/50 font-semibold tracking-widest">留言码 · {code}</p>
              <p className="text-sm font-bold text-foreground">九（30）班毕业留言板</p>
            </div>
          </div>
          {stats !== undefined && (
            <div className="glass-btn px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">{stats.totalEntries} 份</span>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto p-4 pb-20">
        {!entries || entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
            <div className="glass w-24 h-24 rounded-full flex items-center justify-center">
              <ImageIcon className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">还没有留言</h2>
            <p className="text-foreground/50 text-sm">分享留言码 <span className="font-mono font-bold text-primary">{code}</span> 开始收集祝福</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6 pt-4">
            {entries.map((entry, i) => (
              <div
                key={entry.id}
                className="animate-in fade-in slide-in-from-bottom-6"
                style={{ animationDelay: `${Math.min(i * 80, 400)}ms`, animationFillMode: 'both' }}
              >
                <div className="glass-card overflow-hidden">
                  {/* Blessing drawing */}
                  <div className="p-3">
                    <div className="aspect-[4/3] w-full bg-white rounded-2xl overflow-hidden flex items-center justify-center border border-black/4">
                      <img
                        src={entry.blessingImage}
                        alt="祝福"
                        className="w-full h-full object-contain p-3"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  {/* Signature row */}
                  <div className="px-5 py-3 flex items-end justify-between border-t border-white/30">
                    <span className="text-xs text-foreground/40">
                      {new Date(entry.createdAt).toLocaleDateString('zh-CN', {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                    <div className="h-14 w-28 flex items-end justify-end">
                      <img
                        src={entry.signatureImage}
                        alt="签名"
                        className="max-w-full max-h-full object-contain drop-shadow-sm"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
