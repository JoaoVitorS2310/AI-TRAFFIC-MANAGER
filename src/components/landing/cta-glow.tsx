"use client";

import { useEffect, useRef } from "react";

/** Três brilhos que seguem o ponteiro em velocidades diferentes, como na referência. */
export function CtaGlow() {
  const layerRef = useRef<HTMLDivElement>(null);
  const blobsRef = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const layer = layerRef.current;
    const host = layer?.parentElement;
    if (!layer || !host) return;

    function onMove(event: PointerEvent) {
      const rect = host!.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      blobsRef.current.forEach((blob, index) => {
        if (!blob) return;
        const factor = 0.12 + index * 0.1;
        blob.style.transform = `translate3d(${(dx * factor).toFixed(1)}px, ${(dy * factor).toFixed(1)}px, 0)`;
      });
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span
        ref={(node) => { blobsRef.current[0] = node; }}
        className="absolute -left-24 -top-32 size-[26rem] rounded-full bg-glow-a opacity-45 blur-3xl transition-transform duration-500 ease-out"
      />
      <span
        ref={(node) => { blobsRef.current[1] = node; }}
        className="absolute -bottom-40 -right-20 size-[24rem] rounded-full bg-glow-b opacity-45 blur-3xl transition-transform duration-700 ease-out"
      />
      <span
        ref={(node) => { blobsRef.current[2] = node; }}
        className="absolute left-1/3 top-1/4 size-[20rem] rounded-full bg-glow-c opacity-35 blur-3xl transition-transform duration-[900ms] ease-out"
      />
    </div>
  );
}
