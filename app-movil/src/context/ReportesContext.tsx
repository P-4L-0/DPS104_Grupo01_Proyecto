import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Alert, Platform } from "react-native";
import {
  SAMPLE_ISSUES,
  type Issue,
  type IssueCategory,
  type IssueStatus,
  type StatusHistoryEntry,
} from "../data/issues";
import { supabase } from "../lib/supabase";

export type FiltroCategoria = "todas" | IssueCategory;
export type FiltroEstado = "todos" | IssueStatus;
export type OrdenReportes = "recientes" | "apoyos";

export interface NuevoReporteInput {
  title: string;
  description: string;
  category: IssueCategory;
  reportedBy?: string;
  address: string;
  neighborhood: string;
  city: string;
  lat: number;
  lng: number;
  photoUrl?: string;
}

interface ReportesContextValue {
  idDispositivo: string;
  aliasUsuario: string;
  setAliasUsuario: (alias: string) => void;
  esAdmin: boolean;
  setEsAdmin: (value: boolean) => void;
  listaReportes: Issue[];
  cargando: boolean;
  guardando: boolean;
  errorRed: string | null;
  recargarReportes: () => Promise<void>;
  filtroCategoria: FiltroCategoria;
  setFiltroCategoria: (categoria: FiltroCategoria) => void;
  filtroEstado: FiltroEstado;
  setFiltroEstado: (estado: FiltroEstado) => void;
  ordenPor: OrdenReportes;
  setOrdenPor: (orden: OrdenReportes) => void;
  reportesSeguidos: string[];
  reportesApoyados: string[];
  haApoyado: (id: string) => boolean;
  estaSeguido: (id: string) => boolean;
  crearReporte: (nuevo: NuevoReporteInput) => Promise<Issue | null>;
  apoyarReporte: (id: string) => Promise<void>;
  toggleSeguirReporte: (id: string) => void;
  actualizarEstadoReporte: (
    id: string,
    nuevoEstado: IssueStatus,
    nota: string,
  ) => Promise<void>;
  archivarReporte: (id: string) => Promise<void>;
}

const ReportesContext = createContext<ReportesContextValue | undefined>(
  undefined,
);

const STORAGE_SEGUIDOS = "@reportes_comunitarios:seguidos";
const STORAGE_ALIAS = "@reportes_comunitarios:alias";

// Diccionarios de mapeo UI <-> SQL
const CATEGORIA_A_ID: Record<IssueCategory, number> = {
  pothole: 1,
  streetlight: 2,
  graffiti: 3,
  sidewalk: 4,
  drainage: 5,
  signage: 6,
  parks: 7,
  water: 8,
  electricity: 9,
  other: 10,
};

const ID_A_CATEGORIA: Record<number, IssueCategory> = {
  1: "pothole",
  2: "streetlight",
  3: "graffiti",
  4: "sidewalk",
  5: "drainage",
  6: "signage",
  7: "parks",
  8: "water",
  9: "electricity",
  10: "other",
};

const ESTADO_A_SQL: Record<IssueStatus, string> = {
  reported: "pendiente",
  inprogress: "en_revision",
  resolved: "resuelto",
};

const SQL_A_ESTADO: Record<string, IssueStatus> = {
  pendiente: "reported",
  en_revision: "inprogress",
  resuelto: "resolved",
};

function generarIdLocal(): string {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `disp-${Platform.OS}-${aleatorio}`;
}

