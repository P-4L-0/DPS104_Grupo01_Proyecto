const GEOAPIFY_KEY = process.env.EXPO_PUBLIC_GEOAPIFY_KEY ?? '';

export interface DireccionGeoapify {
  address: string;
  city: string;
  formatted: string;
}

/** Convierte coordenadas (lat, lng) en dirección y municipio */
export async function obtenerDireccionPorCoordenadas(
  lat: number,
  lng: number
): Promise<DireccionGeoapify | null> {
  if (!GEOAPIFY_KEY) return null;

  try {
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&lang=es&apiKey=${GEOAPIFY_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const props = data?.features?.[0]?.properties;
    if (!props) return null;

    const address =
      props.street ||
      props.address_line1 ||
      props.suburb ||
      props.formatted ||
      'Ubicación seleccionada';

    const city =
      props.city ||
      props.town ||
      props.municipality ||
      props.county ||
      props.state ||
      'El Salvador';

    return {
      address,
      city,
      formatted: props.formatted ?? `${address}, ${city}`,
    };
  } catch {
    return null;
  }
}
