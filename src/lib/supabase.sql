-- ============================================================================
-- 1. TABLA DE CATEGORÍAS (Sincronizada con IssueCategory de la app)
-- ============================================================================
create table if not exists public.categorias (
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
  (10, 'other', 'Otro')
on conflict (id) do nothing;

-- ============================================================================
-- 2. TABLA DE REPORTES
-- ============================================================================
create table if not exists public.reportes (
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
-- 3. TABLA DE APOYOS / RESPALDOS (1 respaldo por instalación y reporte)
-- ============================================================================
create table if not exists public.apoyos (
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  usuario_id uuid not null default auth.uid() references auth.users(id),
  creado_en timestamptz not null default now(),
  primary key (reporte_id, usuario_id)
);

-- ============================================================================
-- 4. TABLA DE HISTORIAL DE ESTADOS
-- ============================================================================
create table if not exists public.historial_estados (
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

drop trigger if exists trigger_total_apoyos on public.apoyos;
create trigger trigger_total_apoyos
after insert or delete on public.apoyos
for each row execute function public.actualizar_total_apoyos();

-- ============================================================================
-- 6. FUNCIONES RPC SEGURAS (cambiar_estado y archivar_reporte)
-- ============================================================================
create or replace function public.cambiar_estado(
  p_reporte_id uuid,
  p_estado text,
  p_nota text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_estado not in ('pendiente', 'en_revision', 'resuelto') then
    raise exception 'Estado inválido' using errcode = '22023';
  end if;

  update public.reportes
  set estado = p_estado,
      actualizado_en = now()
  where id = p_reporte_id
    and archivado = false;

  if not found then
    raise exception 'Reporte no encontrado' using errcode = 'PT404';
  end if;

  insert into public.historial_estados (reporte_id, estado, nota, cambiado_por)
  values (p_reporte_id, p_estado, p_nota, auth.uid());

  return jsonb_build_object('id', p_reporte_id, 'estado', p_estado);
end;
$$;

create or replace function public.archivar_reporte(p_reporte_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
begin
  select estado into v_estado
  from public.reportes
  where id = p_reporte_id;

  if v_estado is null then
    raise exception 'Reporte no encontrado' using errcode = 'PT404';
  end if;

  if v_estado <> 'resuelto' then
    raise exception 'Solo se archiva un reporte resuelto' using errcode = 'PT409';
  end if;

  update public.reportes
  set archivado = true,
      actualizado_en = now()
  where id = p_reporte_id;

  return jsonb_build_object('id', p_reporte_id, 'archivado', true);
end;
$$;

revoke all on function public.cambiar_estado(uuid, text, text) from public, anon;
revoke all on function public.archivar_reporte(uuid) from public, anon;
grant execute on function public.cambiar_estado(uuid, text, text) to authenticated;
grant execute on function public.archivar_reporte(uuid) to authenticated;

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) Y POLÍTICAS DE ACCESO
-- ============================================================================
alter table public.categorias enable row level security;
alter table public.reportes enable row level security;
alter table public.apoyos enable row level security;
alter table public.historial_estados enable row level security;

-- Limpiar políticas previas si se re-ejecuta el script
drop policy if exists "Lectura publica categorias" on public.categorias;
drop policy if exists "Lectura publica reportes" on public.reportes;
drop policy if exists "Crear reporte propio" on public.reportes;
drop policy if exists "Actualizar reporte" on public.reportes;
drop policy if exists "Ver apoyos propios" on public.apoyos;
drop policy if exists "Crear apoyo propio" on public.apoyos;
drop policy if exists "Quitar apoyo propio" on public.apoyos;
drop policy if exists "Lectura publica historial" on public.historial_estados;
drop policy if exists "Crear historial" on public.historial_estados;

-- Categorías: lectura pública
create policy "Lectura publica categorias"
  on public.categorias for select using (true);

-- Reportes: lectura de no archivados, creación propia, sin UPDATE directo (solo RPC)
create policy "Lectura publica reportes"
  on public.reportes for select using (archivado = false);

create policy "Crear reporte propio"
  on public.reportes for insert
  with check (
    auth.uid() = creado_por
    and estado = 'pendiente'
    and total_apoyos = 0
  );

-- Apoyos / Respaldos: cada instalación gestiona solo los suyos
create policy "Ver apoyos propios"
  on public.apoyos for select using (auth.uid() = usuario_id);

create policy "Crear apoyo propio"
  on public.apoyos for insert with check (auth.uid() = usuario_id);

create policy "Quitar apoyo propio"
  on public.apoyos for delete using (auth.uid() = usuario_id);

-- Historial de estados: lectura pública e inserción inicial del creador
create policy "Lectura publica historial"
  on public.historial_estados for select using (true);

create policy "Crear historial"
  on public.historial_estados for insert with check (auth.uid() = cambiado_por);

-- ============================================================================
-- 8. STORAGE BUCKET PARA FOTOS (fotos-reportes)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('fotos-reportes', 'fotos-reportes', true)
on conflict (id) do nothing;

drop policy if exists "Lectura publica fotos" on storage.objects;
drop policy if exists "Subida de fotos usuarios" on storage.objects;

create policy "Lectura publica fotos"
  on storage.objects for select using (bucket_id = 'fotos-reportes');

create policy "Subida de fotos usuarios"
  on storage.objects for insert with check (
    bucket_id = 'fotos-reportes'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Permisos de esquema y tablas (sin UPDATE directo en reportes)
grant usage on schema public to anon, authenticated;
grant select on public.categorias to anon, authenticated;
grant select, insert on public.reportes to anon, authenticated;
revoke update on public.reportes from anon, authenticated;
grant select, insert, delete on public.apoyos to anon, authenticated;
grant select, insert on public.historial_estados to anon, authenticated;
