import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { COLORS } from '../data/issues';

interface EstadoVacioProps {
  etiqueta?: string;
  titulo: string;
  descripcion: string;
  textoBoton?: string;
  onPressBoton?: () => void;
}

export default function EstadoVacio({
  etiqueta = 'ERROR 404 • NO ENCONTRADO',
  titulo,
  descripcion,
  textoBoton = 'Volver al inicio',
  onPressBoton,
}: EstadoVacioProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
            <Circle
              cx="11"
              cy="11"
              r="7"
              stroke={COLORS.sky}
              strokeWidth="2"
            />
            <Line
              x1="16.5"
              y1="16.5"
              x2="21"
              y2="21"
              stroke={COLORS.sky}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line
              x1="9"
              y1="9"
              x2="13"
              y2="13"
              stroke={COLORS.sky}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <Line
              x1="13"
              y1="9"
              x2="9"
              y2="13"
              stroke={COLORS.sky}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </Svg>
        </View>

        <Text style={styles.eyebrow}>{etiqueta}</Text>
        <Text style={styles.title}>{titulo}</Text>
        <Text style={styles.description}>{descripcion}</Text>

        {onPressBoton && (
          <Pressable style={styles.button} onPress={onPressBoton}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 12H5M12 19l-7-7 7-7"
                stroke="#ffffff"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={styles.buttonText}>{textoBoton}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.bg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#2f75ff18',
    borderWidth: 1,
    borderColor: '#2f75ff44',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  eyebrow: {
    color: COLORS.sky,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 11,
    marginTop: 22,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
});
