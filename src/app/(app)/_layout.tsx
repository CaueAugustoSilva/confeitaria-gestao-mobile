import { Redirect, Stack } from 'expo-router';

import { colors, estiloCena } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';

export default function AppLayout() {
  const { user } = useAuth();

  // Segunda barreira: sem sessão, nunca renderiza as telas internas
  if (!user) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primary,
        headerTransparent: false,
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { fontWeight: '700', color: colors.choco, fontSize: 17 },
        contentStyle: estiloCena,
      }}
    >
      {/* Padrão 1 (tabs): telas principais */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Padrão 2 (stack): detalhes e formulários empilhados sobre as tabs */}
      <Stack.Screen name="produto/[id]" options={{ title: 'Produto' }} />
      <Stack.Screen name="produto/form" options={{ title: 'Produto' }} />
      <Stack.Screen name="ingrediente-form" options={{ title: 'Ingrediente' }} />
      <Stack.Screen name="lancamento-form" options={{ title: 'Lançamento' }} />
    </Stack>
  );
}
