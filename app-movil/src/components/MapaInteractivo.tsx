import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { CATEGORY_LABELS, COLORS, STATUS_META, type Issue } from '../data/issues';
import { PinIcon } from './Icons';
import StatusBadge from './StatusBadge';

interface MapaInteractivoProps {
  reportes: Issue[];
  seleccionadoId: string | null;
  onSeleccionar: (id: string) => void;
  onAbrirDetalle: (id: string) => void;
}

function proyectarCoordenada(lat: number, lng: number, todos: Issue[]) {
  if (todos.length <= 1) {
    return { x: 350, y: 145 };
  }
  const lats = todos.map((i) => i.lat);
  const lngs = todos.map((i) => i.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const pad = 52;
  const w = 700;
  const h = 300;
  const x =
    maxLng === minLng
      ? w / 2
      : pad + ((lng - minLng) / (maxLng - minLng)) * (w - pad * 2);
  const y =
    maxLat === minLat
      ? h / 2
      : pad + (1 - (lat - minLat) / (maxLat - minLat)) * (h - pad * 2);
  return { x, y };
}

export default function MapaInteractivo({
  reportes,
  seleccionadoId,
  onSeleccionar,
  onAbrirDetalle,
}: MapaInteractivoProps) {
  const seleccionado = reportes.find((r) => r.id === seleccionadoId) ?? null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.mapContainer}>
        <Svg
          style={StyleSheet.absoluteFill}
          viewBox="0 0 700 300"
          preserveAspectRatio="xMidYMid slice"
        >
          <Rect width="700" height="300" fill={COLORS.bg} />

          {/* Cuadrícula urbana */}
          {Array.from({ length: 10 }).map((_, i) => (
            <Line
              key={`h${i}`}
              x1="0"
              y1={i * 30}
              x2="700"
              y2={i * 30}
              stroke="#1a2030"
              strokeWidth="1"
            />
          ))}
          {Array.from({ length: 24 }).map((_, i) => (
            <Line
              key={`v${i}`}
              x1={i * 30}
              y1="0"
              x2={i * 30}
              y2="300"
              stroke="#1a2030"
              strokeWidth="1"
            />
          ))}

          {/* Calles y vías principales */}
          <Line x1="0" y1="108" x2="700" y2="108" stroke="#1e2a38" strokeWidth="5" />
          <Line x1="0" y1="198" x2="700" y2="198" stroke="#1e2a38" strokeWidth="4" />
          <Line x1="180" y1="0" x2="180" y2="300" stroke="#1e2a38" strokeWidth="4" />
          <Line x1="365" y1="0" x2="365" y2="300" stroke="#1e2a38" strokeWidth="4" />
          <Line x1="535" y1="0" x2="535" y2="300" stroke="#1e2a38" strokeWidth="4" />

          {/* Etiquetas de calles y referencias */}
          <SvgText x="26" y="102" fontSize="9" fill="#46576e" fontWeight="700">
            ALAMEDA ROOSEVELT
          </SvgText>
          <SvgText x="390" y="192" fontSize="9" fill="#46576e" fontWeight="700">
            CARRETERA PANAMERICANA
          </SvgText>
          <SvgText x="188" y="34" fontSize="9" fill="#46576e" fontWeight="700">
            AV. INDEPENDENCIA
          </SvgText>
          <SvgText x="374" y="34" fontSize="9" fill="#46576e" fontWeight="700">
            AV. ESPAÑA
          </SvgText>

          {/* Referencias de municipios / ciudades */}
          <SvgText x="72" y="242" fontSize="10" fill="#52657e" fontWeight="700">
            SANTA ANA
          </SvgText>
          <SvgText x="292" y="242" fontSize="10" fill="#52657e" fontWeight="700">
            SAN SALVADOR
          </SvgText>
          <SvgText x="556" y="138" fontSize="10" fill="#52657e" fontWeight="700">
            SAN MIGUEL
          </SvgText>

          {/* Franja bandera El Salvador */}
          <Rect x="0" y="0" width="4" height="300" fill="#0f47af" />
          <Rect x="4" y="0" width="3" height="300" fill="#f7fbff" />
          <Rect x="7" y="0" width="4" height="300" fill="#0f47af" />

          {/* Pines por estado */}
          {reportes.map((reporte) => {
            const { x, y } = proyectarCoordenada(reporte.lat, reporte.lng, reportes);
            const sel = reporte.id === seleccionadoId;
            const pinColor = STATUS_META[reporte.status].color;
            const iconTextColor = reporte.status === 'reported' ? '#ffffff' : '#0d1117';
            const symbol =
              reporte.status === 'reported'
                ? '!'
                : reporte.status === 'inprogress'
                ? '↺'
                : '✓';

            return (
              <G key={reporte.id} onPress={() => onSeleccionar(reporte.id)}>
                {sel && (
                  <Circle cx={x} cy={y} r="21" fill={pinColor} opacity="0.22" />
                )}
                <Circle
                  cx={x}
                  cy={y}
                  r={sel ? 13 : 10}
                  fill={pinColor}
                  stroke={sel ? '#ffffff' : COLORS.bg}
                  strokeWidth={sel ? 2.5 : 1.8}
                />
                <SvgText
                  x={x}
                  y={y + 3.5}
                  fontSize={sel ? '11' : '9'}
                  textAnchor="middle"
                  fill={iconTextColor}
                  fontWeight="bold"
                >
                  {symbol}
                </SvgText>
              </G>
            );
          })}
        </Svg>

        {/* Leyenda */}
        <View style={styles.legend}>
          {(['reported', 'inprogress', 'resolved'] as const).map((st) => (
            <View key={st} style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: STATUS_META[st].color }]}
              />
              <Text style={styles.legendText}>{STATUS_META[st].label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Tarjeta resumen del pin seleccionado */}
      {seleccionado ? (
        <Pressable
          onPress={() => onAbrirDetalle(seleccionado.id)}
          style={styles.previewCard}
        >
          <View style={styles.previewHeader}>
            <Text style={styles.previewCategory}>
              {CATEGORY_LABELS[seleccionado.category]}
            </Text>
            <StatusBadge status={seleccionado.status} size="sm" />
          </View>
          <Text style={styles.previewTitle} numberOfLines={2}>
            {seleccionado.title}
          </Text>
          <View style={styles.previewFooter}>
            <View style={styles.previewLocation}>
              <PinIcon size={12} color={COLORS.sky} />
              <Text style={styles.previewAddress} numberOfLines={1}>
                {seleccionado.address} · {seleccionado.city}
              </Text>
            </View>
            <Text style={styles.previewLink}>Ver detalle →</Text>
          </View>
        </Pressable>
      ) : (
        <View style={styles.hintBox}>
          <Text style={styles.hintText}>
            {reportes.length === 0
              ? 'No hay reportes que coincidan con los filtros actuales.'
              : 'Tocá un pin del mapa para ver su resumen y abrir el detalle.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
    marginBottom: 16,
  },
  mapContainer: {
    position: 'relative',
    width: '100%',
    height: 290,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  legend: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    color: COLORS.soft,
    fontSize: 11,
    fontWeight: '600',
  },
  previewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewCategory: {
    color: COLORS.sky,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  previewTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 10,
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  previewLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  previewAddress: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  previewLink: {
    color: COLORS.sky,
    fontSize: 12,
    fontWeight: '800',
  },
  hintBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    alignItems: 'center',
  },
  hintText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
