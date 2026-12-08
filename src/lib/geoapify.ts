import { Alert } from "react-native";

export interface DireccionGeoapify {
  direccion: string;
  colonia: string;
  ciudad: string;
}

export async function obtenerDireccionDesdeCoordenadas(
  lat: number,
  lng: number,
): Promise<DireccionGeoapify | null> {
  const apiKey =
    process.env.EXPO_PUBLIC_GEOAPIFY_KEY ||
    process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;

  if (!apiKey) {
    Alert.alert("Geoapify", "No se encontró EXPO_PUBLIC_GEOAPIFY_KEY en .env");
    return null;
  }

  try {
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&lang=es&format=json&apiKey=${apiKey}`;
    const res = await fetch(url);

    if (!res.ok) {
      const errTxt = await res.text();
      Alert.alert("Error Geoapify", `Código ${res.status}: ${errTxt}`);
      return null;
    }

    const data = await res.json();
    const lugar = data?.results?.[0];
    if (!lugar) return null;

    // En El Salvador muchos pasajes no tienen 'street', así que usamos varias alternativas
    const calle =
      [lugar.street, lugar.housenumber].filter(Boolean).join(" ") ||
      lugar.address_line1 ||
      lugar.suburb ||
      lugar.neighbourhood ||
      lugar.formatted?.split(",")[0] ||
      "";

    const colonia =
      lugar.suburb ||
      lugar.neighbourhood ||
      lugar.district ||
      lugar.quarter ||
      "";

    const ciudad =
      lugar.city ||
      lugar.town ||
      lugar.municipality ||
      lugar.county ||
      "San Salvador";

    return {
      direccion: calle,
      colonia,
      ciudad,
    };
  } catch (err: any) {
    Alert.alert("Error red Geoapify", err?.message ?? "Fallo de conexión");
    return null;
  }
}
