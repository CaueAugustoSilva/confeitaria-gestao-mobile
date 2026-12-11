import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/theme';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
};

/**
 * Opções compactas e responsivas: o contêiner não cresce verticalmente
 * quando a tela é exibida no navegador ou em tablets.
 */
export function OptionChips<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.row}>
      {options.map((o) => {
        const ativo = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: ativo }}
            style={({ pressed }) => [styles.chip, ativo && styles.chipAtivo, pressed && styles.pressed]}
          >
            <Text style={[styles.text, ativo && styles.textAtivo]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    alignContent: 'flex-start',
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    alignSelf: 'flex-start',
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  chipAtivo: { backgroundColor: colors.primarySoft, borderColor: colors.primaryDark },
  pressed: { opacity: 0.75 },
  text: { color: colors.choco, fontWeight: '600', fontSize: 13 },
  textAtivo: { color: colors.primaryDark, fontWeight: '700' },
});
