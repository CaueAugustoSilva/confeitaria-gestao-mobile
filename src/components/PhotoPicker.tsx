import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { enviarFoto, escolherFoto, type OrigemFoto } from '../services/imageService';
import { supabaseConfigurado } from '../services/supabase';
import { avisar } from '../utils/dialogs';
import { haptico } from '../utils/feedback';

type Props = {
  uri?: string;
  onChange: (uri: string | undefined) => void;
};

/** Foto do produto: câmera/galeria (expo-image-picker) enviada ao Supabase Storage. */
export function PhotoPicker({ uri, onChange }: Props) {
  const { user } = useAuth();
  const [enviando, setEnviando] = useState(false);

  async function abrir(origem: OrigemFoto) {
    if (!user) return;
    try {
      const local = await escolherFoto(origem);
      if (!local) return;
      setEnviando(true);
      const fotoSalva = await enviarFoto(local, user.id);
      onChange(fotoSalva);
      haptico.sucesso();
    } catch (e) {
      haptico.erro();
      avisar('Não foi possível usar a foto', e instanceof Error ? e.message : 'Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  function escolher() {
    haptico.toque();
    // na web não há menu de opções: abre direto o seletor de arquivos
    if (Platform.OS === 'web') {
      abrir('galeria');
      return;
    }
    const botoes = [
      { text: 'Tirar foto', onPress: () => abrir('camera') },
      { text: 'Escolher da galeria', onPress: () => abrir('galeria') },
      ...(uri ? [{ text: 'Remover foto', style: 'destructive' as const, onPress: () => onChange(undefined) }] : []),
      { text: 'Cancelar', style: 'cancel' as const },
    ];
    Alert.alert('Foto do produto', 'Como deseja adicionar a foto?', botoes);
  }

  return (
    <Pressable
      onPress={escolher}
      disabled={enviando}
      style={styles.box}
      accessibilityRole="button"
      accessibilityLabel="Adicionar foto do produto"
    >
      {uri ? (
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons name="camera-outline" size={32} color={colors.primary} />
          <Text style={styles.text}>Adicionar foto do produto</Text>
          <Text style={styles.hint}>Escolha uma imagem ou use a câmera</Text>
        </View>
      )}
      {enviando ? (
        <View style={styles.overlay}>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={styles.overlayText}>{supabaseConfigurado ? 'Enviando foto...' : 'Salvando foto...'}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 160,
    borderRadius: radius,
    overflow: 'hidden',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    marginBottom: 14,
  },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  text: { color: colors.primaryDark, fontWeight: '600' },
  hint: { color: colors.primaryDark, fontSize: 12, opacity: 0.8 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(51,38,31,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  overlayText: { color: '#fff', fontWeight: '600' },
});
