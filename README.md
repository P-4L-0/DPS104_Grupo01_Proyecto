# Reportes Comunitarios · CivicReport.sv

Aplicación móvil multiplataforma (Android e iOS) para que los residentes de una comunidad **reporten problemas de su entorno** (baches, alumbrado, basura, drenaje…), vean si otros vecinos ya los reportaron, **los respalden** y den seguimiento a su estado.

Proyecto de ciclo de **DPS104 – Diseño y Programación de Software Multiplataforma** · Facultad de Ingeniería · Universidad Don Bosco · Grupo 01T, Equipo 01.

---

## Contenido

1. Qué hace la app
2. Tecnologías
3. Requisitos previos
4. Instalación y ejecución
5. Verificar que todo funciona
6. Pantallas y rutas
7. Modelo de datos y seguridad
8. Limitaciones conocidas del MVP
9. Solución de problemas
10. Integrantes

---

## Qué hace la app

| Código | Funcionalidad |
| --- | --- |
| RF01 | Listar reportes, filtrarlos por categoría y estado, y ordenarlos por fecha o por cantidad de respaldos |
| RF02 | Ver el detalle de un reporte y marcarlo con **Seguir** (se guarda solo en el dispositivo) |
| RF03 | Tomar una foto con la cámara (opcional; si se niega el permiso, la app sigue funcionando) |
| RF04 | Obtener la ubicación por GPS o escribir la dirección manualmente si se niega el permiso |
| RF05 | Registrar el reporte en la nube con estado inicial *Pendiente* |
| RF06 | **Respaldar** un reporte existente (1 respaldo por instalación) |
| RF07 | Cambiar el estado (*Pendiente / En revisión / Resuelto*) desde el **Modo Administrador** |
| RF08 | Ver los reportes en un mapa con pines de color según su estado |

No hay registro ni inicio de sesión con usuario y contraseña: cada instalación usa una **sesión anónima** de Supabase.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| App móvil | React Native con Expo (navegación con Expo Router) |
| Backend en la nube | Supabase: PostgreSQL + API REST, autenticación anónima y Storage |
| Cliente de datos | `@supabase/supabase-js` |
| Dispositivo | Cámara, GPS y mapa mediante módulos de Expo / React Native (ver `package.json`) |
| Almacenamiento local | Sesión anónima y «Mis reportes seguidos» en el dispositivo |

## Requisitos previos

- **Node.js** LTS reciente (comprueba tu versión con `node -v`; el proyecto se probó con la versión **[COMPLETAR]**).
- **npm** (viene con Node.js) y **Git**.
- Un teléfono Android o iPhone con la app **Expo Go** instalada (Play Store / App Store), conectado a la misma red Wi‑Fi que tu computadora. Alternativa: Android Studio (emulador) o Xcode (simulador, solo macOS).
- Una cuenta gratuita en supabase.com.

## Instalación y ejecución

### 1. Obtener el código e instalar dependencias

```bash
git clone <URL-DEL-REPOSITORIO>
cd <NOMBRE-DE-LA-CARPETA>
npm install
```

### 2. Preparar el backend en Supabase

Solo se hace una vez. Tarda unos 5 minutos.

1. En Supabase, pulsa **New project**, ponle un nombre y una contraseña de base de datos (guárdala) y espera a que termine de crearse.
2. Activa las sesiones anónimas: **Authentication → Sign In / Providers → Allow anonymous sign-ins** (el nombre exacto del menú puede variar según la versión del panel). Guarda los cambios.
3. Crea las tablas, reglas de acceso y el bucket de fotos: abre **SQL Editor → New query**, pega todo el contenido del archivo `supabase/schema.sql` y pulsa **Run**. Debe terminar con *Success*.
4. Comprueba el resultado:
    - **Table Editor** muestra `categorias`, `reportes`, `apoyos` e `historial_estados`; `categorias` trae 10 filas.
    - **Storage** muestra el bucket `fotosreportes`. Si no aparece, créalo con ese nombre exacto y marca **Public bucket**.
5. Copia las credenciales públicas del proyecto: **Project Settings → API** (o **API Keys**). Necesitas la **Project URL** y la clave **anon** (en proyectos nuevos puede llamarse *publishable key*).

### 3. Configurar las variables de entorno

