package app.minemods;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Música del jefe: una canción que la persona elige en su teléfono. Se copia a la carpeta privada
 * de la app, no se sube ni se comparte. Salvo elegida() y copiar(), todo se llama en el hilo principal.
 */
final class Musica {
    static final int PEDIDO = 71;
    private static final int MAXIMO = 40 * 1024 * 1024;

    interface Aviso { void llega(String nombre, String fallo); }

    private final Activity app;
    private final File archivo;
    private final Aviso aviso;
    private MediaPlayer mp;
    private boolean quiere, visible = true;

    Musica(Activity app, Aviso aviso) {
        this.app = app;
        this.aviso = aviso;
        archivo = new File(app.getFilesDir(), "musica_jefe");
    }

    boolean elegida() { return archivo.exists(); }

    @SuppressWarnings("deprecation")
    void elegir() {
        try { app.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*"), PEDIDO); }
        catch (RuntimeException e) { aviso.llega("", "No se pudo abrir la lista de archivos."); }
    }

    void recibir(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u != null) new Thread(() -> copiar(u)).start();
    }

    private void copiar(Uri u) {
        File t = new File(archivo.getPath() + ".tmp");
        try {
            try (InputStream in = app.getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(t)) {
                if (in == null) throw new IOException("sin datos");
                byte[] b = new byte[65536];
                int n, suma = 0;
                while ((n = in.read(b)) > 0) {
                    suma += n;
                    if (suma > MAXIMO) { aviso.llega("", "La canción pesa demasiado (máximo 40 MB)."); return; }
                    o.write(b, 0, n);
                }
            }
            /* comprueba que se puede reproducir antes de cambiar la anterior */
            MediaPlayer p = new MediaPlayer();
            try { p.setDataSource(t.getPath()); p.prepare(); } finally { p.release(); }
            if (!t.renameTo(archivo)) throw new IOException("no se pudo guardar");
            aviso.llega(nombre(u), "");
        } catch (IOException | RuntimeException e) {
            aviso.llega("", "Ese archivo no se puede reproducir.");
        } finally { t.delete(); }
    }

    private String nombre(Uri u) {
        try (Cursor c = app.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException e) { /* sin nombre */ }
        return "canción";
    }

    void quitar() { sonar(false); archivo.delete(); }

    /** Empieza desde el principio y se repite hasta que se pide parar. */
    void sonar(boolean si) {
        quiere = si;
        soltar();
        if (!si || !elegida()) return;
        MediaPlayer p = mp = new MediaPlayer();
        try {
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            p.setDataSource(archivo.getPath());
            p.setLooping(true);
            p.setVolume(.6f, .6f);
            p.setOnPreparedListener(q -> { if (q == mp && quiere && visible) q.start(); });
            p.setOnErrorListener((q, a, b) -> { if (q == mp) soltar(); return true; });
            p.prepareAsync();
        } catch (IOException | RuntimeException e) { soltar(); }
    }

    void pausa(boolean si) {
        visible = !si;
        if (mp == null) return;
        try { if (si) { if (mp.isPlaying()) mp.pause(); } else if (quiere) mp.start(); } catch (IllegalStateException e) { /* aún se está preparando */ }
    }

    void soltar() { if (mp != null) { mp.release(); mp = null; } }
}
