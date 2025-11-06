"use client";

import createGlobe, { type Globe as GlobeType } from "cobe";
import { useEffect, useRef } from "react";
import { useSpring } from "react-spring";
import { cn } from "@/lib/utils";

type GlobeProps = {
  className?: string;
};

export default function Globe({ className }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const globeRef = useRef<GlobeType | null>(null);
  const pointerInteracting = useRef<number | null>(null);
  const pointerInteractionMovement = useRef(0);
  const [{ r }, api] = useSpring(() => ({
    r: 0,
    config: { mass: 1, tension: 280, friction: 40, precision: 0.001 },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let phi = 0;
    let width = 0;

    const handleResize = () => {
      const element = containerRef.current ?? canvas;
      if (!element) return;
      width = element.offsetWidth;
      const resolution = Math.max(1, Math.round(width * 2));
      canvas.width = resolution;
      canvas.height = resolution;
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    const globe = createGlobe(canvas, {
      width: Math.max(1, Math.round(width * 2)),
      height: Math.max(1, Math.round(width * 2)),
      devicePixelRatio: 2,
      phi: 0,
      theta: 0.3,
      dark: 1,
      diffuse: 1.2,
      mapSamples: 16000,
      mapBrightness: 6,
      baseColor: [0.22, 0.27, 0.35],
      markerColor: [0.0, 0.65, 0.85],
      glowColor: [1, 1, 1],
      markers: [{ location: [47.6062, -122.3321], size: 0.12 }],
      onRender: (state) => {
        if (!pointerInteracting.current) {
          phi += 0.005;
        }
        state.phi = phi + r.get();
        state.width = Math.max(1, Math.round(width * 2));
        state.height = Math.max(1, Math.round(width * 2));
      },
    });

    globeRef.current = globe;
    canvas.style.cursor = "grab";
    const showTimeout = window.setTimeout(() => {
      canvas.style.opacity = "1";
    }, 300);

    return () => {
      window.clearTimeout(showTimeout);
      globe.destroy();
      window.removeEventListener("resize", handleResize);
    };
  }, [r]);

  return (
    <div
      ref={containerRef}
      className={cn("relative aspect-square w-full", className)}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          contain: "layout paint size",
          opacity: 0,
          transition: "opacity 0.8s ease",
        }}
        onPointerDown={(event) => {
          pointerInteracting.current =
            event.clientX - pointerInteractionMovement.current;
          canvasRef.current?.style &&
            (canvasRef.current.style.cursor = "grabbing");
        }}
        onPointerUp={() => {
          pointerInteracting.current = null;
          canvasRef.current?.style && (canvasRef.current.style.cursor = "grab");
        }}
        onPointerOut={() => {
          pointerInteracting.current = null;
          canvasRef.current?.style && (canvasRef.current.style.cursor = "grab");
        }}
        onMouseMove={(event) => {
          if (pointerInteracting.current !== null) {
            const delta = event.clientX - pointerInteracting.current;
            pointerInteractionMovement.current = delta;
            api.start({ r: delta / 200 });
          }
        }}
        onTouchMove={(event) => {
          if (pointerInteracting.current !== null && event.touches[0]) {
            const delta = event.touches[0].clientX - pointerInteracting.current;
            pointerInteractionMovement.current = delta;
            api.start({ r: delta / 100 });
          }
        }}
      />
    </div>
  );
}
