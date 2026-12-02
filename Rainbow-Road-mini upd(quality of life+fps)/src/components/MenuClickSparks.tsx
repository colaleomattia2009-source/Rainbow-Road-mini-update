import React, { useEffect, useRef, useState } from 'react';

interface StarParticle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rot: number;
  size: number;
  color: string;
}

const STAR_PALETTE = ['#facc15', '#22d3ee', '#ff2a85', '#a855f7', '#34d399', '#ffffff'];

interface MenuClickSparksProps {
  enabled: boolean;
}

export const MenuClickSparks: React.FC<MenuClickSparksProps> = ({ enabled }) => {
  const [stars, setStars] = useState<StarParticle[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (!enabled) {
      setStars([]);
      return;
    }

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, [role="tab"], select, input, a');
      if (!interactive) return;

      let originX = e.clientX;
      let originY = e.clientY;
      if (originX === 0 && originY === 0) {
        const rect = interactive.getBoundingClientRect();
        originX = rect.left + rect.width / 2;
        originY = rect.top + rect.height / 2;
      }

      const burstCount = 8;
      const spawned: StarParticle[] = [];
      for (let i = 0; i < burstCount; i++) {
        const angle = (i / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const dist = 24 + Math.random() * 32;
        spawned.push({
          id: nextIdRef.current++,
          x: originX,
          y: originY,
          tx: Math.round(Math.cos(angle) * dist),
          ty: Math.round(Math.sin(angle) * dist),
          rot: Math.round((Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 140)),
          size: 10 + Math.round(Math.random() * 6),
          color: STAR_PALETTE[(i + Math.floor(Math.random() * STAR_PALETTE.length)) % STAR_PALETTE.length],
        });
      }

      const ids = new Set(spawned.map((s) => s.id));
      setStars((prev) => [...prev.slice(-32), ...spawned]);

      const tid = window.setTimeout(() => {
        setStars((prev) => prev.filter((s) => !ids.has(s.id)));
      }, 560);
      timersRef.current.push(tid);
    };

    window.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('click', handleClick, true);
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, [enabled]);

  if (!enabled || stars.length === 0) return null;

  return (
    <div
      data-testid="menu-click-sparks"
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none overflow-hidden"
    >
      {stars.map((s) => (
        <svg
          key={s.id}
          viewBox="0 0 24 24"
          width={s.size}
          height={s.size}
          className="rr-click-star absolute"
          style={
            {
              left: `${s.x}px`,
              top: `${s.y}px`,
              '--tx': `${s.tx}px`,
              '--ty': `${s.ty}px`,
              '--rot': `${s.rot}deg`,
            } as React.CSSProperties
          }
        >
          <path
            d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
            fill={s.color}
          />
        </svg>
      ))}
    </div>
  );
};
