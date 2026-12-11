package fr.bible.famille;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/**
 * La Bible en famille, version Android.
 * L'application web (texte, gravures, sons) est rangée dans l'APK et s'ouvre sans internet.
 * Ce fichier ajoute ce que la page ne peut pas faire seule sur un téléphone :
 * la voix française du téléphone, le presse-papiers, le bouton retour et la couleur des barres.
 */
public class MainActivity extends Activity {
    private static final String ACCUEIL = "file:///android_asset/www/index.html";
    private static final String DOSSIER = "file:///android_asset/";

    private WebView web;
    private TextToSpeech voix;
    /** 0 : en préparation, 1 : prête, -1 : pas de voix française */
    private int etatVoix = 0;
    /** phrase demandée avant que la voix soit prête : texte, vitesse, identifiant */
    private String[] enAttente;

    @Override
    protected void onCreate(Bundle sauvegarde) {
        super.onCreate(sauvegarde);
        boolean nuit = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        appliquerCouleurs(nuit ? 0xFF1A2147 : 0xFF2741A6, nuit ? 0xFF181B25 : 0xFFFFFFFF);

        web = new WebView(this);
        web.setBackgroundColor(nuit ? 0xFF11131B : 0xFFFDFCF9);
        setContentView(web);

        WebSettings r = web.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setAllowFileAccess(true);
        r.setSupportZoom(false);
        r.setTextZoom(100);
        web.setWebViewClient(new Navigation());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Pont(), "AndroidBible");

        voix = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int statut) {
                voixPrete(statut);
            }
        });
        /* si le téléphone ne répond pas, on ne laisse pas la lecture attendre indéfiniment */
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (etatVoix == 0) {
                    etatVoix = -1;
                    relancerAttente();
                }
            }
        }, 12000);

        if (sauvegarde == null || web.restoreState(sauvegarde) == null) {
            web.loadUrl(ACCUEIL);
        }
    }

    /* ---------------- voix du téléphone ---------------- */

    private void voixPrete(int statut) {
        if (statut == TextToSpeech.SUCCESS && voix != null) {
            int r = voix.setLanguage(Locale.FRANCE);
            if (r < TextToSpeech.LANG_AVAILABLE) {
                r = voix.setLanguage(Locale.FRENCH);
            }
            etatVoix = r >= TextToSpeech.LANG_AVAILABLE ? 1 : -1;
            voix.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String id) {
                    signaler(id, "start");
                }

                @Override
                public void onDone(String id) {
                    signaler(id, "end");
                }

                @Override
                public void onError(String id) {
                    signaler(id, "error");
                }
            });
        } else {
            etatVoix = -1;
        }
        relancerAttente();
    }

    private void relancerAttente() {
        if (enAttente == null) {
            return;
        }
        String[] p = enAttente;
        enAttente = null;
        dire(p[0], Float.parseFloat(p[1]), p[2]);
    }

    private void dire(String texte, float vitesse, String id) {
        if (etatVoix == 0) {
            enAttente = new String[] {texte, String.valueOf(vitesse), id};
            return;
        }
        if (etatVoix < 0 || voix == null) {
            signaler(id, "indisponible");
            return;
        }
        voix.setSpeechRate(vitesse > 0 ? vitesse : 1f);
        if (voix.speak(texte, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) {
            signaler(id, "error");
        }
    }

    /** prévient la page (js/android.js) : start, end, error ou indisponible */
    private void signaler(String id, final String type) {
        final String sur = id == null ? "" : id.replaceAll("[^A-Za-z0-9_-]", "");
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                js("window.__bibleVoix&&window.__bibleVoix('" + sur + "','" + type + "')");
            }
        });
    }

    /* ---------------- pont avec la page ---------------- */

    public class Pont {
        @JavascriptInterface
        public void parler(final String texte, final float vitesse, final String id) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    dire(texte == null ? "" : texte, vitesse, id);
                }
            });
        }

        @JavascriptInterface
        public void arreter() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    enAttente = null;
                    if (voix != null && etatVoix > 0) {
                        voix.stop();
                    }
                }
            });
        }

        @JavascriptInterface
        public void copier(final String texte) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    ClipboardManager pp = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                    if (pp != null && texte != null) {
                        pp.setPrimaryClip(ClipData.newPlainText("La Bible en famille", texte));
                    }
                }
            });
        }

        @JavascriptInterface
        public void couleurs(final String haut, final String bas) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        appliquerCouleurs(Color.parseColor(haut), Color.parseColor(bas));
                    } catch (IllegalArgumentException e) {
                        /* couleur illisible : on garde les précédentes */
                    }
                }
            });
        }
    }

    /* ---------------- barres du téléphone ---------------- */

    private void appliquerCouleurs(int haut, int bas) {
        Window f = getWindow();
        boolean basClair = clair(bas);
        f.setStatusBarColor(haut);
        /* avant Android 8, les boutons du bas restent blancs : on garde une barre sombre */
        f.setNavigationBarColor(basClair && Build.VERSION.SDK_INT < 26 ? Color.BLACK : bas);
        View d = f.getDecorView();
        int v = d.getSystemUiVisibility();
        if (Build.VERSION.SDK_INT >= 23) {
            v = clair(haut) ? (v | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (v & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
        if (Build.VERSION.SDK_INT >= 26) {
            /* View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR */
            v = basClair ? (v | 0x10) : (v & ~0x10);
        }
        d.setSystemUiVisibility(v);
    }

    private static boolean clair(int c) {
        return 0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c) > 160;
    }

    /* ---------------- navigation ---------------- */

    private class Navigation extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            if (url != null && url.startsWith(DOSSIER)) {
                return false;
            }
            /* un lien vers l'extérieur s'ouvre dans le navigateur du téléphone */
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Exception e) {
                /* aucun navigateur : on ne fait rien */
            }
            return true;
        }
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        /* d'abord fermer ce qui est ouvert (verset choisi, fenêtre, gravure), puis revenir en arrière */
        web.evaluateJavascript("window.__bibleRetour?String(window.__bibleRetour()):'non'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String r) {
                if (r != null && r.contains("true")) {
                    return;
                }
                if (web != null && web.canGoBack()) {
                    web.goBack();
                } else {
                    MainActivity.super.onBackPressed();
                }
            }
        });
    }

    /* ---------------- cycle de vie ---------------- */

    @Override
    protected void onPause() {
        super.onPause();
        js("window.__bibleArrierePlan&&window.__bibleArrierePlan(true)");
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.__bibleArrierePlan&&window.__bibleArrierePlan(false)");
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (web != null) {
            web.saveState(b);
        }
    }

    @Override
    protected void onDestroy() {
        if (voix != null) {
            voix.stop();
            voix.shutdown();
            voix = null;
        }
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private void js(String code) {
        if (web != null) {
            web.evaluateJavascript(code, null);
        }
    }
}
