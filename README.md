# MOVEGO · Demo integral de movilidad urbana

Demo interactiva y **100 % frontend** de una plataforma de movilidad tipo Uber, con tres experiencias conectadas sobre los mismos datos simulados:

- **Cliente**: reserva, mapa, seguimiento en directo, chat, pagos, historial, verificación y soporte.
- **Conductor**: conexión/desconexión, solicitudes entrantes, navegación, grabación simulada, viajes, ganancias y documentación.
- **Administración**: 20 módulos operativos + Directorio profesional, KPIs, mapas, pagos, cobros, seguros, permisos, informes, roles y ajustes.

Todo se ejecuta en el navegador. No hay backend, base de datos, pasarela de pago ni servicios de pago.

> **Demo, no producto real.** Los viajes, importes, documentos, cámaras, GPS y pagos son simulaciones. No se envía información a ningún servidor.

---

## Arranque rápido

Requisitos: **Node.js 20+** y npm.

```bash
npm install
npm run dev
```

Vite mostrará la URL local (por defecto `http://localhost:5173`).

### Cuentas demo

La app no exige iniciar sesión. Puedes entrar directamente con el selector de rol o usar:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Cliente | `lucia.fernandez@demo.movego` | `movego2026` |
| Conductor | `carlos.mendoza@demo.movego` | `movego2026` |
| Administrador | `admin@movego.demo` | `movego2026` |

En la pantalla de acceso también hay botones de **entrada demo con un clic** para cada rol.

### Recorrido recomendado

1. Abre el panel de administración y revisa KPIs, mapa en vivo y pendientes.
2. Cambia a **Cliente** y solicita un viaje (la categoría Comfort asigna al conductor demo).
3. La simulación acepta, aproxima y completa el viaje; revisa el seguimiento, el chat y el recibo.
4. Cambia a **Conductor** para ver la solicitud, la ruta, los documentos y las ganancias.
5. Vuelve a **Administración** para comprobar la reserva, el pago, la liquidación y la grabación generada.

El interruptor de rol está en la cabecera de cada experiencia. El tour guiado se abre desde el botón de ayuda.

---

## Scripts

```bash
npm run dev       # Servidor de desarrollo con HMR
npm run build     # Build de producción en dist/
npm run preview   # Sirve el build localmente
npm run lint      # ESLint (si está configurado)
```

---

## Despliegue en GitHub Pages

El proyecto está preparado para publicarse en una subruta (`https://usuario.github.io/repositorio/`):

- `vite.config.js` usa `base: './'`, por lo que los assets son relativos.
- La navegación usa `HashRouter`, así que las rutas profundas sobreviven a un refresco sin necesidad de `404.html`.
- El workflow `.github/workflows/deploy.yml` compila y publica `dist/` con GitHub Pages Actions.

Pasos:

1. Crea un repositorio y sube el proyecto a la rama `main`.
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Haz push a `main` (o ejecuta el workflow manualmente desde **Actions**).
4. Cuando termine el job, abre la URL publicada.

No es necesario configurar el nombre del repositorio en Vite: la base relativa funciona en cualquier subruta.

También puedes desplegar en Netlify, Vercel, Cloudflare Pages o cualquier hosting estático subiendo `dist/`; al ser una SPA con hash routing no requiere reglas de rewrite.

---

## Personalización de marca

- `src/config/brand.js`: nombre, eslogan, ciudad, contacto, comisión por defecto y categorías de vehículo (precios, colores, asientos, ETA).
- **Administración → Ajustes**: cambia nombre, eslogan, contacto, comisión, tarifas y simulación. Los cambios se reflejan al instante en la interfaz.
- `src/assets/fonts/`: tipografía Plus Jakarta Sans autoalojada (sin CDN).
- `public/favicon.svg`: icono de la aplicación.

Los textos de interfaz están en español. El selector **ES/EN** de la cabecera traduce la navegación y el marco de las tres experiencias (menús, cabeceras y avisos); los datos y el contenido de demostración se mantienen en español y se indica con un aviso al activar inglés.

