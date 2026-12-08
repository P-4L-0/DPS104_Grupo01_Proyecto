import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import {
  SAMPLE_ISSUES,
  type Issue,
  type IssueCategory,
  type IssueStatus,
} from '../data/issues';

export type FiltroCategoria = 'todas' | IssueCategory;
export type FiltroEstado = 'todos' | IssueStatus;
export type OrdenReportes = 'recientes' | 'apoyos';

export interface NuevoReporteInput {
  title: string;
  description: string;
  category: IssueCategory;
  address: string;
  neighborhood: string;
  city: string;
  lat: number;
  lng: number;
  photoUrl?: string;
}

interface ReportesContextValue {
  idDispositivo: string;
  esAdmin: boolean;
  setEsAdmin: (value: boolean) => void;
  listaReportes: Issue[];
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
  crearReporte: (nuevo: NuevoReporteInput) => Issue;
  apoyarReporte: (id: string) => void;
  toggleSeguirReporte: (id: string) => void;
  actualizarEstadoReporte: (id: string, nuevoEstado: IssueStatus, nota: string) => void;
}

const ReportesContext = createContext<ReportesContextValue | undefined>(undefined);

function generarIdDispositivo(): string {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `disp-${Platform.OS}-${aleatorio}`;
}

export function ReportesProvider({ children }: { children: React.ReactNode }) {
  const [idDispositivo] = useState<string>(generarIdDispositivo);
  const [esAdmin, setEsAdmin] = useState<boolean>(false);
  const [listaReportes, setListaReportes] = useState<Issue[]>(SAMPLE_ISSUES);
  const [filtroCategoria, setFiltroCategoria] = useState<FiltroCategoria>('todas');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');
  const [ordenPor, setOrdenPor] = useState<OrdenReportes>('recientes');
  const [apoyosPorDispositivo, setApoyosPorDispositivo] = useState<Record<string, string[]>>({
    [idDispositivo]: [],
  });
  const [reportesSeguidos, setReportesSeguidos] = useState<string[]>(['1', '4']);

  const reportesApoyados = useMemo(
    () => apoyosPorDispositivo[idDispositivo] ?? [],
    [apoyosPorDispositivo, idDispositivo],
  );

  const haApoyado = useCallback(
    (id: string) => reportesApoyados.includes(id),
    [reportesApoyados],
  );

  const estaSeguido = useCallback(
    (id: string) => reportesSeguidos.includes(id),
    [reportesSeguidos],
  );

  const crearReporte = useCallback((nuevo: NuevoReporteInput): Issue => {
    const ahora = new Date().toISOString();
    const reporte: Issue = {
      id: `user-${Date.now()}`,
      title: nuevo.title,
      description: nuevo.description,
      category: nuevo.category,
      status: 'reported',
      address: nuevo.address,
      neighborhood: nuevo.neighborhood,
      city: nuevo.city,
      lat: nuevo.lat,
      lng: nuevo.lng,
      reportedBy: 'Vos',
      reportedAt: ahora,
      updatedAt: ahora,
      upvotes: 0,
      photoUrl: nuevo.photoUrl,
      statusHistory: [
        {
          status: 'reported',
          date: ahora,
          note: 'Reporte ciudadano recibido.',
        },
      ],
    };
    setListaReportes((actual) => [reporte, ...actual]);
    return reporte;
  }, []);

  const apoyarReporte = useCallback(
    (id: string) => {
      const actuales = apoyosPorDispositivo[idDispositivo] ?? [];
      const yaApoyado = actuales.includes(id);

      setApoyosPorDispositivo((prev) => {
        const listaPrev = prev[idDispositivo] ?? [];
        const existe = listaPrev.includes(id);
        return {
          ...prev,
          [idDispositivo]: existe
            ? listaPrev.filter((itemId) => itemId !== id)
            : [...listaPrev, id],
        };
      });

      setListaReportes((prev) =>
        prev.map((reporte) => {
          if (reporte.id !== id) return reporte;
          const delta = yaApoyado ? -1 : 1;
          return {
            ...reporte,
            upvotes: Math.max(0, reporte.upvotes + delta),
          };
        }),
      );
    },
    [apoyosPorDispositivo, idDispositivo],
  );

  const toggleSeguirReporte = useCallback((id: string) => {
    setReportesSeguidos((actual) =>
      actual.includes(id)
        ? actual.filter((itemId) => itemId !== id)
        : [...actual, id],
    );
  }, []);

  const actualizarEstadoReporte = useCallback(
    (id: string, nuevoEstado: IssueStatus, nota: string) => {
      const ahora = new Date().toISOString();
      setListaReportes((actual) =>
        actual.map((item) =>
          item.id === id
            ? {
                ...item,
                status: nuevoEstado,
                updatedAt: ahora,
                statusHistory: [
                  ...item.statusHistory,
                  { status: nuevoEstado, date: ahora, note: nota.trim() },
                ],
              }
            : item,
        ),
      );
    },
    [],
  );

  const value = useMemo<ReportesContextValue>(
    () => ({
      idDispositivo,
      esAdmin,
      setEsAdmin,
      listaReportes,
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
    }),
    [
      idDispositivo,
      esAdmin,
      listaReportes,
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
    ],
  );

  return (
    <ReportesContext.Provider value={value}>{children}</ReportesContext.Provider>
  );
}

export function useReportes(): ReportesContextValue {
  const ctx = useContext(ReportesContext);
  if (!ctx) {
    throw new Error('useReportes debe usarse dentro de un ReportesProvider');
  }
  return ctx;
}
