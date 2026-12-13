// Rend des SVG en PNG avec le Chromium de Playwright.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

export async function withBrowser(fn) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    await fn(async (svg, size, outPath, { transparent = true, height } = {}) => {
      const h = height ?? size;
      await page.setViewportSize({ width: size, height: h });
      const html = `<!doctype html><html><body style="margin:0;background:transparent">
        <div style="width:${size}px;height:${h}px">${svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${h}"`)}</div></body></html>`;
      await page.setContent(html);
      await page.screenshot({ path: outPath, omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: h } });
    });
  } finally {
    await browser.close();
  }
}
