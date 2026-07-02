import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';

export default function LiquidBackground() {
  const { activeBlobs } = useTheme();
  return (
    <div className="liquid-bg" aria-hidden="true">
      <div className="lb-base" />
      <div className="lb-blob lb-blob-1" style={{ background: activeBlobs[0] }} />
      <div className="lb-blob lb-blob-2" style={{ background: activeBlobs[1] }} />
      <div className="lb-blob lb-blob-3" style={{ background: activeBlobs[2] }} />
    </div>
  );
}
