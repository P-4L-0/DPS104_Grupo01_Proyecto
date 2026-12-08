import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert } from "react-native";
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
  idDispositivo: string | null;
  aliasUsuario: string;
  setAliasUsuario: (alias: string) => void;
  esAdmin: boolean;
  setEsAdmin: (value: boolean) => void;
  listaReportes: Issue[];
  cargando: boolean;
  guardando: boolean;
  errorRed: string | null;
  recargarReportes: () => Promise<void>;
  recargarHistorialReporte: (reporteId: string) => Promise<void>;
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
  archivarReporte: (id: string) => Promise<boolean>;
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

function mapearHistorial(rows: any[]): StatusHistoryEntry[] {
  return [...rows]
    .sort(
      (a: any, b: any) =>
        new Date(a.creado_en).getTime() - new Date(b.creado_en).getTime(),
    )
    .map((h: any) => ({
      id: h.id,
      status: SQL_A_ESTADO[h.estado] ?? "reported",
      date: h.creado_en,
      note: h.nota ?? "Actualización registrada.",
    }));
}

export function ReportesProvider({ children }: { children: React.ReactNode }) {
  const [idDispositivo, setIdDispositivo] = useState<string | null>(null);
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

  const sesionPendienteRef = useRef<Promise<string | null> | null>(null);

  const setAliasUsuario = useCallback((alias: string) => {
    setAliasUsuarioState(alias);
    AsyncStorage.setItem(STORAGE_ALIAS, alias).catch(() => {});
  }, []);

  // Garantiza sesión anónima real en Supabase y devuelve user.id
  const asegurarSesion = useCallback(async (): Promise<string | null> => {
    if (sesionPendienteRef.current) {
      return sesionPendienteRef.current;
    }

    const promesa = (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const existingUserId = sessionData.session?.user?.id;
        if (existingUserId) {
          setIdDispositivo(existingUserId);
          return existingUserId;
        }

        const { data: anonData, error } = await supabase.auth.signInAnonymously();
        if (error || !anonData.user) {
          return null;
        }
        setIdDispositivo(anonData.user.id);
        return anonData.user.id;
      } catch {
        return null;
      } finally {
        sesionPendienteRef.current = null;
      }
    })();

    sesionPendienteRef.current = promesa;
    return promesa;
  }, []);

  // Carga reportes, historial real y apoyos del usuario autenticado anónimamente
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
            id,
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
        const historialOrdenado = mapearHistorial(row.historial_estados ?? []);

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
          reportedBy: row.alias_autor?.trim() || "Vecino anónimo",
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
      setListaReportes((actual) => (actual.length === 0 ? SAMPLE_ISSUES : actual));
    } finally {
      setCargando(false);
    }
  }, [asegurarSesion]);

  const recargarHistorialReporte = useCallback(async (reporteId: string) => {
    try {
      const { data, error } = await supabase
        .from("historial_estados")
        .select("id, estado, nota, creado_en")
        .eq("reporte_id", reporteId)
        .order("creado_en", { ascending: true });

      if (error || !data || data.length === 0) return;

      const historialReal = mapearHistorial(data);
      const ultimoEstado = historialReal[historialReal.length - 1]?.status;

      setListaReportes((actual) =>
        actual.map((item) =>
          item.id === reporteId
            ? {
                ...item,
                status: ultimoEstado ?? item.status,
                statusHistory: historialReal,
              }
            : item,
        ),
      );
    } catch {
      // Mantener historial en memoria si no hay conexión
    }
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIdDispositivo(session?.user?.id ?? null);
    });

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
    asegurarSesion().then(() => {
      recargarReportes();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [asegurarSesion, recargarReportes]);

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
    usuarioId: string,
  ): Promise<string | null> => {
    try {
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      const ruta = `${usuarioId}/${Date.now()}.jpg`;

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
            "No se pudo iniciar sesión anónima en Supabase. Revisá tu internet.",
          );
          return null;
        }

        const autorLimpio = nuevo.reportedBy?.trim();
        if (autorLimpio && autorLimpio !== "Vecino anónimo") {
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

        const { data: historialInicial } = await supabase
          .from("historial_estados")
          .insert({
            reporte_id: insertado.id,
            estado: "pendiente",
            nota: "Reporte ciudadano recibido.",
            cambiado_por: uid,
          })
          .select("id, estado, nota, creado_en")
          .single();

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
          reportedBy: insertado.alias_autor?.trim() || "Vecino anónimo",
          reportedAt: insertado.creado_en ?? ahora,
          updatedAt: insertado.creado_en ?? ahora,
          upvotes: 0,
          photoUrl: fotoPublicaUrl ?? undefined,
          archived: false,
          statusHistory: [
            {
              id: historialInicial?.id,
              status: "reported",
              date: historialInicial?.creado_en ?? insertado.creado_en ?? ahora,
              note: historialInicial?.nota ?? "Reporte ciudadano recibido.",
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
        if (!uid) throw new Error("Sin sesión anónima activa");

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
          if (error && error.code !== "23505") throw error;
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

        let historialInsertado: any = null;
        if (uid) {
          const { data: histData, error: histError } = await supabase
            .from("historial_estados")
            .insert({
              reporte_id: id,
              estado: ESTADO_A_SQL[nuevoEstado],
              nota: notaLimpia,
              cambiado_por: uid,
            })
            .select("id, estado, nota, creado_en")
            .single();

          if (histError) throw histError;
          historialInsertado = histData;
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
                    {
                      id: historialInsertado?.id,
                      status: nuevoEstado,
                      date: historialInsertado?.creado_en ?? ahora,
                      note: historialInsertado?.nota ?? notaLimpia,
                    },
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

  const archivarReporte = useCallback(async (id: string): Promise<boolean> => {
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
      return true;
    } catch {
      Alert.alert(
        "Error al archivar",
        "No se pudo archivar el reporte. Verificá tu conexión.",
      );
      return false;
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
      recargarHistorialReporte,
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
      recargarHistorialReporte,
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
