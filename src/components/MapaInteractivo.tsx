import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  CATEGORY_LABELS,
  COLORS,
  ESTADOS_ORDENADOS,
  getEstadoInfo,
  type Issue,
} from '../data/issues';
import { PinIcon } from './Icons';
import StatusBadge from './StatusBadge';

interface MapaInteractivoProps {
  reportes: Issue[];
  seleccionadoId: string | null;
  onSeleccionar: (id: string) => void;
  onAbrirDetalle: (id: string) => void;
}

const DEFAULT_CENTER = { lat: 13.7942, lng: -88.8965 }; // Centro de El Salvador
const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

export default function MapaInteractivo({
  reportes,
  seleccionadoId,
  onSeleccionar,
  onAbrirDetalle,
}: MapaInteractivoProps) {
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const seleccionado = reportes.find((r) => r.id === seleccionadoId) ?? null;

  /** Envía comandos JS al WebView nativo o al iframe en Web */
  const enviarAlMapa = (code: string) => {
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(
        { __leafletExec: code },
        '*'
      );
    } else {
      webViewRef.current?.injectJavaScript(`${code}; true;`);
    }
  };

  // Escuchar mensajes del iframe cuando se ejecuta en Expo Web
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const handleWindowMessage = (event: MessageEvent) => {
      try {
        const data =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.type === 'READY') {
          setMapReady(true);
        } else if (data?.type === 'SELECT_PIN' && data.id) {
          onSeleccionar(data.id);
        }
      } catch {
        // Ignorar mensajes externos
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [onSeleccionar]);

  const pinesPayload = useMemo(
    () =>
      reportes.map((r) => {
        const info = getEstadoInfo(r.status);
        return {
          id: r.id,
          lat: r.lat,
          lng: r.lng,
          color: info.color,
          symbol: info.symbol,
          textColor: info.key === 'reported' ? '#ffffff' : '#0d1117',
        };
      }),
    [reportes]
  );

  // Sincronizar pines y pin seleccionado con Leaflet
  useEffect(() => {
    if (!mapReady) return;
    const payload = JSON.stringify({
      pins: pinesPayload,
      selectedId: seleccionado?.id ?? null,
    });

    enviarAlMapa(`if (window.updateMapData) window.updateMapData(${payload})`);
  }, [mapReady, pinesPayload, seleccionado?.id]);

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'READY') {
        setMapReady(true);
      } else if (data.type === 'SELECT_PIN' && data.id) {
        onSeleccionar(data.id);
      }
    } catch {
      // Ignorar
    }
  };

  const leafletHtml = useMemo(() => {
    // Usa Mapbox Dark si existe el token; si no, usa CartoDB Dark como respaldo
    const tileUrl = MAPBOX_TOKEN
      ? `https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/512/{z}/{x}/{y}@2x?access_token=${MAPBOX_TOKEN}`
      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    const tileOptions = MAPBOX_TOKEN
      ? `{ tileSize: 512, zoomOffset: -1, maxZoom: 19 }`
      : `{ subdomains: 'abcd', maxZoom: 19 }`;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: ${COLORS.bg}; overflow: hidden; }
    .leaflet-control-attribution { display: none !important; }
    .leaflet-control-zoom a {
      background: rgba(13, 17, 23, 0.92) !important;
      color: #f0f6fc !important;
      border-color: #30363d !important;
    }
    .pin-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .pin-halo {
      position: absolute;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      opacity: 0.28;
      pointer-events: none;
    }
    .pin-circle {
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      box-shadow: 0 2px 6px rgba(0,0,0,0.65);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    function postToHost(payload) {
      const msg = JSON.stringify(payload);
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent) {
        window.parent.postMessage(msg, '*');
      }
    }

    window.addEventListener('message', function(event) {
      if (event.data && event.data.__leafletExec) {
        try {
          new Function(event.data.__leafletExec)();
        } catch (e) {}
      }
    });

    const map = L.map('map', {
      center: [${DEFAULT_CENTER.lat}, ${DEFAULT_CENTER.lng}],
      zoom: 9,
      zoomControl: true
    });

    L.tileLayer('${tileUrl}', ${tileOptions}).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    let initialBoundsFitted = false;

    window.updateMapData = function(data) {
      markersLayer.clearLayers();

      const bounds = [];
      data.pins.forEach(pin => {
        const isSel = pin.id === data.selectedId;
        const size = isSel ? 26 : 20;
        const fontSize = isSel ? 12 : 10;
        const border = isSel ? '2.5px solid #ffffff' : '1.8px solid ${COLORS.bg}';
        const halo = isSel
          ? '<div class="pin-halo" style="background:' + pin.color + ';"></div>'
          : '';

        const icon = L.divIcon({
          className: '',
          html:
            '<div class="pin-wrapper" style="width:40px;height:40px;">' +
              halo +
              '<div class="pin-circle" style="width:' + size + 'px;height:' + size + 'px;background:' + pin.color + ';color:' + pin.textColor + ';font-size:' + fontSize + 'px;border:' + border + ';">' +
                pin.symbol +
              '</div>' +
            '</div>',
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });

        const marker = L.marker([pin.lat, pin.lng], { icon });
        marker.on('click', () => {
          postToHost({ type: 'SELECT_PIN', id: pin.id });
        });
        marker.addTo(markersLayer);
        bounds.push([pin.lat, pin.lng]);
      });

      if (!initialBoundsFitted && bounds.length > 0) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
        initialBoundsFitted = true;
      }
    };

    postToHost({ type: 'READY' });
  </script>
