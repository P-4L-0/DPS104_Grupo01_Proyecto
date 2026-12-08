-- ============================================================================
-- 1. TABLA DE CATEGORÍAS (Sincronizada con IssueCategory de la app)
-- ============================================================================
create table public.categorias (
  id smallint primary key,
  slug text unique not null,
  nombre text unique not null
);

insert into public.categorias (id, slug, nombre) values
  (1, 'pothole', 'Bache'),
  (2, 'streetlight', 'Alumbrado'),
  (3, 'graffiti', 'Graffiti'),
  (4, 'sidewalk', 'Acera'),
  (5, 'drainage', 'Drenaje'),
  (6, 'signage', 'Señalización'),
  (7, 'parks', 'Parques y árboles'),
  (8, 'water', 'Agua y aguas negras'),
  (9, 'electricity', 'Electricidad'),
  (10, 'other', 'Otro');

-- ============================================================================
-- 2. TABLA DE REPORTES
-- ============================================================================
create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 5 and 80),
  descripcion text check (char_length(descripcion) <= 500),
  categoria_id smallint not null references public.categorias(id),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_revision', 'resuelto')),
  latitud double precision,
  longitud double precision,
  direccion text not null,
  colonia text not null default '',
  ciudad text not null default 'San Salvador',
  foto_url text,
  alias_autor text not null default 'Vecino anónimo',
  total_apoyos integer not null default 0 check (total_apoyos >= 0),
  archivado boolean not null default false,
  creado_por uuid default auth.uid() references auth.users(id),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- ============================================================================
-- 3. TABLA DE APOYOS / RESPALDOS (1 respaldo por usuario y reporte)
-- ============================================================================
create table public.apoyos (
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  usuario_id uuid not null default auth.uid() references auth.users(id),
  creado_en timestamptz not null default now(),
  primary key (reporte_id, usuario_id)
);

-- ============================================================================
-- 4. TABLA DE HISTORIAL DE ESTADOS
-- ============================================================================
create table public.historial_estados (
  id bigint generated always as identity primary key,
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  estado text not null check (estado in ('pendiente', 'en_revision', 'resuelto')),
  nota text check (char_length(nota) <= 300),
  cambiado_por uuid default auth.uid() references auth.users(id),
  creado_en timestamptz not null default now()
);

-- ============================================================================
-- 5. TRIGGER AUTOMÁTICO PARA ACTUALIZAR total_apoyos
-- ============================================================================
create or replace function public.actualizar_total_apoyos()
returns trigger as $$
begin
  if (TG_OP = 'INSERT') then
    update public.reportes set total_apoyos = total_apoyos + 1 where id = NEW.reporte_id;
  elsif (TG_OP = 'DELETE') then
    update public.reportes set total_apoyos = greatest(0, total_apoyos - 1) where id = OLD.reporte_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger trigger_total_apoyos
after insert or delete on public.apoyos
for each row execute function public.actualizar_total_apoyos();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) Y POLÍTICAS DE ACCESO
-- ============================================================================
alter table public.categorias enable row level security;
alter table public.reportes enable row level security;
alter table public.apoyos enable row level security;
alter table public.historial_estados enable row level security;

-- Categorías: lectura pública
create policy "Lectura publica categorias"
  on public.categorias for select using (true);

-- Reportes: lectura pública, creación autenticada/anónima, actualización para estado/archivado
create policy "Lectura publica reportes"
  on public.reportes for select using (true);

create policy "Crear reporte propio"
  on public.reportes for insert with check (auth.uid() = creado_por);

create policy "Actualizar reporte"
  on public.reportes for update using (true) with check (true);

-- Apoyos / Respaldos: cada usuario gestiona sus propios respaldos
create policy "Ver apoyos propios"
  on public.apoyos for select using (auth.uid() = usuario_id);

create policy "Crear apoyo propio"
  on public.apoyos for insert with check (auth.uid() = usuario_id);

create policy "Quitar apoyo propio"
  on public.apoyos for delete using (auth.uid() = usuario_id);

-- Historial de estados: lectura pública e inserción por usuarios activos
create policy "Lectura publica historial"
  on public.historial_estados for select using (true);

create policy "Crear historial"
  on public.historial_estados for insert with check (auth.uid() = cambiado_por);

