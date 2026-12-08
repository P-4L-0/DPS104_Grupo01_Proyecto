import React, { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CategoryIcon, PinIcon, StatusIcon } from "../components/Icons";
import ModalActualizarEstado from "../components/ModalActualizarEstado";
import StatusBadge from "../components/StatusBadge";
import StatusTracker from "../components/StatusTracker";
import { useReportes } from "../context/ReportesContext";
import { CATEGORY_LABELS, COLORS, getEstadoInfo } from "../data/issues";
import type { RootStackParamList } from "../navigation/types";

type DetalleRouteProp = RouteProp<RootStackParamList, "DetalleReporte">;
type DetalleNavProp = NativeStackNavigationProp<
  RootStackParamList,
  "DetalleReporte"
>;

function formatearFecha(fechaIso: string) {
  return new Date(fechaIso).toLocaleDateString("es-SV", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DetalleReporte() {
  const route = useRoute<DetalleRouteProp>();
  const navigation = useNavigation<DetalleNavProp>();
  const { reporteId } = route.params;

  const {
    listaReportes,
    esAdmin,
    haApoyado,
    estaSeguido,
    apoyarReporte,
    toggleSeguirReporte,
    actualizarEstadoReporte,
    archivarReporte,
    recargarHistorialReporte,
  } = useReportes();

  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    recargarHistorialReporte(reporteId);
  }, [reporteId, recargarHistorialReporte]);

  const reporte = listaReportes.find((item) => item.id === reporteId);

  if (!reporte) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>Reporte no encontrado</Text>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.back}>← Volver a los reportes</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const estadoInfo = getEstadoInfo(reporte.status);
  const apoyado = haApoyado(reporte.id);
  const seguido = estaSeguido(reporte.id);

  const metadatos = [
    {
      label: "Reportado por",
      value: reporte.reportedBy?.trim() || "Vecino anónimo",
    },
    { label: "Ciudad", value: reporte.city },
    { label: "Fecha del reporte", value: formatearFecha(reporte.reportedAt) },
    { label: "Respaldos comunitarios", value: String(reporte.upvotes) },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.screen}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.back}>← Volver a los reportes</Text>
        </Pressable>

        <View style={styles.detail}>
          <View
            style={[styles.statusLine, { backgroundColor: estadoInfo.color }]}
          />

          {reporte.photoUrl && (
            <Image
              source={{ uri: reporte.photoUrl }}
              style={styles.detailImage}
            />
          )}

          <View style={styles.detailBody}>
            <View style={styles.between}>
              <View style={styles.categoryWrap}>
                <CategoryIcon
                  category={reporte.category}
                  size={16}
                  color={COLORS.sky}
                />
                <Text style={styles.category}>
                  {CATEGORY_LABELS[reporte.category]}
                </Text>
              </View>
              <StatusBadge status={estadoInfo.key} />
            </View>

            <Text style={styles.detailTitle}>{reporte.title}</Text>

            <View style={styles.locationRow}>
              <PinIcon size={13} color={COLORS.sky} />
              <Text style={styles.location}>
                {reporte.address} · {reporte.city}
              </Text>
            </View>

            <Text style={styles.detailText}>{reporte.description}</Text>

            {/* Línea de progreso sincronizada con la insignia de estado */}
            <View style={styles.trackerBox}>
              <Text style={styles.trackerHeading}>PROGRESO DEL REPORTE</Text>
              <StatusTracker status={estadoInfo.key} />
            </View>

            {/* Metadatos */}
            <View style={styles.metaGrid}>
              {metadatos.map(({ label, value }) => (
                <View key={label} style={styles.metaCard}>
                  <Text style={styles.metaLabel}>{label}</Text>
                  <Text style={styles.metaValue}>{value}</Text>
                </View>
              ))}
            </View>

            {/* Botones de Respaldar / Seguir */}
            <View style={styles.cardActions}>
              <Pressable
                style={[
                  styles.action,
                  apoyado && {
                    backgroundColor: COLORS.blue,
                    borderColor: COLORS.blue,
                  },
                ]}
                onPress={() => apoyarReporte(reporte.id)}
              >
                <Text style={styles.actionText}>
                  {apoyado ? "Respaldado" : "Respaldar"} · {reporte.upvotes}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.action,
                  seguido && {
                    backgroundColor: "#16835c",
                    borderColor: "#16835c",
                  },
                ]}
                onPress={() => toggleSeguirReporte(reporte.id)}
              >
                <Text style={styles.actionText}>
                  {seguido ? "Siguiendo" : "Seguir reporte"}
                </Text>
              </Pressable>
            </View>

            {/* Botón condicional solo en Modo Administrador */}
            {esAdmin && (
              <Pressable
                style={styles.update}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.updateText}>Actualizar estado</Text>
              </Pressable>
            )}

            {/* Botón de Soft Delete cuando el reporte ya está resuelto y Modo Admin activo */}
            {esAdmin && estadoInfo.key === "resolved" && (
              <Pressable
                style={styles.archiveBtn}
                onPress={async () => {
                  const archivado = await archivarReporte(reporte.id);
                  if (archivado) {
                    navigation.goBack();
                  }
                }}
              >
                <Text style={styles.archiveText}>Archivar reporte</Text>
              </Pressable>
            )}

            <Text style={[styles.section, { marginTop: 26 }]}>
              Historial de actividad
            </Text>

            {reporte.statusHistory.length === 0 ? (
              <Text style={styles.timelineEmpty}>
                No hay movimientos registrados en el historial de estados.
              </Text>
            ) : (
              reporte.statusHistory.map((entry, index) => {
                const entryInfo = getEstadoInfo(entry.status);
                return (
                  <View
                    key={entry.id ?? `${entry.date}-${index}`}
                    style={styles.timeline}
                  >
                    <View style={styles.timelineTrack}>
                      <View
                        style={[
                          styles.timelineDot,
                          { backgroundColor: entryInfo.color },
                        ]}
                      />
                      {index < reporte.statusHistory.length - 1 && (
                        <View style={styles.timelineLine} />
                      )}
                    </View>
                    <View style={styles.timelineContent}>
                      <View style={styles.timelineTitleRow}>
                        <StatusIcon
                          status={entryInfo.key}
                          size={13}
                          color={entryInfo.color}
                        />
                        <Text
                          style={[
                            styles.timelineTitle,
                            { color: entryInfo.color },
                          ]}
                        >
                          {entryInfo.label}
                        </Text>
                      </View>
                      <Text style={styles.timelineNote}>{entry.note}</Text>
                      <Text style={styles.date}>
                        {formatearFecha(entry.date)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      <ModalActualizarEstado
        reporte={reporte}
        visible={modalVisible}
        onCerrar={() => setModalVisible(false)}
        onGuardar={actualizarEstadoReporte}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  screen: {
    padding: 16,
    paddingBottom: 50,
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  notFoundTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: 16,
  },
  back: {
    color: COLORS.sky,
    fontSize: 13,
    fontWeight: "700",
  },
  detail: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    overflow: "hidden",
  },
  statusLine: {
    height: 4,
  },
  detailImage: {
    width: "100%",
    height: 230,
  },
  detailBody: {
    padding: 18,
  },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  categoryWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  category: {
    color: COLORS.sky,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "900",
    marginTop: 14,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 11,
  },
  location: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  detailText: {
    color: COLORS.soft,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 18,
  },
  trackerBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginTop: 20,
  },
  trackerHeading: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 14,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 16,
  },
  metaCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  metaValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 18,
    paddingTop: 14,
  },
  action: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 12,
    alignItems: "center",
  },
  actionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "800",
  },
  update: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: "#2f75ff18",
    borderRadius: 11,
    padding: 13,
    alignItems: "center",
  },
  updateText: {
    color: COLORS.sky,
    fontSize: 13,
    fontWeight: "900",
  },
  archiveBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    padding: 13,
    alignItems: "center",
  },
  archiveText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "800",
  },
  section: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 12,
  },
  timeline: {
    flexDirection: "row",
    gap: 11,
  },
  timelineTrack: {
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  timelineLine: {
    width: 1,
    flex: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 17,
  },
  timelineTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timelineTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  timelineNote: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  timelineEmpty: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  date: {
    color: "#465267",
    fontSize: 10,
    marginTop: 4,
  },
});
