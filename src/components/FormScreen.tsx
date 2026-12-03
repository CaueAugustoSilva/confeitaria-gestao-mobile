import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../constants/theme';

type Props = {
  children: ReactNode;
  /** Telas sem cabeçalho precisam respeitar também a área segura do topo. */
  semCabecalho?: boolean;
  /** Altura do cabeçalho para o KeyboardAvoidingView no iOS. */
  deslocamentoTeclado?: number;
  /** Largura máxima do formulário (telas estreitas, como login, ficam ainda mais compactas). */
  larguraMaxima?: number;
};

/**
 * Container padrão de formulários: área segura + KeyboardAvoidingView + rolagem,
 * para que o teclado nunca cubra os campos.
 */
export function FormScreen({ children, semCabecalho, deslocamentoTeclado = 0, larguraMaxima }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={semCabecalho ? ['top', 'bottom'] : ['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={deslocamentoTeclado}
      >
        <ScrollView
          contentContainerStyle={[styles.content, larguraMaxima ? { maxWidth: larguraMaxima, width: '100%', alignSelf: 'center' } : null]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 18, paddingBottom: 36, flexGrow: 1 },
});
