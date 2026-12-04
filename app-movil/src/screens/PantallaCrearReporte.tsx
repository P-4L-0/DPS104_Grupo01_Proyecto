import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import HeaderApp from "../components/HeaderApp";
import { useReportes } from "../context/ReportesContext";
import { CATEGORY_LABELS, COLORS, type IssueCategory } from "../data/issues";
import type { TabsParamList } from "../navigation/types";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as IssueCategory[];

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
  const [manual, setManual] = useState(false);
  const [direccion, setDireccion] = useState("");
  const [alertaUbicacion, setAlertaUbicacion] = useState<{
    tipo: "ok" | "alerta";
    texto: string;
  } | null>(null);
  const [foto, setFoto] = useState<string | undefined>(undefined);
  const [alertaCamara, setAlertaCamara] = useState<string | null>(null);

  async function solicitarUbicacion() {
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        setManual(true);
        setAlertaUbicacion({
          tipo: "alerta",
          texto:
            "Permiso de ubicación denegado. Ingresá la dirección manualmente para continuar sin bloquear tu reporte.",
        });
        return;
      }

      const ubicacion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCoords(ubicacion.coords);
      setManual(false);
      setAlertaUbicacion({
        tipo: "ok",
        texto: "Ubicación GPS obtenida correctamente.",
      });
    } catch {
      setManual(true);
      setAlertaUbicacion({
        tipo: "alerta",
        texto:
          "No pudimos obtener el GPS. Ingresá la dirección manualmente para continuar.",
      });
    }
  }

  async function abrirCamara() {
    try {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) {
        setAlertaCamara(
          "Permiso de cámara denegado. Podés habilitarlo en los ajustes del dispositivo o enviar el reporte sin fotografía.",
        );
        Alert.alert(
          "Permiso denegado",
          "Habilitá la cámara desde los ajustes del dispositivo. Podés continuar creando el reporte sin foto.",
        );
        return;
      }

      setAlertaCamara(null);
      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.4,
        allowsEditing: false,
      });

      if (!resultado.canceled && resultado.assets.length > 0) {
        setFoto(resultado.assets[0].uri);
      }
    } catch {
      setAlertaCamara(
        "No fue posible abrir la cámara en este dispositivo. Podés continuar enviando el reporte sin fotografía.",
      );
    }
  }

  function reiniciarFormulario() {
    setTitulo("");
    setDescripcion("");
    setCategoria("pothole");
    setCoords(null);
    setManual(false);
    setDireccion("");
    setAlertaUbicacion(null);
    setFoto(undefined);
    setAlertaCamara(null);
    setAliasAutor(aliasUsuario);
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

    if (!coords && !direccion.trim()) {
      setManual(true);
      setAlertaUbicacion({
        tipo: "alerta",
        texto:
          "Usá el GPS o ingresá una dirección manual para ubicar el reporte.",
      });
      Alert.alert("Falta ubicación", "Usá GPS o ingresá una dirección.");
      return;
    }

    const creado = await crearReporte({
      title: titulo.trim(),
      description: descripcion.trim(),
      category: categoria,
      reportedBy: aliasAutor.trim() || "Vecino anónimo",
      address: coords
        ? `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`
        : direccion.trim(),
      neighborhood: coords ? "Ubicación GPS" : direccion.trim(),
      city: coords ? "Ubicación GPS" : "El Salvador",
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
            <Text style={styles.permissionTitle}>
              {coords ? "Ubicación lista" : "Usar ubicación actual"}
            </Text>
            <Text style={styles.body}>
              {coords
                ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
                : "Solicitaremos permiso para acceder al GPS."}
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
                  {coords ? "Actualizar GPS" : "Permitir ubicación"}
                </Text>
              </Pressable>
              <Pressable
                style={styles.secondary}
                onPress={() => {
                  setCoords(null);
                  setManual(true);
                }}
              >
                <Text style={styles.secondaryText}>Dirección manual</Text>
              </Pressable>
            </View>
          </View>

          {manual && (
            <CampoTexto
              label="Dirección o referencia"
              value={direccion}
              onChangeText={setDireccion}
              placeholder="Calle, colonia y municipio"
            />
          )}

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
  input: {
    color: COLORS.text,
    backgroundColor: COLORS.card,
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
    gap: 7,
    paddingRight: 16,
  },
  chip: {
    paddingHorizontal: 12,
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
    fontSize: 11,
    fontWeight: "800",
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
