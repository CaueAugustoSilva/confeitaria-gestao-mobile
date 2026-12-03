import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { LoadingView } from '../components/StateViews';
import { colors } from '../constants/theme';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { DataProvider } from '../contexts/DataContext';

// Tema de navegação: o fundo atrás das telas (laterais em telas largas) também é creme
const temaApp = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bg,
    primary: colors.primary,
    text: colors.choco,
    border: colors.border,
  },
};

function Navegacao() {
  const { user, loading } = useAuth();

  // Enquanto a sessão salva é restaurada, não decidimos entre login e telas internas
  if (loading) return <LoadingView message="Abrindo sua confeitaria..." />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      {/* Rotas públicas: só existem sem sessão */}
      <Stack.Protected guard={!user} redirectTo="/">
        <Stack.Screen name="login" />
        <Stack.Screen name="cadastro" />
      </Stack.Protected>
      {/* Rotas privadas: usuário não autenticado é enviado ao login */}
      <Stack.Protected guard={!!user} redirectTo="/login">
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={temaApp}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AuthProvider>
          <DataProvider>
            <StatusBar style="dark" />
            <Navegacao />
          </DataProvider>
        </AuthProvider>
      </View>
    </ThemeProvider>
  );
}
