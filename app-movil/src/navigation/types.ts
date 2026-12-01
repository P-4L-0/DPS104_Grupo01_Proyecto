import type { NavigatorScreenParams } from '@react-navigation/native';

export type TabsParamList = {
  Inicio: undefined;
  Reportar: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabsParamList>;
  DetalleReporte: { reporteId: string };
};
