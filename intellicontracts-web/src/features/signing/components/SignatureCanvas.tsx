"use client";

import React, { useRef, useState, useEffect } from "react";
import { hashData } from "../../crypto/engine/webCrypto";

interface SignatureCanvasProps {
  readonly onSignatureCaptured: (dataUrl: string, hashSha256: string) => void;
}

export const SignatureCanvas: React.FC<Readonly<SignatureCanvasProps>> = ({
  onSignatureCaptured,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#38bdf8";
  }, []);

  const getCoordinates = (
    e:
      React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    const mouseEvent = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: mouseEvent.clientX - rect.left,
      y: mouseEvent.clientY - rect.top,
    };
  };

  const startDrawing = (
    e:
      React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (
    e:
      React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const confirmSignature = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) return;
    const dataUrl = canvas.toDataURL("image/webp");
    const hashSha256 = await hashData(dataUrl);
    onSignatureCaptured(dataUrl, hashSha256);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="border-2 border-dashed border-border rounded-2xl p-2 bg-canvas shadow-inner">
        <canvas
          ref={canvasRef}
          width={500}
          height={180}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full touch-none bg-surface rounded-xl cursor-crosshair border border-border"
        />
      </div>
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={clearCanvas}
          className="px-4 py-2 text-xs font-semibold text-ink-muted bg-surface-elevated hover:bg-slate-700 border border-border rounded-xl transition cursor-pointer"
        >
          Clear
        </button>
        <button
          type="button"
          disabled={!hasDrawn}
          onClick={confirmSignature}
          className="px-5 py-2 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition shadow-sm cursor-pointer"
        >
          Bind Visual Signature
        </button>
      </div>
    </div>
  );
};
