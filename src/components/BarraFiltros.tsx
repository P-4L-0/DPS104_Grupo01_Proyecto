import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  useReportes,
  type FiltroCategoria,
  type FiltroEstado,
  type OrdenReportes,
} from '../context/ReportesContext';
import {
  CATEGORY_LABELS,
  COLORS,
  ESTADOS_ORDENADOS,
  getEstadoInfo,
  type IssueCategory,
} from '../data/issues';
import { GridIcon, MapIcon } from './Icons';

export type VistaInicio = 'lista' | 'mapa';

interface BarraFiltrosProps {
  vista: VistaInicio;
  onCambiarVista: (vista: VistaInicio) => void;
}

const CATEGORIAS = Object.keys(CATEGORY_LABELS) as IssueCategory[];

const ESTADOS: { key: FiltroEstado; label: string; color?: string }[] = [
  { key: 'todos', label: 'Todos' },
  ...ESTADOS_ORDENADOS.map((key) => {
    const info = getEstadoInfo(key);
    return { key, label: info.label, color: info.color };
  }),
];

const ORDENES: { key: OrdenReportes; label: string }[] = [
  { key: 'recientes', label: 'Más recientes' },
  { key: 'apoyos', label: 'Más respaldados' },
];

export default function BarraFiltros({ vista, onCambiarVista }: BarraFiltrosProps) {
  const {
    esAdmin,
    filtroCategoria,
    setFiltroCategoria,
    filtroEstado,
    setFiltroEstado,
    ordenPor,
    setOrdenPor,
  } = useReportes();

  return (
    <View style={styles.container}>
      {/* Fila superior: Vista Lista / Mapa + Orden */}
      <View style={styles.topRow}>
        <View style={styles.segmented}>
          <Pressable
            onPress={() => onCambiarVista('lista')}
            style={[styles.segmentBtn, vista === 'lista' && styles.segmentBtnActive]}
          >
            <GridIcon size={14} color={vista === 'lista' ? '#ffffff' : COLORS.muted} />
            <Text style={[styles.segmentText, vista === 'lista' && styles.segmentTextActive]}>
              Lista
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onCambiarVista('mapa')}
            style={[styles.segmentBtn, vista === 'mapa' && styles.segmentBtnActive]}
          >
            <MapIcon size={14} color={vista === 'mapa' ? '#ffffff' : COLORS.muted} />
            <Text style={[styles.segmentText, vista === 'mapa' && styles.segmentTextActive]}>
              Mapa
            </Text>
          </Pressable>
        </View>

        <View style={styles.sortGroup}>
          {ORDENES.map((opcion) => {
            const activo = esAdmin ? opcion.key === 'apoyos' : ordenPor === opcion.key;
            return (
              <Pressable
                key={opcion.key}
                disabled={esAdmin}
                onPress={() => setOrdenPor(opcion.key)}
                style={[
                  styles.sortPill,
                  activo && styles.sortPillActive,
                  esAdmin && !activo && styles.sortPillDisabled,
                ]}
              >
                <Text style={[styles.sortText, activo && styles.sortTextActive]}>
                  {opcion.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Filtros por estado */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.pillsRow}>
          {ESTADOS.map((estado) => {
            const activo = filtroEstado === estado.key;
            return (
              <Pressable
                key={estado.key}
                onPress={() => setFiltroEstado(estado.key)}
                style={[styles.statusPill, activo && styles.statusPillActive]}
              >
                {estado.color && (
                  <View style={[styles.statusDot, { backgroundColor: estado.color }]} />
                )}
                <Text style={[styles.statusText, activo && styles.statusTextActive]}>
                  {estado.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Píldoras de categorías (scroll horizontal, sin textos cortados) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.pillsRow}>
          <Pressable
            onPress={() => setFiltroCategoria('todas')}
            style={[styles.catPill, filtroCategoria === 'todas' && styles.catPillActive]}
          >
            <Text
              style={[
                styles.catText,
                filtroCategoria === 'todas' && styles.catTextActive,
              ]}
            >
              Todas las categorías
            </Text>
          </Pressable>

          {CATEGORIAS.map((cat) => {
            const activo = filtroCategoria === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setFiltroCategoria(cat as FiltroCategoria)}
                style={[styles.catPill, activo && styles.catPillActive]}
              >
                <Text style={[styles.catText, activo && styles.catTextActive]}>
                  {CATEGORY_LABELS[cat]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.blue,
  },
  segmentText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#ffffff',
  },
  sortGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  sortPillActive: {
    borderColor: COLORS.blue,
    backgroundColor: '#2f75ff18',
  },
  sortPillDisabled: {
    opacity: 0.45,
  },
  sortText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  sortTextActive: {
    color: COLORS.sky,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 16,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  statusPillActive: {
    borderColor: COLORS.blue,
    backgroundColor: '#2f75ff22',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    color: COLORS.soft,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 0,
  },
  statusTextActive: {
    color: COLORS.text,
  },
  catPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexShrink: 0,
  },
  catPillActive: {
    borderColor: COLORS.blue,
    backgroundColor: '#2f75ff18',
  },
  catText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 0,
  },
  catTextActive: {
    color: COLORS.sky,
  },
});
