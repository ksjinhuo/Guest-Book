import React, { useRef, useState, useImperativeHandle, forwardRef, useCallback } from 'react';

export type BrushShape = 'pen' | 'circle' | 'heart' | 'star' | 'flower' | 'diamond';

export interface DrawingCanvasRef {
  toDataURL: () => string;
  clear: () => void;
  isEmpty: () => boolean;
  undo: () => void;
  canUndo: () => boolean;
}

interface DrawingCanvasProps {
  width?: number;
  height?: number;
  className?: string;
  color?: string;
  lineWidth?: number;
  isEraser?: boolean;
  brushShape?: BrushShape;
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.3);
  ctx.bezierCurveTo(-s * 0.5, -s * 0.1, -s, -s * 0.6, 0, -s * 0.9);
  ctx.bezierCurveTo(s, -s * 0.6, s * 0.5, -s * 0.1, 0, s * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const outerR = size * 0.9, innerR = size * 0.38;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * size * 0.45, Math.sin(a) * size * 0.45, size * 0.28, size * 0.48, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.6, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function stamp(ctx: CanvasRenderingContext2D, shape: BrushShape, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.globalCompositeOperation = 'source-over';
  switch (shape) {
    case 'circle':
      ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill(); break;
    case 'heart': drawHeart(ctx, x, y, size); break;
    case 'star': drawStar(ctx, x, y, size); break;
    case 'flower': drawFlower(ctx, x, y, size); break;
    case 'diamond': drawDiamond(ctx, x, y, size); break;
  }
}

export const DrawingCanvas = forwardRef<DrawingCanvasRef, DrawingCanvasProps>(
  ({ width = 800, height = 600, className = '', color = '#000000', lineWidth = 5, isEraser = false, brushShape = 'pen' }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const historyRef = useRef<ImageData[]>([]);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);
    const [hasContent, setHasContent] = useState(false);
    const [, forceUpdate] = useState(0);

    const saveHistory = useCallback(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      if (historyRef.current.length >= 30) historyRef.current.shift();
      historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }, []);

    useImperativeHandle(ref, () => ({
      toDataURL: () => canvasRef.current?.toDataURL('image/png') ?? '',
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        saveHistory();
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
        setHasContent(false);
        forceUpdate(n => n + 1);
      },
      isEmpty: () => !hasContent,
      undo: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx || historyRef.current.length === 0) return;
        const prev = historyRef.current.pop()!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.putImageData(prev, 0, 0);
        setHasContent(historyRef.current.length > 0);
        forceUpdate(n => n + 1);
      },
      canUndo: () => historyRef.current.length > 0,
    }));

    const getPos = useCallback((e: React.MouseEvent | React.TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      let cx = 0, cy = 0;
      if ('touches' in e) {
        cx = e.touches[0]?.clientX ?? 0;
        cy = e.touches[0]?.clientY ?? 0;
      } else {
        cx = e.clientX; cy = e.clientY;
      }
      return { x: (cx - rect.left) * scaleX, y: (cy - rect.top) * scaleY };
    }, []);

    const startDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      saveHistory();
      isDrawingRef.current = true;
      const pos = getPos(e);
      lastPosRef.current = pos;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx) return;

      if (isEraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = lineWidth * 3;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pos.x, pos.y);
      } else if (brushShape === 'pen') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pos.x, pos.y);
      } else {
        stamp(ctx, brushShape, pos.x, pos.y, lineWidth * 5, color);
        setHasContent(true);
      }
    }, [saveHistory, getPos, isEraser, brushShape, color, lineWidth]);

    const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      if (!isDrawingRef.current) return;
      const pos = getPos(e);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx) return;

      if (isEraser || brushShape === 'pen') {
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else {
        const last = lastPosRef.current ?? pos;
        const dist = Math.hypot(pos.x - last.x, pos.y - last.y);
        const step = Math.max(lineWidth * 6, 14);
        if (dist >= step) {
          const steps = Math.max(1, Math.floor(dist / step));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            stamp(ctx, brushShape, last.x + (pos.x - last.x) * t, last.y + (pos.y - last.y) * t, lineWidth * 5, color);
          }
          lastPosRef.current = pos;
        }
      }
      setHasContent(true);
    }, [getPos, isEraser, brushShape, lineWidth, color]);

    const stopDraw = useCallback(() => {
      if (!isDrawingRef.current) return;
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) { ctx.closePath(); ctx.globalCompositeOperation = 'source-over'; }
      isDrawingRef.current = false;
      lastPosRef.current = null;
    }, []);

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={`touch-none cursor-crosshair ${className}`}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        onMouseDown={startDraw}
        onMouseMove={draw}
        onMouseUp={stopDraw}
        onMouseLeave={stopDraw}
        onTouchStart={startDraw}
        onTouchMove={draw}
        onTouchEnd={stopDraw}
        data-testid="drawing-canvas"
      />
    );
  }
);

DrawingCanvas.displayName = 'DrawingCanvas';
