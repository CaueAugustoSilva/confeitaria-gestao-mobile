import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/Card';
import { ErrorBanner, LoadingView } from '../../../components/StateViews';
import { StatTile } from '../../../components/StatTile';
import { colors } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { useData } from '../../../contexts/DataContext';
import { calcularCusto, lucroPorUnidade } from '../../../services/costService';
import { diasDesde, formatBRL, hojeISO, mesAno } from '../../../utils/format';

export default function InicioScreen() {
  const { user } = useAuth();
  const { produtos, ingredientes, lancamentos, loading, error, reloadAll } = useData();
  const router = useRouter();

  const [mesSelecionado, setMesSelecionado] = useState(() => hojeISO().slice(0, 7));

  function mudarMes(deslocamento: number) {
    const [ano, mes] = mesSelecionado.split('-').map(Number);
    const data = new Date(ano, mes - 1 + deslocamento, 1);
    setMesSelecionado(`${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`);
  }

  const resumoMes = useMemo(() => {
    const doMes = lancamentos.items.filter((l) => l.data.startsWith(mesSelecionado));
    const entradas = doMes.filter((l) => l.tipo === 'entrada').reduce((s, l) => s + l.valor, 0);
    const saidas = doMes.filter((l) => l.tipo === 'saida').reduce((s, l) => s + l.valor, 0);
    return { entradas, saidas, saldo: entradas - saidas };
  }, [lancamentos.items, mesSelecionado]);

  const ranking = useMemo(() => {
    return produtos.items
      .map((p) => {
        const resumo = calcularCusto(p, ingredientes.items);
        return { produto: p, lucro: lucroPorUnidade(p, resumo) };
      })
      .filter((x): x is { produto: (typeof produtos.items)[number]; lucro: number } => x.lucro !== undefined)
      .sort((a, b) => b.lucro - a.lucro)
      .slice(0, 3);
  }, [produtos.items, ingredientes.items]);

  const desatualizados = ingredientes.items.filter((i) => diasDesde(i.atualizadoEm) > 30);

  if (loading && produtos.items.length === 0 && ingredientes.items.length === 0) return <LoadingView />;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reloadAll} tintColor={colors.primary} />}
    >
      <Text style={styles.ola}>Olá, {user?.nome.split(' ')[0]}!</Text>
      <Text style={styles.negocio}>{user?.negocio}</Text>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Cada receita merece um preço justo.</Text>
        <Text style={styles.heroSubtitle}>Organize ingredientes, calcule o custo e registre suas vendas em poucos toques.</Text>
        <View style={styles.heroActions}>
          <Pressable onPress={() => router.push('/produto/form')} style={styles.heroAction} accessibilityRole="button" accessibilityLabel="Criar nova receita">
            <Text style={styles.heroActionText}>Nova receita</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/lancamento-form')} style={styles.heroActionOutline} accessibilityRole="button" accessibilityLabel="Registrar nova venda">
            <Text style={styles.heroActionOutlineText}>Registrar venda</Text>
          </Pressable>
        </View>
      </View>

      {error ? <ErrorBanner message={error} onRetry={reloadAll} /> : null}

      <View style={styles.resumoHeader}>
        <Text style={styles.secaoResumo}>Resumo financeiro</Text>
        <View style={styles.mesNavegacao}>
          <Pressable style={styles.mesBotao} onPress={() => mudarMes(-1)} accessibilityRole="button" accessibilityLabel="Mês anterior">
            <Ionicons name="chevron-back" color={colors.primaryDark} size={18} />
          </Pressable>
          <Text style={styles.mesTexto}>{mesAno(`${mesSelecionado}-01`)}</Text>
          <Pressable style={styles.mesBotao} onPress={() => mudarMes(1)} accessibilityRole="button" accessibilityLabel="Próximo mês">
            <Ionicons name="chevron-forward" color={colors.primaryDark} size={18} />
          </Pressable>
        </View>
      </View>
      <View style={styles.linhaTiles}>
        <StatTile label="Entradas" valor={formatBRL(Math.abs(resumoMes.entradas))} sinal="+" />
        <StatTile label="Saídas" valor={formatBRL(Math.abs(resumoMes.saidas))} sinal="-" />
      </View>
      <View style={[styles.linhaTiles, { marginTop: 10 }]}>
        <StatTile
          label="Saldo do mês"
          valor={formatBRL(Math.abs(resumoMes.saldo))}
          sinal={resumoMes.saldo < 0 ? '-' : '+'}
        />
        <StatTile label="Bolos no catálogo" valor={String(produtos.items.length)} />
      </View>

      <Text style={styles.secao}>Mais lucrativos (por unidade)</Text>
      {ranking.length === 0 ? (
        <Card>
          <Text style={styles.vazio}>Defina o preço de venda dos seus produtos para ver o lucro de cada um.</Text>
        </Card>
      ) : (
        ranking.map(({ produto, lucro }) => (
          <Card key={produto.id} style={styles.itemRanking}>
            <Text style={styles.rankingNome} onPress={() => router.push(`/produto/${produto.id}`)}>
              {produto.nome}
            </Text>
            <View style={styles.rankingValorLinha}>
              <Text style={[styles.rankingSinal, { color: lucro < 0 ? colors.danger : colors.success }]}>
                {lucro < 0 ? '-' : '+'}
              </Text>
              <Text style={styles.rankingLucro}>{formatBRL(Math.abs(lucro))}</Text>
            </View>
          </Card>
        ))
      )}

      {desatualizados.length > 0 ? (
        <>
          <Text style={styles.secao}>Atenção aos preços</Text>
          <Card style={{ backgroundColor: colors.warningSoft, borderColor: colors.warning }}>
            <Text style={styles.alerta}>
              {desatualizados.length} ingrediente(s) estão com preço de mais de 30 dias. Atualize em
              “Ingredientes” para manter seus custos corretos.
            </Text>
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  ola: { fontSize: 24, fontWeight: '800', color: colors.choco },
  negocio: { color: colors.muted, marginBottom: 12 },
  hero: { backgroundColor: colors.primarySoft, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 5 },
  heroTitle: { color: colors.primaryDark, fontSize: 19, fontWeight: '800', lineHeight: 25 },
  heroSubtitle: { color: colors.choco, fontSize: 13, lineHeight: 19, marginTop: 5 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  heroAction: { backgroundColor: colors.primary, borderRadius: 12, flexDirection: 'row', gap: 6, paddingVertical: 12, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  heroActionText: { color: colors.text, fontWeight: '700', fontSize: 13 },
  heroActionOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, flexDirection: 'row', gap: 6, paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  heroActionOutlineText: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  resumoHeader: { marginTop: 19, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  secaoResumo: { fontSize: 15, fontWeight: '700', color: colors.choco },
  mesNavegacao: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 3 },
  mesBotao: { minHeight: 34, minWidth: 34, alignItems: 'center', justifyContent: 'center' },
  mesTexto: { color: colors.choco, minWidth: 120, textAlign: 'center', textTransform: 'capitalize', fontSize: 12, fontWeight: '700' },
  secao: { fontSize: 15, fontWeight: '700', color: colors.choco, marginTop: 18, marginBottom: 8 },
  linhaTiles: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  vazio: { color: colors.muted },
  itemRanking: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  rankingNome: { flex: 1, fontWeight: '700', color: colors.text },
  rankingValorLinha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rankingSinal: { fontWeight: '800' },
  rankingLucro: { fontWeight: '800', color: colors.text },
  alerta: { color: colors.warning, fontWeight: '600' },
});
