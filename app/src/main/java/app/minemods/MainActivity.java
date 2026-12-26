package app.minemods;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Contenedor del juego: pantalla completa, guardado en archivos y red local. */
public final class MainActivity extends Activity {
    private WebView web;
    private Red red;
    private Actualizador nueva;
    private Musica musica;
    private WifiManager.MulticastLock candado;
    private boolean listo;
    private int izq, der, teclado;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        red = new Red(this::evento);
        nueva = new Actualizador(this, (tipo, datos) -> js("onUpdate(" + JSONObject.quote(tipo) + "," + JSONObject.quote(datos) + ")"));
        musica = new Musica(this, (nombre, fallo) -> js("onMusica(" + JSONObject.quote(nombre) + "," + JSONObject.quote(fallo) + ")"));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(13, 11, 38));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith("file:///android_asset/index.html"); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.addJavascriptInterface(new Puente(), "Native");
        web.setOnApplyWindowInsetsListener((v, in) -> { margenes(in); return in; });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        inmersivo();
    }

    private void margenes(WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = in.getInsets(WindowInsets.Type.displayCutout());
            izq = c.left; der = c.right;
            teclado = in.isVisible(WindowInsets.Type.ime()) ? in.getInsets(WindowInsets.Type.ime()).bottom : 0;
        } else if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = in.getDisplayCutout();
            izq = c == null ? 0 : c.getSafeInsetLeft(); der = c == null ? 0 : c.getSafeInsetRight();
        }
        enviarMargenes();
    }

    private void enviarMargenes() { js("onInsets(" + izq + "," + der + "," + teclado + ")"); }

    private void js(String s) { runOnUiThread(() -> { if (listo && web != null) web.evaluateJavascript(s, null); }); }

    private void evento(String tipo, String id, String datos) {
        if (tipo.equals("found")) {
            int i = datos.indexOf('|');
            try { datos = new JSONObject().put("ip", datos.substring(0, i)).put("name", datos.substring(i + 1)).toString(); } catch (JSONException e) { return; }
        }
        js("onNative(" + JSONObject.quote(tipo) + "," + JSONObject.quote(id) + "," + JSONObject.quote(datos) + ")");
    }

    @SuppressWarnings("deprecation")
    private void inmersivo() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) inmersivo(); }
    @SuppressLint("GestureBackNavigation") @SuppressWarnings("deprecation") @Override public void onBackPressed() { js("onBack()"); }
    @Override protected void onPause() { js("onPauseApp()"); musica.pausa(true); super.onPause(); }
    @Override protected void onResume() { super.onResume(); musica.pausa(false); js("onResumeApp()"); }
    @SuppressWarnings("deprecation") @Override protected void onActivityResult(int p, int r, Intent i) { super.onActivityResult(p, r, i); if (p == Musica.PEDIDO && r == RESULT_OK) musica.recibir(i); }
    @Override protected void onDestroy() { red.buscar(false); red.cerrar(); nueva.cerrar(); musica.soltar(); soltar(); if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    private void soltar() { if (candado != null && candado.isHeld()) candado.release(); candado = null; }

    /** Funciones que el juego puede llamar. La página es siempre la incluida en la app. */
    private final class Puente {
        private File archivo(String k) { return new File(getFilesDir(), k.replaceAll("[^A-Za-z0-9_]", "_") + ".json"); }

        @JavascriptInterface public synchronized String load(String k) {
            File f = archivo(k);
            if (!f.exists()) return null;
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int n = 0;
                while (n < b.length) { int r = in.read(b, n, b.length - n); if (r < 0) break; n += r; }
                return new String(b, 0, n, StandardCharsets.UTF_8);
            } catch (IOException e) { return null; }
        }

        /** Escribe primero en un temporal para no dejar un mundo a medias. */
        @JavascriptInterface public synchronized boolean save(String k, String v) {
            File f = archivo(k), t = new File(f.getPath() + ".tmp");
            try (FileOutputStream o = new FileOutputStream(t)) { o.write(v.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); } catch (IOException e) { return false; }
            return t.renameTo(f);
        }

        @JavascriptInterface public synchronized void del(String k) { archivo(k).delete(); }
        @JavascriptInterface public String host(String nombre) { return red.alojar(nombre); }
        @JavascriptInterface public void connect(String ip) { red.conectar(ip); }
        @JavascriptInterface public void send(String id, String m) { red.enviar(id, m); }
        @JavascriptInterface public void close() { red.cerrar(); }
        @JavascriptInterface public void kick(String id) { red.echar(id); }

        /** Identificador de esta instalación. No entra en las copias de seguridad, para que dos móviles de la misma cuenta no se confundan. */
        @JavascriptInterface public synchronized String device() {
            File f = new File(getNoBackupFilesDir(), "aparato");
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[32];
                int n = in.read(b);
                if (n >= 12) return new String(b, 0, n, StandardCharsets.UTF_8);
            } catch (IOException e) { /* primera vez */ }
            String id = java.util.UUID.randomUUID().toString().replace("-", "").substring(0, 12);
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(id.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { /* se repetirá */ }
            return id;
        }

        @JavascriptInterface public void scan(boolean si) {
            runOnUiThread(() -> {
                soltar();
                if (si) {
                    WifiManager w = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                    if (w != null) { candado = w.createMulticastLock("minemods"); candado.acquire(); }
                }
            });
            red.buscar(si);
        }

        @JavascriptInterface public void keyboard(boolean si) {
            runOnUiThread(() -> {
                if (web == null) return;
                InputMethodManager m = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                web.requestFocus();
                if (si) web.postDelayed(() -> { if (web != null) m.showSoftInput(web, 0); }, 60); else m.hideSoftInputFromWindow(web.getWindowToken(), 0);
                if (Build.VERSION.SDK_INT < 30) { teclado = si ? web.getHeight() / 2 : 0; enviarMargenes(); }
            });
        }

        @JavascriptInterface public void copy(String s) { runOnUiThread(() -> { ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE); c.setPrimaryClip(ClipData.newPlainText("Mine-Mods", s)); }); }

        @JavascriptInterface public String paste() {
            ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            ClipData d = c.getPrimaryClip();
            return d == null || d.getItemCount() == 0 ? "" : String.valueOf(d.getItemAt(0).coerceToText(MainActivity.this));
        }

        @JavascriptInterface public void share(String s) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, s), "Compartir mod"))); }

        @SuppressWarnings("deprecation")
        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(ms, 200)), VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(Math.min(ms, 200));
        }

        @JavascriptInterface public void ready() { runOnUiThread(() -> { listo = true; enviarMargenes(); }); }
        @JavascriptInterface public String version() { return BuildConfig.VERSION_NAME; }
        @JavascriptInterface public void checkUpdate() { nueva.buscar(); }
        @JavascriptInterface public void installUpdate() { nueva.instalar(); }
        @JavascriptInterface public boolean hasBossMusic() { return musica.elegida(); }
        @JavascriptInterface public void pickBossMusic() { runOnUiThread(musica::elegir); }
        @JavascriptInterface public void clearBossMusic() { runOnUiThread(musica::quitar); }
        @JavascriptInterface public void bossMusic(boolean si) { runOnUiThread(() -> musica.sonar(si)); }
        @JavascriptInterface public void exit() { runOnUiThread(MainActivity.this::finish); }
    }
}
