#!/usr/bin/env python3
"""
Sons originaux de Kairos, synthétisés (aucun échantillon externe) :
  - kairos_cloche.wav : deux cloches d'église (ding… dong) pour les heures miroirs ;
  - kairos_harpe.wav  : arpège de harpe en ré majeur pour les versets.

Fichiers écrits dans public/ (web, iPhone via le dossier public de l'app, ordinateur)
et copiés dans android/app/src/main/res/raw/ (sons des canaux Android) si le projet existe.

Usage : python3 tools/make-sounds.py
"""
import os
import shutil
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def comb(x, delay, g):
    """Filtre en peigne à rétroaction, traité par blocs (vectorisé)."""
    y = np.copy(x)
    for start in range(delay, len(y), delay):
        end = min(start + delay, len(y))
        y[start:end] += g * y[start - delay:end - delay]
    return y


def allpass(x, delay, g):
    y = np.zeros_like(x)
    xd = np.concatenate([np.zeros(delay), x])[: len(x)]
    y[:delay] = -g * x[:delay] + xd[:delay]
    for start in range(delay, len(y), delay):
        end = min(start + delay, len(y))
        y[start:end] = -g * x[start:end] + xd[start:end] + g * y[start - delay:end - delay]
    return y


def reverb(x, wet=0.28, size=1.0):
    """Réverbération de Schroeder : l'acoustique d'une église, en douceur."""
    delays = [int(SR * d * size) for d in (0.0297, 0.0371, 0.0411, 0.0437)]
    gains = (0.80, 0.78, 0.76, 0.74)
    tail = sum(comb(x, d, g) for d, g in zip(delays, gains)) / 4
    tail = allpass(tail, int(SR * 0.005), 0.7)
    tail = allpass(tail, int(SR * 0.0017), 0.7)
    # adoucit les aigus de la queue de réverbération
    tail = np.convolve(tail, np.ones(6) / 6, mode='same')
    return (1 - wet) * x + wet * tail


def bell(f_prime, dur, amp, seed):
    """Cloche : partiels inharmoniques d'une cloche d'église (bourdon, fondamentale, tierce, quinte, nominale…)."""
    t = np.arange(int(SR * dur)) / SR
    partials = [  # rapport à la fondamentale, amplitude, durée de décroissance (s)
        (0.50, 0.30, 3.4),  # bourdon (hum)
        (1.00, 0.55, 2.6),  # fondamentale (prime)
        (1.19, 0.34, 2.0),  # tierce mineure, la couleur des cloches
        (1.50, 0.20, 1.5),  # quinte
        (2.00, 0.42, 1.7),  # nominale (note de frappe)
        (2.52, 0.16, 0.9),
        (3.00, 0.09, 0.6),
        (4.07, 0.07, 0.35),
    ]
    rng = np.random.default_rng(seed)
    s = np.zeros_like(t)
    for ratio, a, decay in partials:
        f = f_prime * ratio
        phase = rng.uniform(0, 2 * np.pi)
        env = np.exp(-t / decay)
        # paire légèrement désaccordée → battements, le « chant » de la cloche
        s += a * env * (np.sin(2 * np.pi * f * t + phase) + 0.3 * np.sin(2 * np.pi * f * 1.0018 * t + phase * 0.7))
    s *= np.minimum(1.0, t / 0.004)  # attaque de 4 ms
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.010) * 0.06
    s += np.convolve(click, np.ones(8) / 8, mode='same')  # le coup du battant
    return amp * s


def pluck(freq, dur, amp, seed, brightness=0.5):
    """Corde pincée (Karplus-Strong) : une harpe."""
    n = int(SR * dur)
    period = max(2, int(round(SR / freq - 0.5)))
    rng = np.random.default_rng(seed)
    excitation = rng.uniform(-1, 1, period)
    # excitation adoucie : son plus rond, moins métallique
    for _ in range(int(3 * (1 - brightness)) + 1):
        excitation = 0.5 * (excitation + np.roll(excitation, 1))
    excitation -= excitation.mean()  # sans composante continue : pas de grondement grave
    y = np.zeros(n + period + 1)
    y[1:period + 1] = excitation
    decay = 0.9975 if freq < 500 else 0.9965 if freq < 800 else 0.995
    for start in range(period + 1, len(y), period):
        end = min(start + period, len(y))
        y[start:end] = decay * 0.5 * (y[start - period:end - period] + y[start - period - 1:end - period - 1])
    out = y[1:n + 1]
    out *= np.minimum(1.0, np.arange(n) / (SR * 0.002))
    return amp * out


def place(buf, sig, at):
    i = int(SR * at)
    end = min(len(buf), i + len(sig))
    buf[i:end] += sig[: end - i]


def highpass(x, cutoff=90.0):
    """Passe-haut du premier ordre : retire les infra-graves inaudibles sur un téléphone."""
    rc = 1.0 / (2 * np.pi * cutoff)
    a = rc / (rc + 1.0 / SR)
    y = np.zeros_like(x)
    prev_x = prev_y = 0.0
    for i in range(len(x)):
        prev_y = a * (prev_y + x[i] - prev_x)
        prev_x = x[i]
        y[i] = prev_y
    return y


def finish(x, peak=0.70, fade=0.7):
    x = highpass(x - np.mean(x))
    n = int(SR * fade)
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x * (peak / np.max(np.abs(x)))


def write(name, x):
    data = (np.clip(x, -1, 1) * 32767).astype('<i2')
    path = os.path.join(ROOT, 'public', name)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    raw = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'raw')
    if os.path.isdir(os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')):
        os.makedirs(raw, exist_ok=True)
        shutil.copy(path, os.path.join(raw, name))
    print(f'{name} : {len(x) / SR:.1f} s')


# --- Cloche : mi (E5) puis si (B4), comme un carillon d'église ---
dur = 4.6
cloche = np.zeros(int(SR * dur))
place(cloche, bell(659.25, dur - 0.02, 1.0, seed=3), 0.02)
place(cloche, bell(493.88, dur - 0.72, 0.85, seed=5), 0.72)
write('kairos_cloche.wav', finish(reverb(cloche, wet=0.32, size=1.25)))

# --- Harpe : arpège ascendant de ré majeur ---
dur = 4.0
harpe = np.zeros(int(SR * dur))
notes = [293.66, 369.99, 440.00, 587.33, 739.99, 880.00, 1174.66]  # ré fa# la ré fa# la ré
for i, f in enumerate(notes):
    amp = 0.55 + 0.07 * i if i < len(notes) - 1 else 0.85
    place(harpe, pluck(f, dur - 0.08 * i, amp, seed=11 + i, brightness=0.45 + 0.05 * i), 0.02 + 0.085 * i)
write('kairos_harpe.wav', finish(reverb(harpe, wet=0.30, size=1.1)))
