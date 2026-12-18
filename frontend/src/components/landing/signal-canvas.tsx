"use client";

import { useEffect, useRef } from "react";

interface PulsePacket {
  horizontal: boolean;
  lineIndex: number;
  pos: number;
  speed: number;
  length: number;
  alpha: number;
}

export function SignalCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gridSize = 64;
    let width = 0;
    let height = 0;
    let animId = 0;
    const pointer = { x: -9999, y: -9999 };
    const packets: PulsePacket[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seedPackets = () => {
      packets.length = 0;
      const count = 14;
      for (let i = 0; i < count; i++) {
        const horizontal = i % 2 === 0;
        const maxLines = Math.max(4, Math.floor((horizontal ? height : width) / gridSize));
        packets.push({
          horizontal,
          lineIndex: Math.floor(Math.random() * maxLines),
          pos: Math.random() * (horizontal ? width : height),
          speed: (0.45 + Math.random() * 0.75) * (Math.random() > 0.5 ? 1 : -1),
          length: 48 + Math.random() * 72,
          alpha: 0.25 + Math.random() * 0.4,
        });
      }
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const radial = ctx.createRadialGradient(width * 0.5, 140, 20, width * 0.5, 180, Math.max(width * 0.55, 420));
      radial.addColorStop(0, "rgba(0, 229, 153, 0.08)");
      radial.addColorStop(0.5, "rgba(0, 229, 153, 0.025)");
      radial.addColorStop(1, "rgba(5, 6, 8, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += gridSize) {
        const distX = Math.abs(pointer.x - x);
        const boost = distX < 140 ? (1 - distX / 140) * 0.07 : 0;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.032 + boost})`;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += gridSize) {
        const distY = Math.abs(pointer.y - y);
        const boost = distY < 140 ? (1 - distY / 140) * 0.07 : 0;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.032 + boost})`;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        for (const p of packets) {
          p.pos += p.speed;
          const limit = p.horizontal ? width : height;
          if (p.speed > 0 && p.pos - p.length > limit) {
            p.pos = -p.length;
            p.lineIndex = Math.floor(Math.random() * Math.max(4, Math.floor((p.horizontal ? height : width) / gridSize)));
          } else if (p.speed < 0 && p.pos + p.length < 0) {
            p.pos = limit + p.length;
            p.lineIndex = Math.floor(Math.random() * Math.max(4, Math.floor((p.horizontal ? height : width) / gridSize)));
          }

          const fixedCoord = p.lineIndex * gridSize + 0.5;
          if (p.horizontal) {
            const x1 = p.pos;
            const x2 = p.pos + (p.speed > 0 ? -p.length : p.length);
            const grad = ctx.createLinearGradient(x1, fixedCoord, x2, fixedCoord);
            grad.addColorStop(0, `rgba(0, 229, 153, ${p.alpha})`);
            grad.addColorStop(1, "rgba(0, 229, 153, 0)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x1, fixedCoord);
            ctx.lineTo(x2, fixedCoord);
            ctx.stroke();
          } else {
            const y1 = p.pos;
            const y2 = p.pos + (p.speed > 0 ? -p.length : p.length);
            const grad = ctx.createLinearGradient(fixedCoord, y1, fixedCoord, y2);
            grad.addColorStop(0, `rgba(0, 229, 153, ${p.alpha})`);
            grad.addColorStop(1, "rgba(0, 229, 153, 0)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(fixedCoord, y1);
            ctx.lineTo(fixedCoord, y2);
            ctx.stroke();
          }
        }
      }

      const bottomFade = ctx.createLinearGradient(0, height * 0.72, 0, height);
      bottomFade.addColorStop(0, "rgba(5, 6, 8, 0)");
      bottomFade.addColorStop(1, "rgba(5, 6, 8, 1)");
      ctx.fillStyle = bottomFade;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    seedPackets();
    drawFrame();

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
