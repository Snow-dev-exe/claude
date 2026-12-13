import { useState } from 'react';
import { mirrorHour } from '../data/mirror-hours';
import { Icon } from '../components/Icon';
import { EmblemAnchor } from '../components/Scene3D';
import { updateSettings, useSettings } from '../lib/settings';
import { ensureScheduled, requestPermission } from '../lib/notify';
import { nextMirror } from '../lib/time';
import { tap, toast } from '../lib/ui';

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const s = useSettings();
  const next = mirrorHour(nextMirror(new Date()).hour);

  const finish = async (ask: boolean) => {
    setBusy(true);
    if (ask) {
      const p = await requestPermission();
      if (p === 'granted') {
        updateSettings({ onboarded: true });
        await ensureScheduled(true);
        toast('Tes rappels sont prêts ✦');
      } else {
        updateSettings({ onboarded: true });
        toast('Tu pourras autoriser les notifications plus tard dans Rappels.', 'info');
      }
    } else {
      updateSettings({ onboarded: true });
    }
    setBusy(false);
  };

  const go = (n: number) => {
    tap();
    setStep(n);
  };

  return (
    <div className="onboarding" role="dialog" aria-modal="true" aria-label="Bienvenue dans Kairos">
      <div className="space">
        <EmblemAnchor kind="onboarding" />
      </div>
      {step === 0 && (
        <div className="step" key="0">
          <div className="eyebrow">Bienvenue</div>
          <h1>
            <span className="gold shimmer">Kairos</span>, le temps favorable
          </h1>
          <p>Des rendez-vous avec la Parole de Dieu, au fil de tes journées — et le sens caché des heures miroirs.</p>
          <p style={{ color: 'var(--text-3)', fontSize: 14 }}>Une application créée par Mylan.</p>
        </div>
      )}
      {step === 1 && (
        <div className="step" key="1">
          <div className="eyebrow">Heures miroirs</div>
          <h1>
            12h12, 13h13… <span className="gold shimmer">l’heure se reflète</span>
          </h1>
          <p>
            Chaque heure double porte un message, l’ange qui veille à cette minute et un verset miroir. La prochaine :{' '}
            <b className="gold">{next.spoken}</b> — « {next.title} ».
          </p>
        </div>
      )}
      {step === 2 && (
        <div className="step" key="2">
          <div className="eyebrow">Tes rappels</div>
          <h1>
            Une parole <span className="gold shimmer">au bon moment</span>
          </h1>
          <p>
            Kairos t’envoie un verset le matin, le midi et le soir, et te prévient aux heures miroirs de 07h07 à 23h23. Tout se
            règle ensuite dans « Rappels ».
          </p>
          <input
            value={s.firstName}
            maxLength={24}
            placeholder="Ton prénom (facultatif)"
            onChange={(e) => updateSettings({ firstName: e.target.value })}
            className="time-input"
            style={{ width: '100%', fontFamily: 'var(--sans)', fontSize: 16, marginTop: 10 }}
            aria-label="Ton prénom"
          />
        </div>
      )}

      <div className="step" style={{ animation: 'none' }}>
        <div className="dots" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i} className={i === step ? 'is-on' : ''} />
          ))}
        </div>
        {step < 2 ? (
          <div className="actions" style={{ marginTop: 0 }}>
            <button className="btn btn--block" onClick={() => go(step + 1)}>
              Continuer <Icon name="chevron" size={18} />
            </button>
          </div>
        ) : (
          <div className="actions" style={{ marginTop: 0 }}>
            <button className="btn btn--block" disabled={busy} onClick={() => void finish(true)}>
              <Icon name="bell" size={18} /> Activer mes rappels
            </button>
            <button className="btn btn--ghost btn--block" disabled={busy} onClick={() => void finish(false)}>
              Plus tard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