-- ============================================================================
-- 7. STORAGE BUCKET PARA FOTOS (fotos-reportes)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('fotos-reportes', 'fotos-reportes', true)
on conflict (id) do nothing;

create policy "Lectura publica fotos"
  on storage.objects for select using (bucket_id = 'fotos-reportes');

create policy "Subida de fotos usuarios"
  on storage.objects for insert with check (
    bucket_id = 'fotos-reportes' and auth.role() = 'authenticated'
  );

-- Otorgar permisos a nivel de esquema y tablas para los roles de la API
grant usage on schema public to anon, authenticated;

grant select on public.categorias to anon, authenticated;
grant select, insert, update on public.reportes to anon, authenticated;
grant select, insert, delete on public.apoyos to anon, authenticated;
grant select, insert on public.historial_estados to anon, authenticated;

    -- ============================================================================
    -- SCRIPT DE DATOS INICIALES (5 REPORTES DE EJEMPLO + HISTORIAL DE ESTADOS)
    -- ============================================================================
    with nuevos_reportes as (
      insert into public.reportes (
        titulo,
        descripcion,
        categoria_id,
        estado,
        latitud,
        longitud,
        direccion,
        colonia,
        ciudad,
        foto_url,
        alias_autor,
        total_apoyos,
        archivado
      ) values
        (
          'Bache profundo en la Alameda Roosevelt',
          'Bache ancho en el carril hacia el oriente cerca del Parque Cuscatlán; obliga a invadir el carril contiguo y representa riesgo para motociclistas.',
          1, -- pothole
          'en_revision',
          13.6980,
          -89.2180,
          'Alameda Roosevelt y 25 Avenida Sur',
          'Colonia Flor Blanca',
          'San Salvador',
          'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=440&fit=crop&auto=format',
          'María J.',
          24,
          false
        ),
        (
          'Desborde de aguas negras cerca del Mercado Central',
          'Drenaje obstruido con fuga constante sobre el paso peatonal. Genera mal olor y riesgo sanitario para comerciantes y peatones.',
          8, -- water
          'pendiente',
          13.7000,
          -89.1940,
          '8.ª Calle Poniente y Avenida España',
          'Centro Histórico',
          'San Salvador',
          'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=700&h=440&fit=crop&auto=format',
          'José R.',
          41,
          false
        ),
        (
          'Acera hundida frente a centro escolar',
          'Tramo de acera colapsado que obliga a estudiantes y padres de familia a caminar sobre la calle en horas de entrada y salida.',
          4, -- sidewalk
          'en_revision',
          13.9900,
          -89.5580,
          '10.ª Avenida Sur',
          'Barrio San Sebastián',
          'Santa Ana',
          'https://images.unsplash.com/photo-1567789884554-0b844b597180?w=700&h=440&fit=crop&auto=format',
          'Ana P.',
          19,
          false
        ),
        (
          'Tragante obstruido provoca inundación en calle',
          'Rejilla de drenaje tapada con sedimentos y basura; con lluvias moderadas el agua cubre toda la calzada.',
          5, -- drainage
          'pendiente',
          13.6760,
          -89.2790,
          '2.ª Calle Poniente, cerca del Parque Daniel Hernández',
          'Centro',
          'Santa Tecla',
          'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=440&fit=crop&auto=format',
          'Vecino anónimo',
          15,
          false
        ),
        (
          'Luminarias apagadas en tramo peatonal',
          'Cinco luminarias sin servicio eléctrico dejaban la cuadra completamente a oscuras durante la noche.',
          2, -- streetlight
          'resuelto',
          13.6740,
          -89.2470,
          'Avenida El Espino',
          'Urbanización Madreselva',
          'Antiguo Cuscatlán',
          'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=700&h=440&fit=crop&auto=format',
          'Carlos A.',
          32,
          false
        )
      returning id, estado
    )
    insert into public.historial_estados (reporte_id, estado, nota)
    select
      id,
      'pendiente',
      'Reporte ciudadano recibido y georreferenciado.'
    from nuevos_reportes
    union all
    select
      id,
      'en_revision',
      'Cuadrilla técnica asignada para inspección en sitio.'
    from nuevos_reportes
    where estado in ('en_revision', 'resuelto')
    union all
    select
      id,
      'resuelto',
      'Reparación completada y servicio restablecido.'
    from nuevos_reportes
    where estado = 'resuelto';