</body>
</html>
    `;
  }, []);

  return (
    <View style={styles.wrapper}>
      <View style={styles.mapContainer}>
        {/* Franja bandera El Salvador */}
        <View style={styles.flagStrip} pointerEvents="none">
          <View style={[styles.flagBand, { backgroundColor: '#0f47af' }]} />
          <View style={[styles.flagBand, { backgroundColor: '#f7fbff', width: 3 }]} />
          <View style={[styles.flagBand, { backgroundColor: '#0f47af' }]} />
        </View>

        {Platform.OS === 'web' ? (
          <iframe
            ref={iframeRef}
            srcDoc={leafletHtml}
            title="Mapa de reportes"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              backgroundColor: COLORS.bg,
            }}
          />
        ) : (
          <WebView
            ref={webViewRef}
            source={{ html: leafletHtml }}
            style={styles.webview}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            overScrollMode="never"
          />
        )}

        {/* Leyenda */}
        <View style={styles.legend}>
          {ESTADOS_ORDENADOS.map((st) => {
            const info = getEstadoInfo(st);
            return (
              <View key={st} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: info.color }]}
                />
                <Text style={styles.legendText}>{info.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Tarjeta resumen del pin seleccionado */}
      {seleccionado ? (
        <Pressable
          onPress={() => onAbrirDetalle(seleccionado.id)}
          style={styles.previewCard}
        >
          <View style={styles.previewHeader}>
            <Text style={styles.previewCategory}>
              {CATEGORY_LABELS[seleccionado.category]}
            </Text>
            <StatusBadge status={seleccionado.status} size="sm" />
          </View>
          <Text style={styles.previewTitle} numberOfLines={2}>
            {seleccionado.title}
          </Text>
          <View style={styles.previewFooter}>
            <View style={styles.previewLocation}>
              <PinIcon size={12} color={COLORS.sky} />
              <Text style={styles.previewAddress} numberOfLines={1}>
                {seleccionado.address} · {seleccionado.city}
              </Text>
            </View>
            <Text style={styles.previewLink}>Ver detalle →</Text>
          </View>
        </Pressable>
      ) : (
        <View style={styles.hintBox}>
          <Text style={styles.hintText}>
            {reportes.length === 0
              ? 'No hay reportes que coincidan con los filtros actuales.'
              : 'Desplazá el mapa y tocá un pin para ver su resumen y abrir el detalle.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
    marginBottom: 16,
  },
  mapContainer: {
    position: 'relative',
    width: '100%',
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  webview: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flagStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    zIndex: 10,
  },
  flagBand: {
    width: 4,
    height: '100%',
  },
  legend: {
    position: 'absolute',
    bottom: 10,
    left: 14,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: 'rgba(13, 17, 23, 0.92)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    color: COLORS.soft,
    fontSize: 11,
    fontWeight: '600',
  },
  previewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewCategory: {
    color: COLORS.sky,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  previewTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 10,
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  previewLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  previewAddress: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  previewLink: {
    color: COLORS.sky,
    fontSize: 12,
    fontWeight: '800',
  },
  hintBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    alignItems: 'center',
  },
  hintText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
