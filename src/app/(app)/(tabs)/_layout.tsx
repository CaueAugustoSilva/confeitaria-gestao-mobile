import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, type ColorValue } from 'react-native';

import { colors, estiloCena, LARGURA_MAXIMA } from '../../../constants/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function aba(titulo: string, icone: IconName, iconeAtivo: IconName) {
  return {
    title: titulo,
    tabBarIcon: ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
      <Ionicons name={focused ? iconeAtivo : icone} size={size} color={color as string} />
    ),
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { fontWeight: '700', color: colors.choco, fontSize: 17 },
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: '#fff',
          borderColor: colors.border,
          borderWidth: 1,
          borderTopColor: colors.border,
          borderRadius: 14,
          shadowColor: colors.choco,
          shadowOpacity: 0.09,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
          elevation: 4,
          marginBottom: Platform.OS === 'web' ? 18 : 4,
          marginTop: 6,
          width: '100%',
          maxWidth: LARGURA_MAXIMA,
          alignSelf: 'center',
          minHeight: 62,
          paddingTop: 4,
        },
        sceneStyle: estiloCena,
      }}
    >
      <Tabs.Screen name="index" options={aba('Início', 'home-outline', 'home')} />
      <Tabs.Screen name="produtos" options={aba('Catálogo', 'cafe-outline', 'cafe')} />
      <Tabs.Screen name="ingredientes" options={aba('Ingredientes', 'basket-outline', 'basket')} />
      <Tabs.Screen name="financeiro" options={aba('Financeiro', 'cash-outline', 'cash')} />
      <Tabs.Screen name="perfil" options={aba('Perfil', 'person-outline', 'person')} />
    </Tabs>
  );
}
