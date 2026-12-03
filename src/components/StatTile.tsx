import { StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../constants/theme';

type Props = {
  label: string;
  valor: string;
  cor?: string;
  fundo?: string;
  sinal?: '+' | '-';
};

export function StatTile({ label, valor, cor = colors.text, fundo = colors.card, sinal }: Props) {
  return (
    <View style={[styles.tile, { backgroundColor: fundo }]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.valorLinha}>
        {sinal ? <Text style={[styles.sinal, { color: sinal === '+' ? colors.success : colors.danger }]}>{sinal}</Text> : null}
        <Text style={[styles.valor, { color: cor }]} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 130,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  label: { color: colors.muted, fontSize: 12, marginBottom: 3 },
  valorLinha: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  sinal: { fontSize: 19, fontWeight: '800' },
  valor: { fontSize: 19, fontWeight: '800', flexShrink: 1 },
});
