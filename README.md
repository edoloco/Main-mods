# Mine-Mods

Juego Android de construir y explorar en 2D, en pixel art, para varios jugadores en la misma red wifi y con un taller de mods dentro de la propia aplicación.

**[Descargar la última APK](https://github.com/edoloco/main-mods/raw/main/descargas/mine-mods.apk)** (Android 7 o posterior)

## Qué incluye

- Mundo de 480×128 bloques con praderas, bosques, desierto, nieve, cuevas, lagos, lava y cabañas.
- Supervivencia y creativo, unas 60 recetas y objetos, día y noche, lluvia, nieve y tormenta. La hora y el clima sólo se pueden elegir en creativo.
- Cofres de 27 huecos y camas para dormir hasta la mañana y volver a aparecer. En grupo, amanece cuando todos están en la cama.
- Herramientas, armas y arcos con desgaste. Dos piezas iguales se juntan en el inventario para repararlas.
- Armaduras de cuero, oro, hierro, cristal y umbría: casco, peto, pantalón y botas.
- Un compañero robot, rebotyck-lova: escribe `/commmand you player` en el chat. Te sigue por cuevas y casas, pica a tu lado, pelea, tala y conversa. Pide permiso antes de usar algo de un cofre y sólo lo saca con un sí claro.
- De noche al robot le queda poca batería: con un cargador (4 lingotes de hierro y 3 palos, en la mesa) se apaga a su lado hasta la mañana; sin cargador usa un panel solar o, si no hay sol, un hámster en su rueda.
- En multijugador, la partida del anfitrión guarda la posición y las cosas de cada invitado. Si alguien cambia de app o pierde la conexión, vuelve a entrar solo.
- Brotes que salen al talar, se plantan sobre tierra y crecen hasta ser árbol; si no queda ninguno cerca, brota uno solo.
- Aviso dentro de la app cuando hay una versión nueva, con descarga e instalación.
- El mod inicial **Combate: Tormenta Umbría**:
  - En Opciones se puede elegir una canción del teléfono para la pelea. Se queda en ese teléfono: no viene en la app ni se envía a otros jugadores.
  - Se invoca armando una T: bloque de comandos en el centro, arena de almas a los lados y debajo, y tres calaveras umbrías arriba.
  - Evoluciona cada vez que come 480 bloques. Los golpes no le afectan.
  - Con tres cabezas hay que tirarle la Bomba formidable. Queda destrozada y después revive.
  - Con nueve cabezas se entra por el agujero del centro. Dentro hay que derrotar a dos cabezas y golpear cuatro veces el cubo, una cada diez segundos. Luego se sale y se deshace poco a poco.
- Taller de mods: pintar bloques, objetos y criaturas animadas (hasta 4 cuadros), crear reglas del tipo «al romper X, haz Y» y cambiar la gravedad, el salto o la duración del día.
- Los mods se comparten como un código de texto. Son datos, nunca código ejecutable, y se validan al recibirlos.
- Multijugador local de hasta 8 jugadores. El anfitrión envía el mundo y sus mods a quien se une.

## Cómo está hecho

| Parte | Lugar |
| --- | --- |
| Juego (JavaScript y canvas, sin dependencias) | `app/src/main/assets/js` |
| Contenedor Android, guardado y pantalla completa | `MainActivity.java` |
| Aviso, descarga e instalación de versiones nuevas | `Actualizador.java` |
| El jefe y su interior | `boss.js`, `dentro.js` |
| Canción propia para el jefe, elegida en el teléfono | `Musica.java` |
| Red local (TCP 47810, anuncio UDP 47811) | `Red.java` |

Todo el arte se genera por código a partir de una paleta común (`core.js`, `sprites.js`, `boss.js`, `title.js`). No hay imágenes ni sonidos de terceros.

Hay dos estilos, que se cambian en Opciones:

- **Dibujos** (el de partida): colores planos y píxeles grandes, con el personaje, el jefe, los iconos y los rótulos pasados a cuadrícula desde los dibujos originales (`trazos.js`, `dibujo.js`). Un jugador, Multijugador, Cargando, Ajustes y Vestidor están calcados celda a celda de sus dibujos (`trazos-menus.js`, `pantallas.js`); el resto de menús usa su letra a mano (`letra.js`, `menus.js`) y el menú principal no cambia.
- **Detallado**: el de las versiones 1.0 a 1.2, con sombreado. El código tal como estaba es el de la versión 1.2 ([75f2aae](https://github.com/edoloco/main-mods/tree/75f2aae)).

Para probarlo en un ordenador, sirve la carpeta `app/src/main/assets` con cualquier servidor web y abre `index.html`. Teclado: A y D para andar, espacio para saltar, ratón para picar y colocar, E para el inventario, T para el chat. Con `#tactil` al final de la dirección aparecen los controles táctiles. Dos pestañas del mismo navegador pueden jugar juntas.

## Compilar

Hace falta JDK 17 o posterior y el SDK de Android 36.

```
./gradlew assembleDebug
```

La APK queda en `app/build/outputs/apk/debug/mine-mods-debug.apk`. Para `assembleRelease` crea `firma.properties` con `archivo`, `clave` y `alias`; sin ese archivo la APK sale sin firmar.

### Publicar una versión

1. Sube `versionCode` y `versionName` en `app/build.gradle`.
2. Ejecuta `MINEMODS_FIRMA=ruta/firma.properties ./publicar.sh "Novedad 1" "Novedad 2"`. Compila la APK firmada, la copia a `descargas/` y escribe `descargas/version.json`.
3. Sube a `main` la APK y `version.json` en el mismo commit. La app lee ese archivo al abrirse y ofrece la actualización si su `codigo` es mayor que el instalado.

Cada cambio en `main` se compila solo en la pestaña Actions. Esa APK es de prueba y lleva otra firma: Android no la instala encima de la de `descargas/`.
