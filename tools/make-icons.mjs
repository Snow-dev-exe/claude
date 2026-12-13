// Génère toutes les icônes et écrans de démarrage à partir du dessin SVG (tools/icon-svg.mjs).
// Usage : npm run icons   (relancer après `npx cap add android|ios`)
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withBrowser } from './render-svg.mjs';
import * as I from './icon-svg.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => join(root, ...a);
const ensure = (f) => mkdirSync(dirname(f), { recursive: true });

function imageSize(file) {
  const out = execFileSync('identify', ['-format', '%w %h', file]).toString().trim();
  const [w, h] = out.split(' ').map(Number);
  return { w, h };
}

await withBrowser(async (render) => {
  const r = async (svg, size, out, opts) => {
    ensure(out);
    await render(svg, size, out, opts);
  };

  // --- Web / PWA ---
  await r(I.emblemOnly(), 512, p('public/icons/emblem.png'));
  await r(I.roundedIcon(), 192, p('public/icons/icon-192.png'));
  await r(I.roundedIcon(), 512, p('public/icons/icon-512.png'));
  await r(I.fullIcon(), 512, p('public/icons/maskable-512.png'));
  await r(I.fullIcon(), 180, p('public/icons/apple-touch-icon.png'));
  await r(I.roundedIcon(), 32, p('public/icons/favicon-32.png'));
  await r(I.monoIcon(), 96, p('public/icons/badge-96.png'));

  // --- Ordinateur (Electron) ---
  await r(I.roundedIcon(), 1024, p('build/icon.png')); // installateurs (electron-builder)
  await r(I.roundedIcon(), 512, p('electron/assets/icon.png')); // fenêtre
  await r(I.fullIcon(), 256, p('electron/assets/notification.png'));
  await r(I.trayIcon(), 32, p('electron/assets/tray.png')); // Windows / Linux
  await r(I.trayIcon(), 64, p('electron/assets/tray@2x.png'));
  await r(I.monoIcon('#000', 0.9), 16, p('electron/assets/trayTemplate.png')); // macOS (s'adapte clair/sombre)
  await r(I.monoIcon('#000', 0.9), 32, p('electron/assets/trayTemplate@2x.png'));

  // --- Android ---
  const res = p('android/app/src/main/res');
  if (existsSync(res)) {
    const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    for (const [d, k] of Object.entries(dens)) {
      await r(I.fullIcon(), Math.round(48 * k), join(res, `mipmap-${d}/ic_launcher.png`));
      await r(I.roundIcon(), Math.round(48 * k), join(res, `mipmap-${d}/ic_launcher_round.png`));
      await r(I.adaptiveForeground(), Math.round(108 * k), join(res, `mipmap-${d}/ic_launcher_foreground.png`));
      await r(I.adaptiveBackground(), Math.round(108 * k), join(res, `mipmap-${d}/ic_launcher_background.png`));
      await r(I.monoIcon(), Math.round(24 * k), join(res, `drawable-${d}/ic_stat_kairos.png`));
      await r(I.monoIcon('#fff', 0.56), Math.round(108 * k), join(res, `mipmap-${d}/ic_launcher_monochrome.png`));
    }
    writeFileSync(
      join(res, 'mipmap-anydpi-v26/ic_launcher.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`,
    );
    writeFileSync(
      join(res, 'mipmap-anydpi-v26/ic_launcher_round.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`,
    );
    // Écrans de démarrage : on remplace chaque splash.png existant à sa taille exacte.
    const tmp = mkdtempSync(join(tmpdir(), 'kairos-splash-'));
    const master = join(tmp, 'splash-2732.png');
    await r(I.splash(), 2732, master, { transparent: false });
    for (const dir of readdirSync(res)) {
      const f = join(res, dir, 'splash.png');
      if (!existsSync(f)) continue;
      const { w, h } = imageSize(f);
      execFileSync('convert', [master, '-resize', `${w}x${h}^`, '-gravity', 'center', '-extent', `${w}x${h}`, f]);
    }
    rmSync(tmp, { recursive: true, force: true });
    console.log('Android : icônes et splash générés');
  }

  // --- iOS ---
  const assets = p('ios/App/App/Assets.xcassets');
  if (existsSync(assets)) {
    const iconDir = join(assets, 'AppIcon.appiconset');
    for (const f of readdirSync(iconDir).filter((f) => f.endsWith('.png'))) {
      const { w } = imageSize(join(iconDir, f));
      await r(I.fullIcon(), w, join(iconDir, f), { transparent: false });
    }
    const splashDir = join(assets, 'Splash.imageset');
    if (existsSync(splashDir)) {
      for (const f of readdirSync(splashDir).filter((f) => f.endsWith('.png'))) {
        await r(I.splash(), 2732, join(splashDir, f), { transparent: false });
      }
    }
    console.log('iOS : icône et splash générés');
  }
});

// Recompression sans perte (Chromium compresse peu) : facultative, nécessite Python + Pillow.
try {
  const dirs = ['public/icons', 'build', 'electron/assets', 'android/app/src/main/res', 'ios/App/App/Assets.xcassets']
    .map((d) => p(d))
    .filter((d) => existsSync(d));
  execFileSync('python3', [p('tools/optimize-png.py'), ...dirs], { stdio: 'inherit' });
} catch {
  console.warn('Recompression des PNG ignorée (python3 + Pillow non disponibles).');
}
console.log('Icônes générées ✓');