Copia la plantilla y completa tus valores:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows (CMD o PowerShell)
copy .env.example .env
```

Contenido de `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-o-publishable
```

> • `.env` está en `.gitignore`.
• La clave `anon` es pública por diseño; lo que protege los datos son las reglas de acceso (RLS).
> 

### 4. Ejecutar la app

```bash
npx expo start
```

- **Teléfono físico:** abre Expo Go y escanea el código QR de la terminal (Android: desde Expo Go; iPhone: con la app Cámara).
- **Emulador Android:** con el emulador abierto, presiona `a` en la terminal.
- **Simulador iOS (macOS):** presiona `i`.
- Si el teléfono no encuentra la computadora, usa `npx expo start --tunnel`.
- Si cambias el archivo `.env`, reinicia con `npx expo start -c` (las variables se leen al iniciar).

## Verificar que todo funciona

Prueba rápida de 3 minutos:

1. La app abre en **Inicio** y muestra el listado (vacío si el proyecto es nuevo).
2. En **Reportar**, crea un reporte con título, categoría y ubicación (GPS o dirección manual). Prueba también negando el permiso de cámara: la app debe permitir continuar sin foto.
3. El reporte aparece en la lista y, si tiene coordenadas, en la vista **Mapa** con pin de estado *Pendiente*.
4. Pulsa **Respaldar**: el contador sube en 1. Un segundo intento muestra el aviso de que ya respaldaste ese reporte.
5. Pulsa **Seguir**: el reporte aparece en **Mis reportes seguidos**.
6. Activa el interruptor **Admin** de la barra superior: el listado se ordena por respaldos. Abre un reporte → **Actualizar estado** → elige un estado, escribe una nota y guarda. El pin cambia de color y el historial muestra la nota.

## Pantallas y rutas

| Pantalla | Ruta | Parámetros |
| --- | --- | --- |
| P1 · Inicio / Listado | `/(tabs)/inicio` | `filtroEstado`, `ordenRespaldos`, `vista=lista` |
| P2 · Vista de mapa | `/(tabs)/inicio?vista=mapa` | `filtroEstado`, `vista=mapa` |
| P3 · Crear reporte | `/(tabs)/reportar` | — |
| P4 · Detalle del reporte | `/reporte/[id]` | `id` |
| P5 · Modal Actualizar estado | `/reporte/[id]/actualizar` | `id` |

## Modelo de datos y seguridad

| Tabla / recurso | Contenido |
| --- | --- |
| `categorias` | Catálogo de categorías (Bache, Alumbrado, Graffiti, Acera, Drenaje, Señalización, Parques y árboles, Agua y aguas negras, Electricidad, Otro) |
| `reportes` | Título, descripción, categoría, ubicación (latitud/longitud o dirección), `foto_url`, estado, `archivado`, `total_apoyos`, autor y fecha |
| `apoyos` | Un respaldo por usuario y reporte (clave primaria compuesta `reporte_id` + `usuario_id`) |
| `historial_estados` | Cada cambio de estado con su nota, quién lo hizo y cuándo |
| Bucket `fotosreportes` | Fotos de los reportes; la tabla guarda solo la URL pública |

Todas las tablas tienen **seguridad por filas (RLS)** activada: si no hay una regla que permita la operación, se rechaza. 

## Limitaciones conocidas del MVP

- **Un respaldo por instalación:** la identidad es una sesión anónima; reinstalar la app o borrar sus datos crea un usuario nuevo.
- **Modo Administrador sin contraseña:** el alcance del MVP excluye credenciales, por lo que cualquier persona puede activarlo. La base solo permite modificar `estado` y `archivado`, y cada cambio queda registrado en `historial_estados`.
- **«Seguir» es local:** se guarda en el dispositivo; no hay notificaciones push.
- Un proyecto gratuito de Supabase se **pausa tras varios días sin actividad**: restáuralo desde el panel (*Restore project*) antes de probar.

## Solución de problemas

| Síntoma | Causa probable y solución |
| --- | --- |
| `Anonymous sign-ins are disabled` | Falta activar *Allow anonymous sign-ins* (paso 2.2). |
| La lista no carga o aparece `Network request failed` | Revisa que `.env` tenga las dos variables con el prefijo `EXPO_PUBLIC_`, reinicia con `npx expo start -c` y confirma que el teléfono y la computadora comparten red (o usa `--tunnel`). |
| `relation "public.reportes" does not exist` | No se ejecutó `supabase/schema.sql` (paso 2.3). |
| `new row violates row-level security policy` | Las reglas no se crearon completas: vuelve a ejecutar el script. Si usas un proyecto reutilizado, verifica que la sesión anónima esté activada. |
| La foto no se sube | Verifica que el bucket se llame exactamente `fotosreportes` y sea público. El reporte puede enviarse sin foto. |
| Cámara o GPS no responden en el emulador | Concede los permisos en los ajustes del emulador y, para GPS, define una ubicación simulada (Android Studio: *Extended controls → Location*). |
| Expo Go dice que el proyecto no es compatible | Actualiza Expo Go desde la tienda de aplicaciones. |
| Errores raros tras instalar o actualizar paquetes | Ejecuta `npx expo start -c` para limpiar la caché de Metro. |
| La API responde 409 al respaldar | Es lo esperado: ya respaldaste ese reporte desde esta instalación. |

## Integrantes

| Nombre | Carnet |
| --- | --- |
| Chávez Castillo, Edson Enrique | CC242635 |
| Cuellar Flores, José Ángel | CF200830 |

Docente: Karens Medrano · Universidad Don Bosco · Proyecto con fines académicos.
