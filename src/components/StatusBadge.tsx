import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getEstadoInfo, type IssueStatus } from '../data/issues';
import { StatusIcon } from './Icons';

interface Props {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: Props) {
  const info = getEstadoInfo(status);
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        isSmall ? styles.badgeSm : styles.badgeMd,
        { backgroundColor: info.bgColor, borderColor: info.borderColor },
      ]}
    >
      <StatusIcon
        status={info.key}
        size={isSmall ? 11 : 13}
        color={info.color}
      />
      <Text
        style={[
          styles.label,
          isSmall ? styles.labelSm : styles.labelMd,
          { color: info.color },
        ]}
      >
        {info.label}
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
