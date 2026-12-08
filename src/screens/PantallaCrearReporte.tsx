import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import HeaderApp from "../components/HeaderApp";
import { useReportes } from "../context/ReportesContext";
import { CATEGORY_LABELS, COLORS, type IssueCategory } from "../data/issues";
import { obtenerDireccionDesdeCoordenadas } from "../lib/geoapify";
import type { TabsParamList } from "../navigation/types";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as IssueCategory[];
const DRAFT_KEY = "@reportes_comunitarios:borrador_reporte";

export default function PantallaCrearReporte() {
  const navigation =
    useNavigation<BottomTabNavigationProp<TabsParamList, "Reportar">>();
  const { crearReporte, aliasUsuario, guardando } = useReportes();

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState<IssueCategory>("pothole");
  const [aliasAutor, setAliasAutor] = useState(aliasUsuario);
  const [coords, setCoords] = useState<Location.LocationObjectCoords | null>(
    null,
  );
  const [direccion, setDireccion] = useState("");
  const [colonia, setColonia] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [gpsDenegado, setGpsDenegado] = useState(false);
  const [alertaUbicacion, setAlertaUbicacion] = useState<{
    tipo: "ok" | "alerta";
    texto: string;
  } | null>(null);
  const [foto, setFoto] = useState<string | undefined>(undefined);
  const [camaraDenegada, setCamaraDenegada] = useState(false);
  const [alertaCamara, setAlertaCamara] = useState<string | null>(null);

  // 1. Recupera borrador y foto pendiente si Android mató la actividad al abrir la cámara
  useEffect(() => {
    let activo = true;

    async function restaurarSiAndroidReinicio() {
      try {
        const borradorRaw = await AsyncStorage.getItem(DRAFT_KEY);
        if (borradorRaw && activo) {
          const b = JSON.parse(borradorRaw);
          if (b.titulo) setTitulo(b.titulo);
          if (b.descripcion) setDescripcion(b.descripcion);
          if (b.categoria) setCategoria(b.categoria);
          if (b.aliasAutor) setAliasAutor(b.aliasAutor);
          if (b.direccion) setDireccion(b.direccion);
          if (b.colonia) setColonia(b.colonia);
          if (b.ciudad) setCiudad(b.ciudad);
          if (b.coords) setCoords(b.coords);
          if (b.foto && !String(b.foto).startsWith("data:")) setFoto(b.foto);
        }

        if (Platform.OS === "android") {
          const pendiente = await ImagePicker.getPendingResultAsync();
          if (
            activo &&
            pendiente &&
            "canceled" in pendiente &&
            !pendiente.canceled &&
            pendiente.assets &&
            pendiente.assets.length > 0
          ) {
            setFoto(pendiente.assets[0].uri);
          }
        }
      } catch {
        // Ignorar si no hay borrador previo
      }
    }

    restaurarSiAndroidReinicio();
    return () => {
      activo = false;
    };
  }, []);

  // 2. Guarda borrador mientras escribe (evita guardar data: URIs pesados en AsyncStorage)
  useEffect(() => {
    const fotoParaBorrador =
      foto && !foto.startsWith("data:") ? foto : undefined;
    const hayContenido =
      titulo ||
      descripcion ||
      direccion ||
      colonia ||
      ciudad ||
      coords ||
      fotoParaBorrador;

    if (!hayContenido) return;

    const timer = setTimeout(() => {
      AsyncStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          titulo,
          descripcion,
          categoria,
          aliasAutor,
          direccion,
          colonia,
          ciudad,
          coords,
          foto: fotoParaBorrador,
        }),
      ).catch(() => {});
    }, 300);

    return () => clearTimeout(timer);
  }, [
    titulo,
    descripcion,
    categoria,
    aliasAutor,
    direccion,
    colonia,
    ciudad,
    coords,
    foto,
  ]);

  async function solicitarUbicacion() {
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        setGpsDenegado(true);
        setAlertaUbicacion({
          tipo: "alerta",
          texto:
            "Permiso de ubicación GPS denegado. Completá los campos manuales de dirección, colonia y ciudad, o habilitá el permiso en Ajustes.",
        });
        return;
      }

      setAlertaUbicacion({
        tipo: "ok",
        texto: "Obteniendo coordenadas y buscando dirección...",
      });

      const ubicacion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords(ubicacion.coords);
      setGpsDenegado(false);

      // Geocodificación inversa con Geoapify
      const geo = await obtenerDireccionDesdeCoordenadas(
        ubicacion.coords.latitude,
        ubicacion.coords.longitude,
      );

      if (geo && geo.direccion) {
        setDireccion(geo.direccion);
        if (geo.colonia) setColonia(geo.colonia);
        if (geo.ciudad) setCiudad(geo.ciudad);

        setAlertaUbicacion({
          tipo: "ok",
          texto: `Ubicación detectada: ${geo.direccion}${geo.ciudad ? `, ${geo.ciudad}` : ""}.`,
        });
      } else {
        setAlertaUbicacion({
          tipo: "ok",
          texto:
            "GPS obtenido. No se encontró nombre exacto de calle; podés escribir una referencia arriba si querés.",
        });
      }
    } catch {
      setGpsDenegado(true);
      setAlertaUbicacion({
        tipo: "alerta",
        texto:
          "No pudimos obtener el GPS. Completá los campos manuales de dirección, colonia y ciudad, o abrí Ajustes.",
      });
    }
  }

  async function abrirCamara() {
    try {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) {
        setCamaraDenegada(true);
        setAlertaCamara(
          "Permiso de cámara denegado. Podés continuar sin fotografía o habilitar la cámara desde Ajustes.",
        );
        return;
      }

      const fotoParaBorrador =
        foto && !foto.startsWith("data:") ? foto : undefined;

      await AsyncStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          titulo,
          descripcion,
          categoria,
          aliasAutor,
          direccion,
          colonia,
          ciudad,
          coords,
          foto: fotoParaBorrador,
        }),
      ).catch(() => {});

      setCamaraDenegada(false);
      setAlertaCamara(null);

      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.3,
        allowsEditing: false,
        exif: false,
      });

      if (!resultado.canceled && resultado.assets.length > 0) {
        setFoto(resultado.assets[0].uri);
      }
    } catch {
      setCamaraDenegada(false);
      setAlertaCamara(
        "No fue posible abrir la cámara en este dispositivo. Podés continuar enviando el reporte sin fotografía.",
      );
    }
  }

  function continuarSinFoto() {
    setFoto(undefined);
    setCamaraDenegada(false);
    setAlertaCamara(null);
  }

  function reiniciarFormulario() {
    setTitulo("");
    setDescripcion("");
    setCategoria("pothole");
    setCoords(null);
    setDireccion("");
    setColonia("");
    setCiudad("");
    setGpsDenegado(false);
    setAlertaUbicacion(null);
    setFoto(undefined);
    setCamaraDenegada(false);
    setAlertaCamara(null);
    setAliasAutor(aliasUsuario);
    AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
  }

  function cancelar() {
    reiniciarFormulario();
    navigation.navigate("Inicio");
  }

  async function enviarReporte() {
    if (!titulo.trim() || !descripcion.trim()) {
      Alert.alert("Faltan datos", "Agregá título y descripción.");
      return;
    }

    const direccionLimpia = direccion.trim();
    const coloniaLimpia = colonia.trim();
    const ciudadLimpia = ciudad.trim();

    if (!coords && !direccionLimpia) {
      setAlertaUbicacion({
        tipo: "alerta",
        texto:
          "Escribí la dirección en el campo superior o usá el botón de GPS para ubicar el reporte.",
      });
      Alert.alert("Falta ubicación", "Escribí una dirección o usá el GPS.");
      return;
    }

    const creado = await crearReporte({
      title: titulo.trim(),
      description: descripcion.trim(),
      category: categoria,
      reportedBy: aliasAutor.trim() || "Vecino anónimo",
      address:
        direccionLimpia ||
        `${coords!.latitude.toFixed(6)}, ${coords!.longitude.toFixed(6)}`,
      neighborhood: coloniaLimpia || direccionLimpia || "Ubicación GPS",
      city: ciudadLimpia || (coords ? "Ubicación GPS" : "El Salvador"),
      lat: coords?.latitude ?? 13.6929,
      lng: coords?.longitude ?? -89.2182,
      photoUrl: foto,
    });

    if (!creado) return;

    reiniciarFormulario();
    navigation.navigate("Inicio");
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderApp
        onPressInicio={() => navigation.navigate("Inicio")}
        onPressReportar={() => navigation.navigate("Reportar")}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.screen}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={cancelar} disabled={guardando}>
            <Text style={styles.back}>← Cancelar</Text>
          </Pressable>

          <Text style={styles.eyebrow}>NUEVO REPORTE</Text>
          <Text style={styles.formTitle}>Contanos qué está pasando</Text>
          <Text style={styles.body}>
            La información clara ayuda a resolver el problema más rápido.
          </Text>

          <Text style={styles.label}>Categoría</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips}>
              {CATEGORIES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setCategoria(item)}
                  style={[styles.chip, categoria === item && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      categoria === item && { color: COLORS.sky },
                    ]}
                  >
                    {CATEGORY_LABELS[item]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <CampoTexto
            label="Título"
            value={titulo}
            onChangeText={setTitulo}
            placeholder="Descripción breve del problema"
          />

          <CampoTexto
            label="Descripción"
            value={descripcion}
            onChangeText={setDescripcion}
            placeholder="Gravedad, riesgos y tiempo"
            multiline
          />

          <Text style={styles.label}>Ubicación</Text>
          <View style={styles.permission}>
            {gpsDenegado && (
              <Text style={styles.inlineFieldLabel}>Dirección</Text>
            )}
            <TextInput
              value={direccion}
              onChangeText={setDireccion}
              placeholder="Escribe la calle o usa el botón de GPS"
              placeholderTextColor="#465267"
              style={styles.inputInsideCard}
            />

            {gpsDenegado && (
              <>
                <Text style={styles.inlineFieldLabel}>Colonia / Barrio</Text>
                <TextInput
                  value={colonia}
                  onChangeText={setColonia}
                  placeholder="Ej. Colonia Escalón"
                  placeholderTextColor="#465267"
                  style={styles.inputInsideCard}
                />

                <Text style={styles.inlineFieldLabel}>Ciudad / Municipio</Text>
                <TextInput
                  value={ciudad}
                  onChangeText={setCiudad}
                  placeholder="Ej. San Salvador"
                  placeholderTextColor="#465267"
                  style={styles.inputInsideCard}
                />
              </>
            )}

            <Text style={styles.body}>
              {coords
                ? `GPS activo: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
                : "Escribí la calle, colonia y referencia, o usá tu ubicación GPS."}
            </Text>

            {alertaUbicacion && (
              <View
                style={[
                  styles.alertBox,
                  alertaUbicacion.tipo === "ok"
                    ? styles.alertOk
                    : styles.alertWarning,
                ]}
              >
                <Text
                  style={[
                    styles.alertText,
                    alertaUbicacion.tipo === "ok"
                      ? styles.alertTextOk
                      : styles.alertTextWarning,
                  ]}
                >
                  {alertaUbicacion.texto}
                </Text>
              </View>
            )}

            <View style={styles.row}>
              <Pressable
                style={styles.smallPrimary}
                onPress={solicitarUbicacion}
              >
                <Text style={styles.smallPrimaryText}>
                  {coords ? "Actualizar GPS" : "Usar ubicación GPS"}
                </Text>
              </Pressable>
              {gpsDenegado && (
                <Pressable
                  style={styles.secondary}
                  onPress={() => Linking.openSettings()}
                >
                  <Text style={styles.secondaryText}>Abrir Ajustes</Text>
                </Pressable>
              )}
              {coords && (
                <Pressable
                  style={styles.secondary}
                  onPress={() => {
                    setCoords(null);
                    setAlertaUbicacion(null);
                  }}
                >
                  <Text style={styles.secondaryText}>Quitar GPS</Text>
                </Pressable>
              )}
            </View>
          </View>

          <Text style={styles.label}>Evidencia fotográfica (opcional)</Text>
          <View style={styles.permission}>
            {foto && <Image source={{ uri: foto }} style={styles.preview} />}
            <Text style={styles.permissionTitle}>
              {foto ? "Foto lista" : "Tomar una fotografía"}
            </Text>
            <Text style={styles.body}>
              La app solicitará permiso para abrir la cámara. Podés continuar
              sin foto.
            </Text>

            {alertaCamara && (
              <View style={[styles.alertBox, styles.alertWarning]}>
                <Text style={[styles.alertText, styles.alertTextWarning]}>
                  {alertaCamara}
                </Text>
              </View>
            )}

            <View style={styles.row}>
              {camaraDenegada ? (
                <>
                  <Pressable
                    style={styles.smallPrimary}
                    onPress={continuarSinFoto}
                  >
                    <Text style={styles.smallPrimaryText}>
                      Continuar sin foto
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.secondary}
                    onPress={() => Linking.openSettings()}
                  >
                    <Text style={styles.secondaryText}>Abrir Ajustes</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable style={styles.smallPrimary} onPress={abrirCamara}>
                    <Text style={styles.smallPrimaryText}>
                      {foto ? "Tomar otra" : "Abrir cámara"}
                    </Text>
                  </Pressable>
                  {foto && (
                    <Pressable
                      style={styles.secondary}
                      onPress={() => setFoto(undefined)}
                    >
                      <Text style={styles.secondaryText}>Quitar foto</Text>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </View>

          <CampoTexto
            label="Tu nombre o alias (opcional)"
            value={aliasAutor}
            onChangeText={setAliasAutor}
            placeholder="Ej. Vecino Pasaje 3 (Anónimo por defecto)"
          />

          <Pressable
            style={[styles.submit, guardando && { opacity: 0.6 }]}
            onPress={enviarReporte}
            disabled={guardando}
          >
            <Text style={styles.primaryText}>
              {guardando ? "Enviando reporte..." : "Enviar reporte"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function CampoTexto({
  label,
  multiline,
  ...props
}: React.ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor="#465267"
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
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
  back: {
    color: COLORS.sky,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 16,
  },
  eyebrow: {
    color: COLORS.sky,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  formTitle: {
    color: COLORS.text,
    fontSize: 25,
    fontWeight: "900",
    marginTop: 6,
  },
  body: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  label: {
    color: COLORS.soft,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 21,
    marginBottom: 8,
  },
  inlineFieldLabel: {
    color: COLORS.soft,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    color: COLORS.text,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 13,
    fontSize: 14,
  },
  inputInsideCard: {
    color: COLORS.text,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 13,
    fontSize: 14,
  },
  textarea: {
    height: 105,
    textAlignVertical: "top",
  },
  chips: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexShrink: 0,
  },
  chipActive: {
    borderColor: COLORS.blue,
    backgroundColor: "#2f75ff18",
  },
  chipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
    flexShrink: 0,
  },
  permission: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
  },
  permissionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
  },
  alertBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  alertWarning: {
    backgroundColor: "#fcd34d15",
    borderColor: "#fcd34d55",
  },
  alertOk: {
    backgroundColor: "#34d39915",
    borderColor: "#34d39955",
  },
  alertText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "700",
  },
  alertTextWarning: {
    color: COLORS.amber,
  },
  alertTextOk: {
    color: COLORS.green,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  smallPrimary: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.blue,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  smallPrimaryText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900",
  },
  secondary: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  secondaryText: {
    color: COLORS.soft,
    fontSize: 11,
    fontWeight: "800",
  },
  preview: {
    height: 190,
    width: "100%",
    borderRadius: 10,
    marginBottom: 13,
  },
  submit: {
    backgroundColor: COLORS.blue,
    borderRadius: 12,
    alignItems: "center",
    padding: 15,
    marginTop: 26,
  },
  primaryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "900",
  },
});
