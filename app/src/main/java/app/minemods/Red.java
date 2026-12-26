package app.minemods;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;

/** Partidas en la red local: mensajes por TCP y anuncio de partidas por UDP. No depende de Android. */
public final class Red {
    public interface Oyente { void evento(String tipo, String id, String datos); }

    static final int PUERTO = 47810, PUERTO_AVISO = 47811, MAX_JUGADORES = 8, MAX_MENSAJE = 8 << 20;
    private static final String MARCA = "MINEMODS1|";
    private static final byte[] FIN = new byte[0];

    private final Oyente oyente;
    private final Map<String, Conexion> conexiones = new ConcurrentHashMap<>();
    private volatile ServerSocket servidor;
    private volatile DatagramSocket escucha;
    private int siguiente = 1;

    public Red(Oyente o) { oyente = o; }

    private final class Conexion {
        final String id; final Socket s; final LinkedBlockingQueue<byte[]> cola = new LinkedBlockingQueue<>(600);
        volatile boolean cerrada;
        Conexion(String id, Socket s) { this.id = id; this.s = s; }

        void empezar() throws IOException {
            s.setTcpNoDelay(true);
            DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream()));
            DataOutputStream out = new DataOutputStream(new BufferedOutputStream(s.getOutputStream()));
            oyente.evento("open", id, "");
            hilo("lee-" + id, () -> {
                try {
                    while (!cerrada) {
                        int n = in.readInt();
                        if (n < 0 || n > MAX_MENSAJE) throw new IOException("tamaño");
                        byte[] b = new byte[n];
                        in.readFully(b);
                        oyente.evento("msg", id, new String(b, StandardCharsets.UTF_8));
                    }
                } catch (IOException e) { /* se cerró */ }
                cerrar(true);
            });
            hilo("escribe-" + id, () -> {
                try {
                    while (true) {
                        byte[] b = cola.take();
                        if (b == FIN) { out.flush(); break; }
                        out.writeInt(b.length);
                        out.write(b);
                        if (cola.isEmpty()) out.flush();
                    }
                } catch (IOException | InterruptedException e) { cerrar(true); }
                try { s.close(); } catch (IOException e) { /* ya cerrada */ }
            });
        }

        void enviar(String m) { if (!cola.offer(m.getBytes(StandardCharsets.UTF_8))) cerrar(true); }

        synchronized void cerrar(boolean avisar) {
            if (cerrada) return;
            cerrada = true;
            conexiones.remove(id, this);
            if (avisar) cola.clear();
            if (!cola.offer(FIN)) { cola.clear(); cola.offer(FIN); }
            if (avisar) try { s.close(); } catch (IOException e) { /* ya cerrada */ }
            /* al cerrar por gusto salen antes los últimos mensajes; si el otro no los lee, se corta */
            else hilo("corta-" + id, () -> { try { Thread.sleep(1500); s.close(); } catch (IOException | InterruptedException e) { /* nada */ } });
            if (avisar) oyente.evento("close", id, "");
        }
    }

    private static void hilo(String nombre, Runnable r) { Thread t = new Thread(r, nombre); t.setDaemon(true); t.start(); }

    /** Abre la partida y la anuncia. Devuelve la IP local, o "" si no hay red. */
    public String alojar(String nombre) {
        cerrar();
        try {
            ServerSocket ss = new ServerSocket();
            ss.setReuseAddress(true);
            ss.bind(new InetSocketAddress(PUERTO));
            servidor = ss;
            hilo("servidor", () -> {
                while (!ss.isClosed()) {
                    try {
                        Socket s = ss.accept();
                        if (conexiones.size() >= MAX_JUGADORES - 1) { s.close(); continue; }
                        Conexion c = new Conexion("c" + siguiente++, s);
                        conexiones.put(c.id, c);
                        c.empezar();
                    } catch (IOException e) { /* cliente fallido o servidor cerrado */ }
                }
            });
            hilo("anuncio", () -> {
                try (DatagramSocket d = new DatagramSocket()) {
                    d.setBroadcast(true);
                    byte[] b = (MARCA + nombre).getBytes(StandardCharsets.UTF_8);
                    while (!ss.isClosed()) {
                        for (InetAddress a : difusion()) {
                            try { d.send(new DatagramPacket(b, b.length, a, PUERTO_AVISO)); } catch (IOException e) { /* interfaz sin salida */ }
                        }
                        Thread.sleep(1200);
                    }
                } catch (IOException | InterruptedException e) { /* fin */ }
            });
        } catch (IOException e) {
            return "";
        }
        return ip();
    }

    public void conectar(String ip) {
        cerrar();
        hilo("conecta", () -> {
            Socket s = new Socket();
            try {
                s.connect(new InetSocketAddress(ip.trim(), PUERTO), 5000);
                Conexion c = new Conexion("h", s);
                conexiones.put(c.id, c);
                c.empezar();
            } catch (IOException | RuntimeException e) {
                try { s.close(); } catch (IOException x) { /* nada */ }
                oyente.evento("fail", "h", "");
            }
        });
    }

    public void enviar(String id, String m) { Conexion c = conexiones.get(id); if (c != null) c.enviar(m); }

    /** Cierra la conexión de un solo jugador. */
    public void echar(String id) { Conexion c = conexiones.get(id); if (c != null) c.cerrar(false); }

    /** Escucha anuncios de partidas; cada uno llega como evento "found" con "ip|nombre". */
    public synchronized void buscar(boolean si) {
        DatagramSocket v = escucha;
        escucha = null;
        if (v != null) v.close();
        if (!si) return;
        try {
            DatagramSocket d = new DatagramSocket(null);
            d.setReuseAddress(true);
            d.bind(new InetSocketAddress(PUERTO_AVISO));
            escucha = d;
            hilo("busca", () -> {
                byte[] b = new byte[512];
                while (!d.isClosed()) {
                    try {
                        DatagramPacket p = new DatagramPacket(b, b.length);
                        d.receive(p);
                        String s = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                        if (s.startsWith(MARCA)) oyente.evento("found", "", p.getAddress().getHostAddress() + "|" + s.substring(MARCA.length()));
                    } catch (IOException e) { /* cerrado */ }
                }
            });
        } catch (IOException e) { /* puerto ocupado: queda la entrada manual por IP */ }
    }

    public void cerrar() {
        ServerSocket ss = servidor;
        servidor = null;
        if (ss != null) try { ss.close(); } catch (IOException e) { /* nada */ }
        for (Conexion c : new ArrayList<>(conexiones.values())) c.cerrar(false);
    }

    private static List<InterfaceAddress> direcciones() {
        List<InterfaceAddress> l = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                boolean wifi = n.getName().matches("(wlan|ap|swlan|eth).*");
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address) { if (wifi) l.add(0, a); else l.add(a); }
            }
        } catch (IOException e) { /* sin red */ }
        return l;
    }

    static String ip() { List<InterfaceAddress> l = direcciones(); return l.isEmpty() ? "" : l.get(0).getAddress().getHostAddress(); }

    private static List<InetAddress> difusion() throws IOException {
        List<InetAddress> l = new ArrayList<>();
        l.add(InetAddress.getByName("255.255.255.255"));
        for (InterfaceAddress a : direcciones()) if (a.getBroadcast() != null) l.add(a.getBroadcast());
        return l;
    }
}
