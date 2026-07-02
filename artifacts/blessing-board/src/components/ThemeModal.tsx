import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { useTheme, PRESETS, ThemeConfig } from '@/contexts/ThemeContext';

interface Props { onClose: () => void }

export default function ThemeModal({ onClose }: Props) {
  const { theme, setPreset, setCustomBlobs, activeBlobs } = useTheme();
  const [tab, setTab] = useState<'presets' | 'custom'>('presets');
  const [c1, setC1] = useState(activeBlobs[0]);
  const [c2, setC2] = useState(activeBlobs[1]);
  const [c3, setC3] = useState(activeBlobs[2]);

  const applyCustom = () => { setCustomBlobs([c1, c2, c3]); onClose(); };

  return (
    <div
      className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md bg-white/92 backdrop-blur-3xl rounded-t-3xl sm:rounded-3xl border border-white/60 shadow-2xl animate-in slide-in-from-bottom-6 duration-300 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <div>
            <h2 className="text-xl font-black tracking-tight">更换主题</h2>
            <p className="text-xs text-foreground/50 mt-0.5">背景会持续流动，充满活力</p>
          </div>
          <button onClick={onClose} className="glass-btn w-9 h-9 rounded-full flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        {/* Tabs */}
        <div className="flex mx-6 mb-4 bg-black/5 rounded-2xl p-1">
          {(['presets', 'custom'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all duration-200 ${tab === t ? 'bg-white shadow text-foreground' : 'text-foreground/50'}`}>
              {t === 'presets' ? '🎨 预设主题' : '✏️ 自定义颜色'}
            </button>
          ))}
        </div>

        <div className="px-6 pb-6">
          {tab === 'presets' ? (
            <div className="grid grid-cols-1 gap-3">
              {PRESETS.map(preset => (
                <button key={preset.id} onClick={() => { setPreset(preset); onClose(); }}
                  className="relative flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 overflow-hidden text-left"
                  style={{ borderColor: theme.preset.id === preset.id && !theme.customBlobs ? preset.blobs[0] : 'transparent', background: 'rgba(255,255,255,0.7)' }}>
                  {/* Mini liquid preview */}
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                    <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 20% 30%, ${preset.blobs[0]}cc, transparent 60%), radial-gradient(circle at 80% 70%, ${preset.blobs[1]}cc, transparent 60%), radial-gradient(circle at 50% 80%, ${preset.blobs[2]}aa, transparent 60%)` }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{preset.emoji}</span>
                      <span className="font-bold text-base">{preset.label}</span>
                    </div>
                    <div className="flex gap-1.5 mt-2">
                      {preset.blobs.map((b, i) => <div key={i} className="w-4 h-4 rounded-full border border-white/50" style={{ background: b }} />)}
                    </div>
                  </div>
                  {theme.preset.id === preset.id && !theme.customBlobs && (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: preset.blobs[0] }}>
                      <Check className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Live preview */}
              <div className="relative h-24 rounded-2xl overflow-hidden">
                <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 20% 30%, ${c1}cc, transparent 60%), radial-gradient(circle at 80% 70%, ${c2}cc, transparent 60%), radial-gradient(circle at 50% 80%, ${c3}aa, transparent 60%), #f8f8f8` }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white font-black text-lg drop-shadow-lg">预览效果</span>
                </div>
              </div>

              {[
                { label: '颜色 1', value: c1, set: setC1, hint: '主色' },
                { label: '颜色 2', value: c2, set: setC2, hint: '辅色' },
                { label: '颜色 3', value: c3, set: setC3, hint: '点缀色' },
              ].map(({ label, value, set, hint }) => (
                <div key={label} className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl border-2 border-white shadow-md cursor-pointer overflow-hidden flex-shrink-0 relative">
                    <div className="absolute inset-0" style={{ background: value }} />
                    <input type="color" value={value} onChange={e => set(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{label} <span className="text-foreground/40 font-normal">— {hint}</span></p>
                    <p className="text-xs text-foreground/50 font-mono">{value}</p>
                  </div>
                </div>
              ))}

              <button onClick={applyCustom}
                className="w-full py-3 rounded-2xl font-bold text-white transition-all duration-200 active:scale-[0.98]"
                style={{ background: `linear-gradient(135deg, ${c1}, ${c2}, ${c3})` }}>
                应用自定义颜色
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
