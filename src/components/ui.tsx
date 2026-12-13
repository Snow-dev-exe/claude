import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { dismissToast, tap, useToasts } from '../lib/ui';

/* ---------- Heure courante, mise à jour régulièrement ---------- */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: number;
    const tick = () => {
      setNow(new Date());
      // Se cale sur le début de la seconde/minute suivante pour une horloge précise.
      t = window.setTimeout(tick, intervalMs - (Date.now() % intervalMs) + 5);
    };
    t = window.setTimeout(tick, intervalMs - (Date.now() % intervalMs) + 5);
    return () => window.clearTimeout(t);
  }, [intervalMs]);
  return now;
}

/* ---------- Carte qui s'incline en 3D ---------- */
export function TiltCard({ children, className = '', max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (x - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (y - r.top) / r.height));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)`;
        el.style.setProperty('--gx', `${px * 100}%`);
        el.style.setProperty('--gy', `${py * 100}%`);
      });
    };
    const onMove = (e: PointerEvent) => {
      el.classList.add('is-active');
      move(e.clientX, e.clientY);
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      el.classList.remove('is-active');
      el.style.transform = '';
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerup', onLeave);
    el.addEventListener('pointercancel', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerup', onLeave);
      el.removeEventListener('pointercancel', onLeave);
    };
  }, [max]);
  return (
    <div ref={ref} className={`card tilt ${className}`}>
      <div className="glare" />
      {children}
    </div>
  );
}

/* ---------- Interrupteur ---------- */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`switch ${on ? 'is-on' : ''}`}
      onClick={() => {
        tap();
        onChange(!on);
      }}
    />
  );
}

/* ---------- Feuille modale ---------- */
export function Sheet({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="sheet-grip" />
        <button className="btn-icon sheet-close" onClick={onClose} aria-label="Fermer">
          <Icon name="x" size={20} />
        </button>
        {children}
      </div>
    </>,
    document.body,
  );
}

/* ---------- Toasts ---------- */
export function Toasts() {
  const toasts = useToasts();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast is-${t.tone}`}>
          <Icon className="ic" name={t.tone === 'error' ? 'alert' : t.tone === 'info' ? 'sparkle' : 'check'} size={20} />
          <span>{t.text}</span>
          {t.action && (
            <button
              onClick={() => {
                t.action!.run();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------- Anneau de progression (compte à rebours) ---------- */
export function Ring({ progress, label }: { progress: number; label: string }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring-count" aria-hidden="true">
      <svg width="64" height="64" viewBox="0 0 64 64">
        <defs>
          <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe8b0" />
            <stop offset="1" stopColor="#e58f30" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,236,214,.12)" strokeWidth="4" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="url(#rg)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
      </svg>
      <span>{label}</span>
    </div>
  );
}

export function StatusDot({ status }: { status: 'ok' | 'warn' | 'error' | 'info' }) {
  return <span className={`status-dot ${status === 'ok' ? '' : `is-${status}`}`} />;
}
