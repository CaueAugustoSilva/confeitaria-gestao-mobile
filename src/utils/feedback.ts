import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Feedback tátil (expo-haptics). Silencioso na web e se o aparelho não suportar. */
async function executar(acao: () => Promise<void>): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await acao();
  } catch {
    // vibração é só um complemento: nunca deve quebrar o fluxo
  }
}

export const haptico = {
  sucesso: () => executar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  erro: () => executar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  toque: () => executar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
};
