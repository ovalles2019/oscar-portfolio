'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useTheme } from './theme-provider';
import { draw as drawDallas } from './dallas';
import { drawMesh } from './mesh';

export default function Orbit({ scene = 'dallas' }: { scene?: 'dallas' | 'mesh' }) {
  const mesh = scene === 'mesh';
  const label = mesh ? 'experience background' : 'animation';
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  const pitchOffset = useRef(0);
  const [paused, setPaused] = useState<boolean | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const draw = mesh ? drawMesh : drawDallas;
    const el = canvas.current!;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, frame = 0, last = 0, target = pitchOffset.current;
    function render() {
      draw(ctx!, phase.current, pitchOffset.current, theme === 'light');
    }
    function tick(now: number) {
      if (now - last >= 32) {
        phase.current += Math.min(now - last, 60) * (mesh ? .00028 : .001);
        pitchOffset.current += (target - pitchOffset.current) * .07;
        last = now;
        render();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !(paused ?? reduced.matches)) {
        frame = requestAnimationFrame(tick);
      }
    }
    function pointer(e: PointerEvent) {
      target = (e.clientY / window.innerHeight - .5) * .45;
    }
    const resize = new ResizeObserver(() => {
      el.width = el.height = Math.min(1280, el.offsetWidth * Math.min(devicePixelRatio, 2));
      render();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(el);
    observer.observe(el);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pointermove', pointer);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', pointer);
    };
  }, [paused, theme, mesh]);

  return (
    <div className={mesh ? 'experience-mesh' : 'orbit'} data-scene={scene}>
      <canvas ref={canvas} aria-hidden/>
      <button className="control" data-paused={paused ?? 'auto'}
        onClick={() => setPaused(!(paused ?? matchMedia('(prefers-reduced-motion: reduce)').matches))}>
        <span className="pause"><Pause size={14}/><span className="sr-only">Pause {label}</span></span>
        <span className="play"><Play size={14}/><span className="sr-only">Play {label}</span></span>
      </button>
    </div>
  );
}
