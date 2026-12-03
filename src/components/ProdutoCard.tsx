import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, sombraSuave } from '../constants/theme';
import { lucroPorUnidade, type ResumoCusto } from '../services/costService';
import type { Produto } from '../types';
import { formatBRL } from '../utils/format';

type Props = {
  produto: Produto;
  resumo: ResumoCusto;
  onPress: () => void;
};

export function ProdutoCard({ produto, resumo, onPress }: Props) {
  const lucro = lucroPorUnidade(produto, resumo);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      {produto.fotoUri ? (
        <Image source={{ uri: produto.fotoUri }} style={styles.foto} />
      ) : (
        <View style={[styles.foto, styles.semFoto]}>
          <Ionicons name="cafe" size={28} color={colors.primary} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.nome} numberOfLines={1}>
          {produto.nome}
        </Text>
        <Text style={styles.linha}>
          Custo por unidade: <Text style={styles.forte}>{formatBRL(resumo.custoPorUnidade)}</Text>
        </Text>
        <Text style={styles.linha}>
          Preço de venda:{' '}
          <Text style={styles.forte}>
            {produto.precoVenda !== undefined ? formatBRL(produto.precoVenda) : `sugerido ${formatBRL(resumo.precoSugerido)}`}
          </Text>
        </Text>
        {lucro !== undefined ? (
          <Text style={[styles.lucro, { color: lucro >= 0 ? colors.success : colors.danger }]}>
            Lucro: {formatBRL(lucro)} por unidade
          </Text>
        ) : null}
        {resumo.temProblemas ? <Text style={styles.alerta}>Revise os ingredientes desta receita</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
    ...sombraSuave,
  },
  foto: { width: 64, height: 64, borderRadius: 12 },
  semFoto: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  nome: { fontSize: 16, fontWeight: '700', color: colors.choco },
  linha: { color: colors.muted, fontSize: 13 },
  forte: { color: colors.text, fontWeight: '700' },
  lucro: { fontSize: 13, fontWeight: '700' },
  alerta: { color: colors.warning, fontSize: 12, fontWeight: '600' },
});
