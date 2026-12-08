import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_LABELS, COLORS, getEstadoInfo, type Issue } from '../data/issues';
import { CategoryIcon, PinIcon } from './Icons';
import StatusBadge from './StatusBadge';

interface TarjetaReporteProps {
  reporte: Issue;
  apoyado: boolean;
  seguido: boolean;
  onAbrirDetalle: () => void;
  onApoyar: () => void;
  onToggleSeguir: () => void;
}

export default function TarjetaReporte({
  reporte,
  apoyado,
  seguido,
  onAbrirDetalle,
  onApoyar,
  onToggleSeguir,
}: TarjetaReporteProps) {
  const estadoInfo = getEstadoInfo(reporte.status);

  return (
    <Pressable style={styles.card} onPress={onAbrirDetalle}>
      <View
        style={[
          styles.statusLine,
          { backgroundColor: estadoInfo.color },
        ]}
      />
      {reporte.photoUrl && (
        <Image source={{ uri: reporte.photoUrl }} style={styles.cardImage} />
      )}
      <View style={styles.cardBody}>
        <View style={styles.between}>
          <View style={styles.categoryWrap}>
            <CategoryIcon category={reporte.category} size={14} color={COLORS.sky} />
            <Text style={styles.category}>{CATEGORY_LABELS[reporte.category]}</Text>
          </View>
          <StatusBadge status={estadoInfo.key} size="sm" />
        </View>

        <Text style={styles.cardTitle}>{reporte.title}</Text>
        <Text style={styles.body} numberOfLines={2}>
          {reporte.description}
        </Text>

        <View style={styles.locationRow}>
          <PinIcon size={12} color={COLORS.sky} />
          <Text style={styles.location}>
            {reporte.neighborhood} · {reporte.city}
          </Text>
        </View>

        <View style={styles.cardActions}>
          <Pressable
            style={[styles.outline, apoyado && styles.blueOutline]}
            onPress={onApoyar}
          >
            <Text style={[styles.outlineText, apoyado && styles.blueText]}>
              {apoyado ? 'Respaldado' : 'Respaldar'} · {reporte.upvotes}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.outline, seguido && styles.greenOutline]}
            onPress={onToggleSeguir}
          >
            <Text style={[styles.outlineText, seguido && styles.greenText]}>
              {seguido ? 'Siguiendo' : 'Seguir'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    overflow: 'hidden',
    marginBottom: 12,
  },
  statusLine: {
    height: 4,
  },
  cardImage: {
    height: 170,
    width: '100%',
  },
  cardBody: {
    padding: 15,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  category: {
    flexShrink: 1,
    color: COLORS.sky,
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    marginTop: 11,
  },
  body: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 11,
  },
  location: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 16,
    paddingTop: 13,
  },
  outline: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
  },
  blueOutline: {
    borderColor: COLORS.blue,
    backgroundColor: '#2f75ff18',
  },
  greenOutline: {
    borderColor: COLORS.green,
    backgroundColor: '#34d39918',
  },
  outlineText: {
    color: COLORS.soft,
    fontSize: 11,
    fontWeight: '800',
  },
  blueText: {
    color: COLORS.sky,
  },
  greenText: {
    color: COLORS.green,
  },
});
