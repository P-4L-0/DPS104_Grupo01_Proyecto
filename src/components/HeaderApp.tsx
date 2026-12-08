import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useReportes } from '../context/ReportesContext';
import { COLORS } from '../data/issues';

interface HeaderAppProps {
  onPressInicio?: () => void;
  onPressReportar: () => void;
}

export default function HeaderApp({ onPressInicio, onPressReportar }: HeaderAppProps) {
  const { esAdmin, setEsAdmin } = useReportes();

  return (
    <View style={styles.header}>
      <Pressable onPress={onPressInicio} style={styles.brand}>
        <View style={styles.flag}>
          <View style={styles.flagBlue} />
          <View style={styles.flagWhite} />
          <View style={styles.flagBlue} />
        </View>
        <Text style={styles.brandText}>
          CivicReport<Text style={{ color: COLORS.sky }}>.sv</Text>
        </Text>
      </Pressable>

      <View style={styles.actions}>
        <View style={styles.adminToggle}>
          <Text style={[styles.adminLabel, esAdmin && styles.adminLabelActive]}>
            Admin
          </Text>
          <Switch
            value={esAdmin}
            onValueChange={setEsAdmin}
            trackColor={{ false: '#303949', true: COLORS.blue }}
            thumbColor={esAdmin ? '#ffffff' : '#a0aec0'}
            style={styles.switchCompact}
          />
        </View>

        <Pressable onPress={onPressReportar} style={styles.reportButton}>
          <Text style={styles.reportButtonText}>+ Reportar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flag: {
    width: 29,
    height: 29,
    borderRadius: 7,
    overflow: 'hidden',
  },
  flagBlue: {
    flex: 1,
    backgroundColor: '#0f47af',
  },
  flagWhite: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  brandText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adminLabel: {
    color: COLORS.soft,
    fontSize: 10,
    fontWeight: '800',
  },
  adminLabelActive: {
    color: COLORS.sky,
  },
  switchCompact: {
    transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }],
  },
  reportButton: {
    backgroundColor: COLORS.blue,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  reportButtonText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
});
