import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** false quando o arquivo .env ainda não foi preenchido (o app mostra uma tela de orientação). */
export const supabaseConfigurado = url.startsWith('http') && anonKey.length > 20;

/**
 * Cliente único do Supabase. A sessão do usuário é guardada no AsyncStorage,
 * por isso ele continua logado ao fechar e reabrir o app.
 */
export const supabase = createClient(supabaseConfigurado ? url : 'http://localhost:54321', supabaseConfigurado ? anonKey : 'sem-chave-configurada', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Renova o token só enquanto o app está aberto (recomendação do Supabase para React Native)
if (supabaseConfigurado && Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
