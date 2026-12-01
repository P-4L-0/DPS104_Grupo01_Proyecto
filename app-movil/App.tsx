import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeIcon, ReportPlusIcon } from './src/components/Icons';
import { ReportesProvider } from './src/context/ReportesContext';
import { COLORS } from './src/data/issues';
import type { RootStackParamList, TabsParamList } from './src/navigation/types';
import DetalleReporte from './src/screens/DetalleReporte';
import PantallaCrearReporte from './src/screens/PantallaCrearReporte';
import PantallaInicio from './src/screens/PantallaInicio';

const Tab = createBottomTabNavigator<TabsParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bg,
    card: COLORS.card,
    border: COLORS.border,
    text: COLORS.text,
    primary: COLORS.blue,
  },
};

function NavegadorPestanas() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.sky,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '800',
        },
      }}
    >
      <Tab.Screen
        name="Inicio"
        component={PantallaInicio}
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ color, size }) => <HomeIcon size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Reportar"
        component={PantallaCrearReporte}
        options={{
          tabBarLabel: 'Reportar',
          tabBarIcon: ({ color, size }) => (
            <ReportPlusIcon size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ReportesProvider>
        <NavigationContainer theme={AppTheme}>
          <StatusBar style="light" />
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.bg },
            }}
          >
            <Stack.Screen name="Tabs" component={NavegadorPestanas} />
            <Stack.Screen name="DetalleReporte" component={DetalleReporte} />
          </Stack.Navigator>
        </NavigationContainer>
      </ReportesProvider>
    </SafeAreaProvider>
  );
}
