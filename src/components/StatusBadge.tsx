import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IssueStatus } from '../data/issues';
import { COLORS, STATUS_LABELS } from '../data/issues';

interface Props {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

const STATUS_COLORS: Record<
  IssueStatus,
  { bg: string; border: string; text: string; dot: string }
> = {
  reported: {
    bg: `${COLORS.red}18`,
    border: `${COLORS.red}55`,
    text: COLORS.red,
    dot: COLORS.red,
  },
  inprogress: {
    bg: `${COLORS.amber}18`,
    border: `${COLORS.amber}55`,
    text: COLORS.amber,
    dot: COLORS.amber,
  },
  resolved: {
    bg: `${COLORS.green}18`,
    border: `${COLORS.green}55`,
    text: COLORS.green,
    dot: COLORS.green,
  },
};

export default function StatusBadge({ status, size = 'md' }: Props) {
  const palette = STATUS_COLORS[status];
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        isSmall ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <View
        style={[
          styles.dot,
          isSmall ? styles.dotSm : styles.dotMd,
          { backgroundColor: palette.dot },
        ]}
      />
      <Text
        style={[
          styles.label,
          isSmall ? styles.labelSm : styles.labelMd,
          { color: palette.text },
        ]}
      >
        {STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeMd: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dot: {
    borderRadius: 999,
  },
  dotSm: {
    width: 5,
    height: 5,
  },
  dotMd: {
    width: 7,
    height: 7,
  },
  label: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  labelSm: {
    fontSize: 9,
  },
  labelMd: {
    fontSize: 11,
  },
});
