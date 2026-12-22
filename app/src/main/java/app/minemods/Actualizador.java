package app.minemods;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Busca la última versión publicada en el repositorio y, si la persona acepta, la descarga y abre
 * el instalador de Android. Android sólo la instala si lleva la misma firma que esta app.
 */
final class Actualizador {
    static final String BASE = "https://raw.githubusercontent.com/edoloco/main-mods/main/descargas/";
    private static final String ACCION = "app.minemods.INSTALACION";
    private static final int MAXIMO = 80 * 1024 * 1024;

    interface Aviso { void llega(String tipo, String datos); }

    private final Activity app;
    private final Aviso aviso;
    private final AtomicBoolean ocupado = new AtomicBoolean();
    private volatile JSONObject ultima;

    private final BroadcastReceiver resultado = new BroadcastReceiver() {
        @SuppressWarnings("deprecation")
        @Override public void onReceive(Context c, Intent i) {
            int e = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (e == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirmar = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirmar != null) app.startActivity(confirmar);
                aviso.llega("instalar", "");
            } else if (e == PackageInstaller.STATUS_FAILURE_ABORTED) aviso.llega("fallo", "Has cancelado la instalación.");
            else if (e != PackageInstaller.STATUS_SUCCESS) aviso.llega("fallo", "Android no pudo instalarla.");
        }
    };

    @SuppressWarnings("UnspecifiedRegisterReceiverFlag")
    Actualizador(Activity app, Aviso aviso) {
        this.app = app;
        this.aviso = aviso;
        IntentFilter f = new IntentFilter(ACCION);
        if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(resultado, f, Context.RECEIVER_NOT_EXPORTED); else app.registerReceiver(resultado, f);
    }

    void cerrar() { app.unregisterReceiver(resultado); }

    void buscar() {
        new Thread(() -> {
            try {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                bajar("version.json", o, 65536, null);
                JSONObject v = new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8));
                if (v.getInt("codigo") <= BuildConfig.VERSION_CODE) return;
                ultima = v;
                aviso.llega("nueva", v.toString());
            } catch (IOException | JSONException e) { /* sin internet: se volverá a mirar al abrir la app */ }
        }).start();
    }

    void instalar() {
        JSONObject v = ultima;
        if (v == null) return;
        if (Build.VERSION.SDK_INT >= 26 && !app.getPackageManager().canRequestPackageInstalls()) {
            aviso.llega("permiso", "");
            app.runOnUiThread(() -> app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName()))));
            return;
        }
        if (!ocupado.compareAndSet(false, true)) return;
        new Thread(() -> {
            File f = new File(app.getCacheDir(), "nueva.apk");
            try {
                MessageDigest d = MessageDigest.getInstance("SHA-256");
                try (OutputStream o = new FileOutputStream(f)) { bajar("mine-mods.apk", o, MAXIMO, d); }
                StringBuilder s = new StringBuilder();
                for (byte b : d.digest()) s.append(String.format("%02x", b));
                if (!s.toString().equalsIgnoreCase(v.optString("sha256"))) { aviso.llega("fallo", "La descarga no está completa. Prueba dentro de unos minutos."); return; }
                abrirInstalador(f);
            } catch (IOException | NoSuchAlgorithmException | RuntimeException e) {
                aviso.llega("fallo", "No se pudo descargar. Revisa tu conexión a internet.");
            } finally { f.delete(); ocupado.set(false); }
        }).start();
    }

    private void bajar(String nombre, OutputStream o, int maximo, MessageDigest d) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + nombre).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("respuesta " + c.getResponseCode());
            int total = c.getContentLength(), n, suma = 0, antes = -1;
            byte[] b = new byte[16384];
            try (InputStream in = c.getInputStream()) {
                while ((n = in.read(b)) > 0) {
                    suma += n;
                    if (suma > maximo) throw new IOException("demasiado grande");
                    o.write(b, 0, n);
                    if (d == null) continue;
                    d.update(b, 0, n);
                    int p = total > 0 ? (int) (100L * suma / total) : 0;
                    if (p != antes) aviso.llega("progreso", String.valueOf(antes = p));
                }
            }
        } finally { c.disconnect(); }
    }

    private void abrirInstalador(File f) throws IOException {
        PackageInstaller pi = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());
        try (PackageInstaller.Session s = pi.openSession(pi.createSession(p))) {
            try (InputStream in = new FileInputStream(f); OutputStream o = s.openWrite("mine-mods", 0, f.length())) {
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) > 0) o.write(b, 0, n);
                s.fsync(o);
            }
            int marcas = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(app, 1, new Intent(ACCION).setPackage(app.getPackageName()), marcas).getIntentSender());
        }
    }
}
