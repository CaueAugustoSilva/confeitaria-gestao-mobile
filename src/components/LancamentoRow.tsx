import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, sombraSuave } from '../constants/theme';
import type { Lancamento } from '../types';
import { formatBRL, isoParaBR } from '../utils/format';

export function LancamentoRow({ item, onPress }: { item: Lancamento; onPress: () => void }) {
  const entrada = item.tipo === 'entrada';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      <View style={[styles.icone, { backgroundColor: colors.primarySoft }]}>
        <Ionicons
          name={entrada ? 'arrow-down' : 'arrow-up'}
          size={18}
          color={colors.primaryDark}
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.descricao} numberOfLines={1}>
          {item.descricao}
        </Text>
        <Text style={styles.meta}>
          {item.categoria} · {isoParaBR(item.data)}
        </Text>
      </View>
      <View style={styles.valorLinha}>
        <Text style={[styles.sinal, { color: entrada ? colors.success : colors.danger }]}>
          {entrada ? '+' : '-'}
        </Text>
        <Text style={styles.valor}>{formatBRL(Math.abs(item.valor))}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    ...sombraSuave,
  },
  icone: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  descricao: { fontWeight: '700', color: colors.text },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sinal: { fontWeight: '800' },
  valor: { fontWeight: '800', color: colors.text },
});