export function ReportesProvider({ children }: { children: React.ReactNode }) {
  const [idDispositivo, setIdDispositivo] = useState<string>(generarIdLocal);
  const [aliasUsuario, setAliasUsuarioState] = useState<string>("");
  const [esAdmin, setEsAdmin] = useState<boolean>(false);
  const [listaReportes, setListaReportes] = useState<Issue[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [guardando, setGuardando] = useState<boolean>(false);
  const [errorRed, setErrorRed] = useState<string | null>(null);

  const [filtroCategoria, setFiltroCategoria] =
    useState<FiltroCategoria>("todas");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>("todos");
  const [ordenPor, setOrdenPor] = useState<OrdenReportes>("recientes");
  const [reportesApoyados, setReportesApoyados] = useState<string[]>([]);
  const [reportesSeguidos, setReportesSeguidos] = useState<string[]>([]);

  const setAliasUsuario = useCallback((alias: string) => {
    setAliasUsuarioState(alias);
    AsyncStorage.setItem(STORAGE_ALIAS, alias).catch(() => {});
  }, []);

  // Garantiza sesión anónima en Supabase y devuelve el userId
  const asegurarSesion = useCallback(async (): Promise<string | null> => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user?.id) {
      setIdDispositivo(sessionData.session.user.id);
      return sessionData.session.user.id;
    }

    const { data: anonData, error } = await supabase.auth.signInAnonymously();
    if (error || !anonData.user) {
      return null;
    }
    setIdDispositivo(anonData.user.id);
    return anonData.user.id;
  }, []);

  // Carga inicial desde AsyncStorage + Supabase
  const recargarReportes = useCallback(async () => {
    setCargando(true);
    setErrorRed(null);

    try {
      const uid = await asegurarSesion();

      const { data: rows, error } = await supabase
        .from("reportes")
        .select(
          `
          id,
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
          archivado,
          creado_en,
          actualizado_en,
          historial_estados (
            estado,
            nota,
            creado_en
          )
        `,
        )
        .eq("archivado", false)
        .order("creado_en", { ascending: false });

      if (error) throw error;

      const mapeados: Issue[] = (rows ?? []).map((row: any) => {
        const historialOrdenado: StatusHistoryEntry[] = (
          row.historial_estados ?? []
        )
          .sort(
            (a: any, b: any) =>
              new Date(a.creado_en).getTime() - new Date(b.creado_en).getTime(),
          )
          .map((h: any) => ({
            status: SQL_A_ESTADO[h.estado] ?? "reported",
            date: h.creado_en,
            note: h.nota ?? "Actualización registrada.",
          }));

        return {
          id: row.id,
          title: row.titulo,
          description: row.descripcion ?? "",
          category: ID_A_CATEGORIA[row.categoria_id] ?? "other",
          status: SQL_A_ESTADO[row.estado] ?? "reported",
          address: row.direccion,
          neighborhood: row.colonia || "Zona urbana",
          city: row.ciudad || "San Salvador",
          lat: row.latitud ?? 13.698,
          lng: row.longitud ?? -89.218,
          reportedBy: row.alias_autor || "Vecino anónimo",
          reportedAt: row.creado_en,
          updatedAt: row.actualizado_en ?? row.creado_en,
          upvotes: row.total_apoyos ?? 0,
          photoUrl: row.foto_url ?? undefined,
          archived: row.archivado ?? false,
          statusHistory:
            historialOrdenado.length > 0
              ? historialOrdenado
              : [
                  {
                    status: SQL_A_ESTADO[row.estado] ?? "reported",
                    date: row.creado_en,
                    note: "Reporte ciudadano recibido.",
                  },
                ],
        };
      });

      setListaReportes(mapeados);

      if (uid) {
        const { data: apoyosData } = await supabase
          .from("apoyos")
          .select("reporte_id")
          .eq("usuario_id", uid);

        if (apoyosData) {
          setReportesApoyados(apoyosData.map((a: any) => a.reporte_id));
        }
      }
    } catch (err: any) {
      console.error("Error Supabase:", err);
      setErrorRed(`Detalle: ${err?.message || JSON.stringify(err)}`);
      if (listaReportes.length === 0) {
        setListaReportes(SAMPLE_ISSUES);
      }
    } finally {
      setCargando(false);
    }
  }, [asegurarSesion, listaReportes.length]);

  useEffect(() => {
    async function inicializarLocales() {
      try {
        const [guardadosSeguidos, guardadoAlias] = await Promise.all([
          AsyncStorage.getItem(STORAGE_SEGUIDOS),
          AsyncStorage.getItem(STORAGE_ALIAS),
        ]);
        if (guardadosSeguidos) {
          setReportesSeguidos(JSON.parse(guardadosSeguidos));
        }
        if (guardadoAlias) {
          setAliasUsuarioState(guardadoAlias);
        }
      } catch {
        // Ignorar errores menores de lectura local
      }
    }

    inicializarLocales();
    recargarReportes();
  }, [recargarReportes]);

  const haApoyado = useCallback(
    (id: string) => reportesApoyados.includes(id),
    [reportesApoyados],
  );

  const estaSeguido = useCallback(
    (id: string) => reportesSeguidos.includes(id),
    [reportesSeguidos],
  );

  const subirFotoStorage = async (
    uri: string,
    userId: string,
  ): Promise<string | null> => {
    try {
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      const ruta = `${userId}/${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("fotos-reportes")
        .upload(ruta, arrayBuffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("fotos-reportes")
        .getPublicUrl(ruta);

      return data.publicUrl;
    } catch {
      return null;
    }
  };

  const crearReporte = useCallback(
    async (nuevo: NuevoReporteInput): Promise<Issue | null> => {
      setGuardando(true);
      try {
        const uid = await asegurarSesion();
        if (!uid) {
          Alert.alert(
            "Error de conexión",
            "No se pudo iniciar sesión en el servidor. Revisá tu internet.",
          );
          return null;
        }

        const autorLimpio = nuevo.reportedBy?.trim();
        if (autorLimpio) {
          setAliasUsuario(autorLimpio);
        }

        let fotoPublicaUrl: string | null = null;
        if (nuevo.photoUrl) {
          fotoPublicaUrl = await subirFotoStorage(nuevo.photoUrl, uid);
        }

        const ahora = new Date().toISOString();
        const { data: insertado, error } = await supabase
          .from("reportes")
          .insert({
            titulo: nuevo.title.trim(),
            descripcion: nuevo.description.trim(),
            categoria_id: CATEGORIA_A_ID[nuevo.category],
            estado: "pendiente",
            latitud: nuevo.lat,
            longitud: nuevo.lng,
            direccion: nuevo.address.trim(),
            colonia: nuevo.neighborhood.trim(),
            ciudad: nuevo.city.trim(),
            foto_url: fotoPublicaUrl,
            alias_autor: autorLimpio || "Vecino anónimo",
            creado_por: uid,
          })
          .select()
          .single();

        if (error || !insertado) throw error;

        await supabase.from("historial_estados").insert({
          reporte_id: insertado.id,
          estado: "pendiente",
          nota: "Reporte ciudadano recibido.",
          cambiado_por: uid,
        });

        const nuevoIssue: Issue = {
          id: insertado.id,
          title: insertado.titulo,
          description: insertado.descripcion ?? "",
          category: nuevo.category,
          status: "reported",
          address: insertado.direccion,
          neighborhood: insertado.colonia,
          city: insertado.ciudad,
          lat: insertado.latitud,
          lng: insertado.longitud,
          reportedBy: insertado.alias_autor,
          reportedAt: insertado.creado_en ?? ahora,
          updatedAt: insertado.creado_en ?? ahora,
          upvotes: 0,
          photoUrl: fotoPublicaUrl ?? undefined,
          archived: false,
          statusHistory: [
            {
              status: "reported",
              date: insertado.creado_en ?? ahora,
              note: "Reporte ciudadano recibido.",
            },
          ],
        };

        setListaReportes((actual) => [nuevoIssue, ...actual]);
        return nuevoIssue;
      } catch (err: any) {
        Alert.alert(
          "No se pudo enviar el reporte",
          err?.message || "Ocurrió un problema de red al guardar en Supabase.",
        );
        return null;
      } finally {
        setGuardando(false);
      }
    },
    [asegurarSesion, setAliasUsuario],
  );

  const apoyarReporte = useCallback(
    async (id: string) => {
      const yaApoyado = reportesApoyados.includes(id);

      // Actualización optimista inmediata en la UI
      setReportesApoyados((prev) =>
        yaApoyado ? prev.filter((item) => item !== id) : [...prev, id],
      );
      setListaReportes((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, upvotes: Math.max(0, r.upvotes + (yaApoyado ? -1 : 1)) }
            : r,
        ),
      );

      try {
        const uid = await asegurarSesion();
        if (!uid) throw new Error("Sin sesión activa");

        if (yaApoyado) {
          const { error } = await supabase
            .from("apoyos")
            .delete()
            .eq("reporte_id", id)
            .eq("usuario_id", uid);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("apoyos")
            .insert({ reporte_id: id, usuario_id: uid });
          if (error) throw error;
        }
      } catch {
        // Revertir si falló la red
        setReportesApoyados((prev) =>
          yaApoyado ? [...prev, id] : prev.filter((item) => item !== id),
        );
        setListaReportes((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, upvotes: Math.max(0, r.upvotes + (yaApoyado ? 1 : -1)) }
              : r,
          ),
        );
        Alert.alert(
          "Sin conexión",
          "No se pudo registrar tu respaldo. Intentá de nuevo.",
        );
      }
    },
    [asegurarSesion, reportesApoyados],
  );

  const toggleSeguirReporte = useCallback((id: string) => {
    setReportesSeguidos((actual) => {
      const siguiente = actual.includes(id)
        ? actual.filter((itemId) => itemId !== id)
        : [...actual, id];
      AsyncStorage.setItem(STORAGE_SEGUIDOS, JSON.stringify(siguiente)).catch(
        () => {},
      );
      return siguiente;
    });
  }, []);

  const actualizarEstadoReporte = useCallback(
    async (id: string, nuevoEstado: IssueStatus, nota: string) => {
      const ahora = new Date().toISOString();
      const notaLimpia =
        nota.trim() || "Estado actualizado por administración.";

      try {
        const uid = await asegurarSesion();

        const { error: updateError } = await supabase
          .from("reportes")
          .update({
            estado: ESTADO_A_SQL[nuevoEstado],
            actualizado_en: ahora,
          })
          .eq("id", id);

        if (updateError) throw updateError;

        if (uid) {
          await supabase.from("historial_estados").insert({
            reporte_id: id,
            estado: ESTADO_A_SQL[nuevoEstado],
            nota: notaLimpia,
            cambiado_por: uid,
          });
        }

        setListaReportes((actual) =>
          actual.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: nuevoEstado,
                  updatedAt: ahora,
                  statusHistory: [
                    ...item.statusHistory,
                    { status: nuevoEstado, date: ahora, note: notaLimpia },
                  ],
                }
              : item,
          ),
        );
      } catch {
        Alert.alert(
          "Error al actualizar",
          "No se pudo guardar el cambio de estado en la nube.",
        );
      }
    },
    [asegurarSesion],
  );

  const archivarReporte = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from("reportes")
        .update({ archivado: true })
        .eq("id", id);

      if (error) throw error;

      setListaReportes((actual) =>
        actual.map((item) =>
          item.id === id ? { ...item, archived: true } : item,
        ),
      );
    } catch {
      Alert.alert(
        "Error al archivar",
        "No se pudo archivar el reporte. Verificá tu conexión.",
      );
    }
  }, []);

  const value = useMemo<ReportesContextValue>(
    () => ({
      idDispositivo,
      aliasUsuario,
      setAliasUsuario,
      esAdmin,
      setEsAdmin,
      listaReportes,
      cargando,
      guardando,
      errorRed,
      recargarReportes,
      filtroCategoria,
      setFiltroCategoria,
      filtroEstado,
      setFiltroEstado,
      ordenPor,
      setOrdenPor,
      reportesSeguidos,
      reportesApoyados,
      haApoyado,
      estaSeguido,
      crearReporte,
      apoyarReporte,
      toggleSeguirReporte,
      actualizarEstadoReporte,
      archivarReporte,
    }),
    [
      idDispositivo,
      aliasUsuario,
      setAliasUsuario,
      esAdmin,
      listaReportes,
      cargando,
      guardando,
      errorRed,
      recargarReportes,
      filtroCategoria,
      filtroEstado,
      ordenPor,
      reportesSeguidos,
      reportesApoyados,
      haApoyado,
      estaSeguido,
      crearReporte,
      apoyarReporte,
      toggleSeguirReporte,
      actualizarEstadoReporte,
      archivarReporte,
    ],
  );

  return (
    <ReportesContext.Provider value={value}>
      {children}
    </ReportesContext.Provider>
  );
}

export function useReportes(): ReportesContextValue {
  const ctx = useContext(ReportesContext);
  if (!ctx) {
    throw new Error("useReportes debe usarse dentro de un ReportesProvider");
  }
  return ctx;
}