---

## Arquitectura

```
src/
  App.jsx                  Rutas HashRouter y layouts
  main.jsx                 Punto de entrada
  components/
    AdminLayout.jsx        Shell de administración (sidebar navy colapsable)
    CustomerLayout.jsx     Shell del cliente
    DriverLayout.jsx       Shell del conductor
    MapView.jsx            Leaflet + OpenStreetMap, marcadores y rutas
    Charts.jsx             Recharts (área, barras, donut, líneas)
    Chat.jsx               Hilo y cajón de chat
    Camera.jsx             Vista previa de cámara y subida simulada
    DemoTour.jsx           Tour guiado de 5 pasos
    ui.jsx                 Kit de UI (botones, tablas, modales, drawers…)
  context/AppContext.jsx   Estado global, simulación, acciones y persistencia
  lib/seed.js              Datos de demostración realistas
  lib/utils.js             Formatos, tarifas, estados, CSV y utilidades
  pages/                   Experiencias cliente, conductor y admin
```

### Estado y persistencia

- Estado global en React Context, persistido en `localStorage` con la clave `movego.demo.state.v3`.
- La simulación avanza cada ~1,2 s: `searching → accepted → arriving → arrived → in_progress → completed`.
- Al completar un viaje se generan transacción, grabación simulada, cobro en efectivo (si aplica) y notificaciones.
- **Ajustes → Restablecer datos de la demo** recupera el dataset inicial. También puedes descargar una copia JSON.

### Datos de ejemplo

Incluye clientes, conductores, vehículos, reservas, transacciones, liquidaciones, cobros, patrocinadores, grabaciones, verificaciones, seguros, permisos VTC, tickets de soporte, incidencias técnicas, profesionales y notificaciones. Las fechas y estados se generan de forma relativa para que la demo siempre parezca reciente.

---

## Módulos de administración

Panel general, Clientes, Conductores, Vehículos, Reservas, Viajes, Seguimiento GPS, Pagos, Cobros, Patrocinadores, Grabaciones, Verificación, Seguros, Permisos legales, Informes, Directorio profesional, Atención al cliente, Soporte técnico, Notificaciones, Roles y permisos, Ajustes.

Cada listado incluye búsqueda, filtros, ordenación, paginación, vista de detalle, acciones simuladas y exportación CSV cuando aplica.

---

## Limitaciones y avisos

- **Sin backend**: no hay autenticación real, control de acceso efectivo, correo, SMS, push ni sincronización entre dispositivos.
- **Sin pagos reales**: tarjetas, Bizum, monedero, reembolsos, comisiones y liquidaciones son ficticios.
- **GPS simulado**: las posiciones se interpolan sobre una ruta de demostración; no se leen sensores reales.
- **Cámara y documentos simulados**: la vista previa puede usar `getUserMedia` solo tras permiso explícito y con fines de demo; no se sube ni almacena ningún archivo.
- **Datos locales**: borrar los datos del navegador elimina la sesión de demo. Los CSV y copias JSON se generan en cliente.
- **Sin validez legal o fiscal**: seguros, permisos VTC, facturas, recibos e informes son ficticios.
- **Mapas**: Leaflet + OpenStreetMap, sin claves de API. El uso en producción debe respetar la política de tiles de OpenStreetMap.
- **Rendimiento**: el bundle incluye Recharts y Leaflet; para producción real conviene dividir en chunks y revisar la estrategia de mapas.

---

## Stack

React 18 · Vite 6 · Tailwind CSS 3 · React Router 6 (HashRouter) · Leaflet + OpenStreetMap · Recharts · Lucide React · LocalStorage.

Sin servicios de pago ni dependencias de backend.

---

## Licencia

Proyecto de demostración. Los nombres de empresas, personas y datos son ficticios. Las marcas de terceros mencionadas pertenecen a sus titulares y se usan solo como referencia visual en un contexto de demo.
