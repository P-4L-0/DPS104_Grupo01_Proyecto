import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useReportes } from '../context/ReportesContext';
import { COLORS, getEstadoInfo } from '../data/issues';
import { CategoryIcon, StatusIcon } from './Icons';
import StatusBadge from './StatusBadge';
import StatusTracker from './StatusTracker';

interface PanelReportesSeguidosProps {
  onAbrirDetalle: (reporteId: string) => void;
}

export default function PanelReportesSeguidos({
  onAbrirDetalle,
}: PanelReportesSeguidosProps) {
  const { listaReportes, reportesSeguidos, toggleSeguirReporte } = useReportes();

  const seguidos = useMemo(
    () =>
      listaReportes.filter(
        (item) => reportesSeguidos.includes(item.id) && !item.archived,
      ),
    [listaReportes, reportesSeguidos],
  );

  const cantidadActualizados = useMemo(
    () => seguidos.filter((item) => getEstadoInfo(item.status).key !== 'reported').length,
    [seguidos],
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle}>Mis reportes seguidos</Text>
            {cantidadActualizados > 0 && (
              <View style={styles.updatePill}>
                <View style={styles.updateDot} />
                <Text style={styles.updatePillText}>
                  {cantidadActualizados}{' '}
                  {cantidadActualizados === 1 ? 'novedad' : 'novedades'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtitle}>
            {seguidos.length}{' '}
            {seguidos.length === 1 ? 'reporte seguido' : 'reportes seguidos'}
          </Text>
        </View>
        <View style={styles.badgeCounter}>
          <Text style={styles.badgeCounterText}>{seguidos.length}</Text>
        </View>
      </View>

      {seguidos.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No seguís ningún reporte</Text>
          <Text style={styles.emptySubtitle}>
            Tocá “Seguir” en cualquier reporte para guardarlo aquí localmente.
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {seguidos.map((reporte) => {
            const estadoInfo = getEstadoInfo(reporte.status);
            const tieneActualizacion = estadoInfo.key !== 'reported';
            return (
              <Pressable
                key={reporte.id}
                onPress={() => onAbrirDetalle(reporte.id)}
                style={[
                  styles.itemCard,
                  tieneActualizacion && { borderColor: estadoInfo.borderColor },
                ]}
              >
                <View style={[styles.statusStrip, { backgroundColor: estadoInfo.color }]} />

                {tieneActualizacion && (
                  <View style={styles.cardNoticeRow}>
                    <StatusIcon
                      status={estadoInfo.key}
                      size={12}
                      color={estadoInfo.color}
                    />
                    <Text
                      style={[styles.cardNoticeText, { color: estadoInfo.color }]}
                    >
                      Paso {estadoInfo.step}/3 · {estadoInfo.label}
                    </Text>
                  </View>
                )}

                <View style={styles.itemTop}>
                  <View style={styles.itemTitleGroup}>
                    <CategoryIcon
                      category={reporte.category}
                      size={15}
                      color={COLORS.sky}
                    />
                    <Text style={styles.itemTitle} numberOfLines={2}>
                      {reporte.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    hitSlop={8}
                    onPress={() => toggleSeguirReporte(reporte.id)}
                  >
                    <Text style={styles.untrackIcon}>✕</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.itemMeta}>
                  <StatusBadge status={estadoInfo.key} size="sm" />
                  <Text style={styles.itemCity} numberOfLines={1}>
                    {reporte.city}
                  </Text>
                </View>

                <StatusTracker status={estadoInfo.key} compact />
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 18,
  },
  header: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },
  updatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#34d39918',
    borderWidth: 1,
    borderColor: '#34d39955',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  updateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },
  updatePillText: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  badgeCounter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(47, 117, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(47, 117, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCounterText: {
    color: COLORS.sky,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyState: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.soft,
  },
  emptySubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 16,
  },
  horizontalList: {
    padding: 12,
    gap: 10,
  },
  itemCard: {
    width: 230,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    overflow: 'hidden',
  },
  statusStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  cardNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    marginBottom: 7,
  },
  cardNoticeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  itemTitleGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    flex: 1,
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 17,
    flex: 1,
  },
  untrackIcon: {
    fontSize: 12,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 10,
  },
  itemCity: {
    fontSize: 10,
    color: COLORS.muted,
    flexShrink: 1,
  },
});
