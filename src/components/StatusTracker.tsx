import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  COLORS,
  ESTADOS_ORDENADOS,
  getEstadoInfo,
  type IssueStatus,
} from '../data/issues';

const STEPS = ESTADOS_ORDENADOS.map((key) => getEstadoInfo(key));

interface Props {
  status: IssueStatus;
  compact?: boolean;
}

export default function StatusTracker({ status, compact }: Props) {
  const actual = getEstadoInfo(status);
  const current = actual.stepIndex;
  const activeColor = actual.color;

  if (compact) {
    return (
      <View style={styles.compactRow}>
        {STEPS.map((step, i) => {
          const isCompleted =
            i < current || (actual.key === 'resolved' && i === current);
          const isActive = i === current && actual.key !== 'resolved';

          const circleBg = isCompleted
            ? COLORS.green
            : isActive
            ? activeColor
            : COLORS.border;
          const textColor =
            isCompleted || isActive ? '#0d1117' : COLORS.muted;

          return (
            <View key={step.key} style={styles.compactStep}>
              <View style={[styles.compactCircle, { backgroundColor: circleBg }]}>
                <Text style={[styles.compactText, { color: textColor }]}>
                  {isCompleted ? '✓' : step.step}
                </Text>
              </View>
              {i < STEPS.length - 1 && (
                <View
                  style={[
                    styles.compactLine,
                    { backgroundColor: i < current ? COLORS.green : COLORS.border },
                  ]}
                />
              )}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.fullRow}>
      {STEPS.map((step, i) => {
        const isCompleted =
          i < current || (actual.key === 'resolved' && i === current);
        const isActive = i === current && actual.key !== 'resolved';
        const isLast = i === STEPS.length - 1;

        const circleBg = isCompleted
          ? COLORS.green
          : isActive
          ? activeColor
          : COLORS.border;
        const textColor =
          isCompleted || isActive ? '#0d1117' : COLORS.muted;
        const labelColor = isCompleted
          ? COLORS.green
          : isActive
          ? activeColor
          : COLORS.muted;

        return (
          <View key={step.key} style={styles.fullStepWrapper}>
            <View style={styles.fullStepInner}>
              <View style={styles.circleLineRow}>
                <View
                  style={[
                    styles.fullCircle,
                    { backgroundColor: circleBg },
                    !isCompleted && !isActive && styles.inactiveCircleBorder,
                    isActive && {
                      borderWidth: 3,
                      borderColor: `${activeColor}45`,
                    },
                  ]}
                >
                  <Text style={[styles.fullCircleText, { color: textColor }]}>
                    {isCompleted ? '✓' : step.step}
                  </Text>
                </View>
                {!isLast && (
                  <View
                    style={[
                      styles.fullLine,
                      { backgroundColor: i < current ? COLORS.green : COLORS.border },
                    ]}
                  />
                )}
              </View>
              <View style={styles.labelWrapper}>
                <Text style={[styles.stepLabel, { color: labelColor }]}>
                  {step.label}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactText: {
    fontSize: 9,
    fontWeight: '800',
  },
  compactLine: {
    height: 1.5,
    width: 16,
  },
  fullRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  fullStepWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  fullStepInner: {
    flex: 1,
    alignItems: 'center',
  },
  circleLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  fullCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  inactiveCircleBorder: {
    borderWidth: 1,
    borderColor: '#303949',
  },
  fullCircleText: {
    fontSize: 13,
    fontWeight: '800',
  },
  fullLine: {
    height: 2,
    flex: 1,
    marginHorizontal: 4,
  },
  labelWrapper: {
    marginTop: 8,
    paddingHorizontal: 2,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});
