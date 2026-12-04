import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BarraFiltros, { type VistaInicio } from '../components/BarraFiltros';
import HeaderApp from '../components/HeaderApp';
import MapaInteractivo from '../components/MapaInteractivo';
import PanelReportesSeguidos from '../components/PanelReportesSeguidos';
import TarjetaReporte from '../components/TarjetaReporte';
import { useReportes } from '../context/ReportesContext';
import { COLORS } from '../data/issues';
import type { RootStackParamList, TabsParamList } from '../navigation/types';

type InicioNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabsParamList, 'Inicio'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function PantallaInicio() {
  const navigation = useNavigation<InicioNavigationProp>();
  const {
    esAdmin,
    listaReportes,
    cargando,
    errorRed,
    recargarReportes,
    filtroCategoria,
    filtroEstado,
    ordenPor,
    haApoyado,
    estaSeguido,
    apoyarReporte,
    toggleSeguirReporte,
  } = useReportes();

  const [vista, setVista] = useState<VistaInicio>('lista');
  const [mapaSeleccionadoId, setMapaSeleccionadoId] = useState<string | null>(null);

  const reportesFiltrados = useMemo(() => {
    const filtrados = listaReportes.filter((item) => {
      if (item.archived) return false;

      const catOk =
        filtroCategoria === 'todas' || item.category === filtroCategoria;
      const estadoOk = esAdmin
        ? filtroEstado === 'todos'
          ? item.status !== 'resolved'
          : item.status === filtroEstado
        : filtroEstado === 'todos' || item.status === filtroEstado;
      return catOk && estadoOk;
    });

    if (esAdmin) {
      return [...filtrados].sort((a, b) => b.upvotes - a.upvotes);
    }

    return [...filtrados].sort((a, b) => {
      if (ordenPor === 'apoyos') {
        return b.upvotes - a.upvotes;
      }
      return (
        new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
      );
    });
  }, [listaReportes, filtroCategoria, filtroEstado, ordenPor, esAdmin]);

  function abrirDetalle(reporteId: string) {
    navigation.navigate('DetalleReporte', { reporteId });
  }

  function irAReportar() {
    navigation.navigate('Reportar');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <HeaderApp
        onPressInicio={() => navigation.navigate('Inicio')}
        onPressReportar={irAReportar}
      />

      <FlatList
        data={vista === 'lista' ? reportesFiltrados : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshing={cargando}
        onRefresh={recargarReportes}
        ListHeaderComponent={
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>ACCIÓN CIUDADANA · EL SALVADOR</Text>
              <Text style={styles.heroTitle}>
                Reportá.{'\n'}
                <Text style={{ color: COLORS.sky }}>Seguí.</Text> Resolvé.
              </Text>
              <Text style={styles.body}>
                Hacé visible un problema local y seguí cada paso hasta su solución.
              </Text>
              <Pressable style={styles.primary} onPress={irAReportar}>
                <Text style={styles.primaryText}>+ Reportar un problema</Text>
              </Pressable>
            </View>

            {errorRed && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorRed}</Text>
                <Pressable style={styles.retryBtn} onPress={recargarReportes}>
                  <Text style={styles.retryText}>Reintentar</Text>
                </Pressable>
              </View>
            )}

            {esAdmin && (
              <View style={styles.notice}>
                <View style={styles.dot} />
                <View style={styles.noticeContent}>
                  <Text style={styles.noticeTitle}>Modo Administrador activo</Text>
                  <Text style={styles.noticeBody}>
                    Pendientes ordenados por cantidad de respaldos.
                  </Text>
                </View>
              </View>
            )}

            <PanelReportesSeguidos onAbrirDetalle={abrirDetalle} />

            <BarraFiltros vista={vista} onCambiarVista={setVista} />

            <View style={styles.sectionHeader}>
              <Text style={styles.section}>
                {vista === 'mapa'
                  ? 'Mapa de reportes'
                  : esAdmin
                  ? 'Prioridad de atención'
                  : 'Reportes recientes'}
              </Text>
              <Text style={styles.counterText}>
                {reportesFiltrados.length}{' '}
                {reportesFiltrados.length === 1 ? 'reporte' : 'reportes'}
              </Text>
            </View>

            {vista === 'mapa' && (
              <MapaInteractivo
                reportes={reportesFiltrados}
                seleccionadoId={mapaSeleccionadoId}
                onSeleccionar={setMapaSeleccionadoId}
                onAbrirDetalle={abrirDetalle}
              />
            )}

            {vista === 'lista' && cargando && reportesFiltrados.length === 0 && (
              <View style={styles.emptyBox}>
                <ActivityIndicator size="small" color={COLORS.sky} />
                <Text style={[styles.emptySubtitle, { marginTop: 10 }]}>
                  Cargando reportes desde la nube...
                </Text>
              </View>
            )}

            {vista === 'lista' && !cargando && reportesFiltrados.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Sin resultados</Text>
                <Text style={styles.emptySubtitle}>
                  No hay reportes que coincidan con los filtros seleccionados.
                </Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <TarjetaReporte
            reporte={item}
            apoyado={haApoyado(item.id)}
            seguido={estaSeguido(item.id)}
            onAbrirDetalle={() => abrirDetalle(item.id)}
            onApoyar={() => apoyarReporte(item.id)}
            onToggleSeguir={() => toggleSeguirReporte(item.id)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  list: {
    padding: 16,
    paddingBottom: 36,
  },
  hero: {
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    marginBottom: 14,
  },
  eyebrow: {
    color: COLORS.sky,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
    marginTop: 10,
  },
  body: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  primary: {
    alignSelf: 'flex-start',
    marginTop: 18,
    padding: 13,
    backgroundColor: COLORS.blue,
    borderRadius: 11,
  },
  primaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f8717155',
    backgroundColor: '#f8717118',
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f8717128',
    borderWidth: 1,
    borderColor: COLORS.red,
  },
  retryText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#2f75ff55',
    backgroundColor: '#2f75ff15',
    marginBottom: 16,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.sky,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  noticeBody: {
    color: COLORS.sky,
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  section: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  counterText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});
