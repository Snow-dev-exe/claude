import { useEffect, useRef, useState } from 'react';
import type { EmblemLayout, KairosScene } from '../three/KairosScene';
import { reportError } from '../lib/errors';
import { healthEnv } from '../lib/health';
import { createStore, useStore } from '../lib/store';

/** Accès global pour déclencher la célébration depuis n'importe quel écran. */
export const sceneApi = { celebrate: () => {} };

export type SceneMode = 'home' | 'page' | 'reveal' | 'onboarding';

/**
 * État de l'emblème 3D : 'loading' pendant le chargement du moteur (rien n'est affiché),
 * 'active' quand la scène dessine, 'off' si la 3D est coupée ou indisponible (image fixe).
 */
const scene3dState = createStore<'loading' | 'active' | 'off'>('loading');

/** Emplacement de l'emblème dans un écran : la scène 3D vient s'y caler exactement. */
export function EmblemAnchor({ kind, glow, className = '' }: { kind: SceneMode; glow?: number; className?: string }) {
  const state = useStore(scene3dState);
  return (
    <div className={`emblem-anchor ${className}`} data-emblem={kind} data-glow={glow} aria-hidden="true">
      {state === 'off' && <img src="./icons/emblem.png" alt="" draggable={false} />}
    </div>
  );
}

const DEFAULT_GLOW: Record<SceneMode, number> = { home: 1, page: 0.45, reveal: 1.6, onboarding: 1.25 };

/** Position de repli (aucun emplacement trouvé) : discrète, dans le coin. */
const PARKED: EmblemLayout = { x: 0.92, y: 0.92, size: 0.22, glow: 0.3 };

/** Convertit le rectangle d'un emplacement en coordonnées de scène. */
function layoutFromRect(r: DOMRect, w: number, h: number, glow: number): EmblemLayout {
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  return {
    x: (cx / w) * 2 - 1,
    y: 1 - (cy / h) * 2,
    size: Math.min(r.width, r.height) / Math.min(w, h),
    glow,
  };
}

export function Scene3D({ mode, enabled }: { mode: SceneMode; enabled: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  modeRef.current = mode;

  useEffect(() => {
    if (!enabled || failed) {
      scene3dState.set('off');
      return;
    }
    scene3dState.set('loading');
    let disposed = false;
    let cleanup: (() => void) | null = null;

    const fail = (e: unknown) => {
      healthEnv.webgl = false;
      if (e) reportError(e, 'Affichage 3D', 'warning');
      scene3dState.set('off');
      setFailed(true);
    };

    // Le moteur 3D (three.js) est chargé après l'affichage de l'interface : démarrage plus rapide.
    import('../three/KairosScene')
      .then(({ KairosScene, webglAvailable }) => {
        if (disposed) return;
        const el = holder.current;
        if (!el) return fail(null);
        if (!webglAvailable()) return fail(null);

        const canvas = document.createElement('canvas');
        el.appendChild(canvas);
        let scene: KairosScene;
        try {
          const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const lowPower = window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
          scene = new KairosScene(canvas, { reducedMotion, lowPower });
          healthEnv.webgl = true;
        } catch (e) {
          canvas.remove();
          return fail(e);
        }
        sceneApi.celebrate = () => scene.celebrate();
        scene3dState.set('active');
        scene.resize(el.clientWidth, el.clientHeight);

        // Suivi de l'emplacement : relu à chaque image (défilement, animations, rotation d'écran…)
        let anchor: HTMLElement | null = null;
        let anchorMode: SceneMode | null = null;
        let first = true;
        scene.beforeFrame = () => {
          const m = modeRef.current;
          if (anchorMode !== m || !anchor?.isConnected) {
            anchorMode = m;
            const found = document.querySelector<HTMLElement>(`[data-emblem="${m}"]`);
            if (found !== anchor) {
              anchor = found;
              scene.beginTransition();
            }
          }
          const w = el.clientWidth;
          const h = el.clientHeight;
          let layout = PARKED;
          if (anchor) {
            const r = anchor.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              layout = layoutFromRect(r, w, h, Number(anchor.dataset.glow) || DEFAULT_GLOW[m]);
            }
          }
          scene.track(layout, first);
          first = false;
        };
        scene.start();
        requestAnimationFrame(() => requestAnimationFrame(() => !disposed && setReady(true)));

        const ro = new ResizeObserver(() => scene.resize(el.clientWidth, el.clientHeight));
        ro.observe(el);

        const onVisibility = () => (document.hidden ? scene.stop() : scene.start());
        document.addEventListener('visibilitychange', onVisibility);

        const onPointer = (e: PointerEvent) => {
          scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
        };
        window.addEventListener('pointermove', onPointer, { passive: true });

        const onLost = (e: Event) => {
          e.preventDefault();
          reportError('Le contexte 3D a été perdu (mémoire graphique).', 'Affichage 3D', 'warning');
        };
        canvas.addEventListener('webglcontextlost', onLost);

        cleanup = () => {
          ro.disconnect();
          document.removeEventListener('visibilitychange', onVisibility);
          window.removeEventListener('pointermove', onPointer);
          canvas.removeEventListener('webglcontextlost', onLost);
          sceneApi.celebrate = () => {};
          setReady(false);
          scene.dispose();
          canvas.remove();
        };
      })
      .catch((e) => {
        if (!disposed) fail(e);
      });

    return () => {
      disposed = true;
      cleanup?.();
      cleanup = null;
    };
  }, [enabled, failed]);

  if (!enabled || failed) return null;
  return <div className={`scene${ready ? ' is-ready' : ''}${mode === 'reveal' ? ' is-front' : ''}`} ref={holder} aria-hidden="true" />;
}
