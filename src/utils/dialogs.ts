import { Alert, Platform } from 'react-native';

/**
 * Alertas e confirmações que funcionam no celular (Alert nativo) e na web.
 * Na web o Alert do React Native não faz nada, então usamos window.alert/confirm.
 */
export function avisar(titulo: string, mensagem?: string): void {
  if (Platform.OS === 'web') {
    window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
    return;
  }
  Alert.alert(titulo, mensagem);
}

export function confirmar(
  titulo: string,
  mensagem: string,
  textoConfirmar: string,
  aoConfirmar: () => void | Promise<void>,
): void {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensagem}`)) void aoConfirmar();
    return;
  }
  Alert.alert(titulo, mensagem, [
    { text: 'Cancelar', style: 'cancel' },
    { text: textoConfirmar, style: 'destructive', onPress: () => void aoConfirmar() },
  ]);
}
