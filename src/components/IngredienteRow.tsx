import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, sombraSuave } from '../constants/theme';
import type { Ingrediente } from '../types';
import { diasDesde, formatBRL } from '../utils/format';
import { labelUnidade } from '../utils/units';

const ROTULO_FONTE = { manual: 'seu preço', referencia: 'preço de referência', api: 'preço da API' } as const;

export function IngredienteRow({ item, onPress }: { item: Ingrediente; onPress: () => void }) {
  const dias = diasDesde(item.atualizadoEm);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.88 }]} accessibilityRole="button">
      <View style={styles.icone}>
        <Ionicons name="nutrition-outline" size={20} color={colors.primary} />
      </View>
      <View style={styles.info}>
        <Text style={styles.nome} numberOfLines={1}>
          {item.nome}
        </Text>
        <Text style={styles.meta}>
          {ROTULO_FONTE[item.fonte]} · {dias <= 0 ? 'hoje' : `há ${dias} dia(s)`}
        </Text>
      </View>
      <View style={styles.preco}>
        <Text style={styles.valor}>{formatBRL(item.preco)}</Text>
        <Text style={styles.meta}>
          por {item.quantidadeCompra} {labelUnidade(item.unidade)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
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
  icone: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  nome: { fontSize: 15, fontWeight: '700', color: colors.choco },
  meta: { color: colors.muted, fontSize: 12, marginTop: 1 },
  preco: { alignItems: 'flex-end' },
  valor: { fontSize: 15, fontWeight: '800', color: colors.text },
});
