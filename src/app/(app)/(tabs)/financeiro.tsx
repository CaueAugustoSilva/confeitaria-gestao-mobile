import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';

import { Fab } from '../../../components/Fab';
import { LancamentoRow } from '../../../components/LancamentoRow';
import { OptionChips } from '../../../components/OptionChips';
import { EmptyState, ErrorBanner, LoadingView } from '../../../components/StateViews';
import { StatTile } from '../../../components/StatTile';
import { colors } from '../../../constants/theme';
import { useData } from '../../../contexts/DataContext';
import { calcularCusto } from '../../../services/costService';
import type { Lancamento } from '../../../types';
import { capitalizar, formatBRL, mesAno } from '../../../utils/format';

type Filtro = 'todos' | 'entrada' | 'saida';

export default function FinanceiroScreen() {
  const router = useRouter();
  const { lancamentos, produtos, ingredientes } = useData();
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const { secoes, entradas, saidas, lucroEstimado } = useMemo(() => {
    const filtrados = lancamentos.items
      .filter((l) => filtro === 'todos' || l.tipo === filtro)
      .sort((a, b) => b.data.localeCompare(a.data));

    const porMes = new Map<string, Lancamento[]>();
    for (const l of filtrados) {
      const chave = l.data.slice(0, 7);
      porMes.set(chave, [...(porMes.get(chave) ?? []), l]);
    }
    const secoes = [...porMes.entries()].map(([chave, data]) => ({ title: capitalizar(mesAno(`${chave}-01`)), data }));

    const todos = lancamentos.items;
    const entradas = todos.filter((l) => l.tipo === 'entrada').reduce((s, l) => s + l.valor, 0);
    const saidas = todos.filter((l) => l.tipo === 'saida').reduce((s, l) => s + l.valor, 0);

    // lucro estimado das vendas ligadas a um produto: receita - (custo unitário x quantidade)
    let lucroEstimado = 0;
    for (const l of todos) {
      if (l.tipo !== 'entrada' || !l.produtoId || !l.quantidade) continue;
      const p = produtos.items.find((x) => x.id === l.produtoId);
      if (!p) continue;
      lucroEstimado += l.valor - calcularCusto(p, ingredientes.items).custoPorUnidade * l.quantidade;
    }
    return { secoes, entradas, saidas, lucroEstimado };
  }, [lancamentos.items, produtos.items, ingredientes.items, filtro]);

  if (lancamentos.loading && lancamentos.items.length === 0) return <LoadingView />;

  return (
    <View style={styles.container}>
      <SectionList
        sections={secoes}
        keyExtractor={(l) => l.id}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl refreshing={lancamentos.loading} onRefresh={lancamentos.reload} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: 8 }}>
            {lancamentos.error ? <ErrorBanner message={lancamentos.error} onRetry={lancamentos.reload} /> : null}
            <Text style={styles.geral}>Acumulado de todos os lançamentos</Text>
            <View style={styles.tiles}>
              <StatTile label="Entradas" valor={formatBRL(Math.abs(entradas))} sinal="+" />
              <StatTile label="Saídas" valor={formatBRL(Math.abs(saidas))} sinal="-" />
            </View>
            <View style={[styles.tiles, { marginTop: 10 }]}>
              <StatTile label="Saldo" valor={formatBRL(Math.abs(entradas - saidas))} sinal={entradas - saidas < 0 ? '-' : '+'} />
              <StatTile label="Lucro estimado das vendas" valor={formatBRL(Math.abs(lucroEstimado))} sinal={lucroEstimado < 0 ? '-' : '+'} />
            </View>
            <View style={{ marginTop: 14 }}>
              <OptionChips<Filtro>
                options={[
                  { value: 'todos', label: 'Todos' },
                  { value: 'entrada', label: 'Entradas' },
                  { value: 'saida', label: 'Saídas' },
                ]}
                value={filtro}
                onChange={setFiltro}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="cash-outline"
            title="Nenhum lançamento"
            message="Registre suas vendas e gastos para acompanhar o que entra e sai."
            actionLabel="Novo lançamento"
            onAction={() => router.push('/lancamento-form')}
          />
        }
        renderSectionHeader={({ section }) => <Text style={styles.mes}>{section.title}</Text>}
        renderItem={({ item }) => (
          <LancamentoRow item={item} onPress={() => router.push({ pathname: '/lancamento-form', params: { id: item.id } })} />
        )}
      />
      <Fab label="Novo lançamento" onPress={() => router.push('/lancamento-form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lista: { padding: 14, paddingBottom: 90, flexGrow: 1 },
  tiles: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  geral: { fontSize: 13, color: colors.muted, marginBottom: 9 },
  mes: { fontSize: 14, fontWeight: '700', color: colors.muted, marginTop: 14, marginBottom: 8 },
});
