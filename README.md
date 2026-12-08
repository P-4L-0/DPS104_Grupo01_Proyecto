# Acción Ciudadana — Reportes Comunitarios (DPS104)

Aplicación móvil multiplataforma desarrollada con **React Native (Expo)** y **Supabase** para el reporte, geolocalización, seguimiento y priorización comunitaria de incidencias urbanas en El Salvador (baches, alumbrado público, drenajes, aceras, agua, entre otros).

---

## Características principales (MVP)

* **Reporte ciudadano georreferenciado:** Creación de incidencias con categoría, título, descripción, ubicación por GPS o dirección manual, fotografía opcional (optimizada en memoria) y alias opcional del autor.
* **Vista dual (Lista y Mapa interactivo):** Exploración de reportes activos con filtros por estado (`Pendiente`, `En revisión`, `Resuelto`), filtros por categoría y ordenamiento (`Más recientes` o `Más respaldados`).
* **Priorización comunitaria (Respaldos):** Sistema de apoyo ciudadano con restricción de un respaldo por dispositivo/usuario anónimo y actualización automática mediante triggers en PostgreSQL.
* **Seguimiento local con alertas visuales:** Guardado de reportes seguidos en almacenamiento local (`AsyncStorage`) con indicadores visuales en pantalla (`Novedades` / `Estado actualizado`) cuando el caso avanza sin depender de notificaciones *push*.
* **Trazabilidad y Modo Administrador:** Línea de progreso por etapas, historial cronológico de actualizaciones con notas técnicas y borrado lógico (*soft delete* mediante `archivado = true`) para reportes resueltos.

---

## Stack tecnológico

* **Frontend móvil:** React Native, Expo SDK, TypeScript
* **Navegación:** React Navigation (Bottom Tabs + Native Stack)
* **Hardware y sensores:** `expo-location` (GPS), `expo-image-picker` (Cámara)
* **Backend y Base de Datos (BaaS):** Supabase (PostgreSQL, Row Level Security, Anonymous Auth, Storage)
* **Persistencia local:** `@react-native-async-storage/async-storage`

---

## Estructura del proyecto

```text
├── App.tsx                         # Punto de entrada y proveedor de navegación/contexto
├── .env                            # Variables de entorno locales (ignorado en Git)
├── .gitignore
├── package.json
└── src/
    ├── components/
    │   ├── BarraFiltros.tsx        # Selector Lista/Mapa, ordenamiento y píldoras de filtro
    │   ├── HeaderApp.tsx           # Cabecera superior y conmutador de Modo Administrador
    │   ├── Icons.tsx               # Iconografía vectorial SVG por categoría y UI
    │   ├── MapaInteractivo.tsx     # Visualización geográfica de reportes y tarjeta previa
    │   ├── ModalActualizarEstado.tsx # Modal administrativo para cambiar estado y añadir nota
    │   ├── PanelReportesSeguidos.tsx # Carrusel de reportes seguidos con alertas visuales
    │   ├── StatusBadge.tsx         # Insignia visual del estado del reporte
    │   ├── StatusTracker.tsx       # Barra de progreso de 3 etapas
    │   └── TarjetaReporte.tsx      # Tarjeta resumen de incidencia en el listado principal
    ├── context/
    │   └── ReportesContext.tsx     # Estado global, sincronización con Supabase y caché local
    ├── data/
    │   └── issues.ts               # Tipos TypeScript, paleta de colores, etiquetas y datos base
    ├── lib/
    │   └── supabase.ts             # Cliente Supabase configurado con AsyncStorage
    ├── navigation/
    │   └── types.ts                # Tipado de rutas (Tabs y Stack)
    └── screens/
        ├── DetalleReporte.tsx      # Vista completa, historial, respaldos y archivado admin
        ├── PantallaCrearReporte.tsx # Formulario de creación con validación, GPS y cámara
        └── PantallaInicio.tsx      # Pantalla principal con listado, mapa, carga y pull-to-refresh
```


## Configuración de Supabase (Backend)
Para desplegar el backend desde cero en un proyecto de Supabase:

### Autenticación anónima:

Ir a Authentication → Providers → Anonymous Sign-Ins y activar Enable Anonymous Sign-Ins (permite asignar un auth.uid() único a cada dispositivo sin exigir correo ni contraseña).

### Almacenamiento de imágenes (Storage):

Crear un bucket público llamado fotos-reportes (el script SQL también lo crea y configura sus políticas).

### Base de datos y políticas RLS:

Ejecutar en el SQL Editor el script de creación de tablas (categorias, reportes, apoyos, historial_estados), el trigger actualizar_total_apoyos, las políticas de Row Level Security (RLS) y los permisos GRANT para los roles anon y authenticated.

### Modelo de datos resumido

categorias: Catálogo maestro de 10 categorías urbanas (id, slug, nombre).

reportes: Registro principal de incidencias (titulo, descripcion, categoria_id, estado, latitud, longitud, direccion, colonia, ciudad, foto_url, alias_autor, total_apoyos, archivado).

apoyos: Relación (reporte_id, usuario_id) que garantiza un único respaldo por usuario.

historial_estados: Bitácora auditada de cambios de estado y notas de seguimiento.

## Instalación y ejecución local

1. Clonar el repositorio e instalar dependencias
Bash
git clone <URL_DEL_REPOSITORIO>
cd <NOMBRE_CARPETA_PROYECTO>
npm install
npx expo install @react-native-async-storage/async-storage
3. Configurar variables de entorno
Crear un archivo .env en la raíz del proyecto (al mismo nivel que package.json) con las credenciales públicas de tu proyecto Supabase (Project Settings → API):

- Fragmento de código

EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anon_publica


3. Iniciar el servidor de desarrollo
Bash
npx expo start -c
En dispositivo físico (Android / iOS): Escanear el código QR con la app Expo Go (asegurándose de estar en la misma red Wi-Fi).

En navegador web (vista rápida): Presionar la tecla w en la terminal de Expo.

Equipo de desarrollo — DPS104
Proyecto académico desarrollado para la asignatura Diseño y Programación de Software Multiplataforma (DPS104).
