"use client";

import { useEffect, useRef } from "react";

export type BackgroundTheme = "low" | "medium" | "high";

interface BinaryBackgroundProps {
  theme?: BackgroundTheme;
}

const THEME_PALETTES: Record<
  BackgroundTheme,
  { staticFill: string; bright: string; normal: string; bgFade: string }
> = {
  low: {
    staticFill: "rgba(74, 222, 128, 0.42)",
    bright: "rgba(187, 247, 208, 0.95)",
    normal: "rgba(34, 197, 94, 0.65)",
    bgFade: "rgba(5, 8, 6, 0.11)"
  },
  medium: {
    staticFill: "rgba(251, 191, 36, 0.42)",
    bright: "rgba(254, 240, 138, 0.95)",
    normal: "rgba(245, 158, 11, 0.68)",
    bgFade: "rgba(12, 9, 4, 0.11)"
  },
  high: {
    staticFill: "rgba(248, 113, 113, 0.45)",
    bright: "rgba(254, 202, 202, 0.96)",
    normal: "rgba(239, 68, 68, 0.72)",
    bgFade: "rgba(14, 5, 6, 0.11)"
  }
};

export function BinaryBackground({ theme = "low" }: BinaryBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<BackgroundTheme>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fontSize = 14;
    let width = 0;
    let height = 0;
    let columns = 0;
    let drops: number[] = [];
    let animationId = 0;
    let lastTick = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      columns = Math.ceil(width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * (height / fontSize));
    };

    const drawStatic = () => {
      const palette = THEME_PALETTES[themeRef.current];
      ctx.clearRect(0, 0, width, height);
      ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.fillStyle = palette.staticFill;
      const rows = Math.ceil(height / fontSize);
      for (let x = 0; x < columns; x++) {
        for (let y = 0; y < rows; y++) {
          if ((x + y) % 2 === 0) {
            const bit = (x * 7 + y * 13) % 2 === 0 ? "0" : "1";
            ctx.fillText(bit, x * fontSize, y * fontSize);
          }
        }
      }
    };

    const renderFrame = (timestamp: number) => {
      if (timestamp - lastTick >= 35) {
        lastTick = timestamp;
        const palette = THEME_PALETTES[themeRef.current];

        ctx.fillStyle = palette.bgFade;
        ctx.fillRect(0, 0, width, height);

        ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

        for (let i = 0; i < columns; i++) {
          const bit = Math.random() > 0.5 ? "1" : "0";
          const x = i * fontSize;
          const y = drops[i] * fontSize;

          ctx.fillStyle = Math.random() > 0.88 ? palette.bright : palette.normal;
          ctx.fillText(bit, x, y);

          if (y > height && Math.random() > 0.95) {
            drops[i] = 0;
          } else {
            drops[i] += 1.25;
          }
        }
      }
      animationId = window.requestAnimationFrame(renderFrame);
    };

    resize();
    if (reducedMotion.matches) {
      drawStatic();
    } else {
      animationId = window.requestAnimationFrame(renderFrame);
    }

    const onResize = () => {
      resize();
      if (reducedMotion.matches) {
        drawStatic();
      }
    };

    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (animationId) {
        window.cancelAnimationFrame(animationId);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="binary-canvas" aria-hidden="true" />;
}
