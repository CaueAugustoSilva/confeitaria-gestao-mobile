import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/StateViews';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../constants/theme';
import { useData } from '../../../contexts/DataContext';
import { calcularCusto, lucroPorUnidade, margemReal } from '../../../services/costService';
import { avisar, confirmar } from '../../../utils/dialogs';
import { voltar } from '../../../utils/navigation';
import { haptico } from '../../../utils/feedback';
import { formatBRL, numeroParaTexto, parseDecimal } from '../../../utils/format';
import { labelUnidade } from '../../../utils/units';

export default function ProdutoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { produtos, ingredientes } = useData();
  const produto = produtos.items.find((p) => p.id === id);

  const [margemTxt, setMargemTxt] = useState(numeroParaTexto(produto?.margem));
  const [salvando, setSalvando] = useState(false);

  const resumo = useMemo(
    () => (produto ? calcularCusto(produto, ingredientes.items) : undefined),
    [produto, ingredientes.items],
  );

  // Simulação: preço sugerido para a margem digitada, sem salvar ainda
  const simulado = useMemo(() => {
    if (!produto) return undefined;
    const m = parseDecimal(margemTxt);
    if (Number.isNaN(m) || m < 0 || m > 90) return undefined;
    return calcularCusto({ ...produto, margem: m }, ingredientes.items);
  }, [produto, margemTxt, ingredientes.items]);

  if (!produto || !resumo) {
    return <EmptyState icon="search-outline" title="Produto não encontrado" message="Ele pode ter sido excluído." actionLabel="Voltar" onAction={() => voltar(router, '/produtos')} />;
  }

  const lucro = lucroPorUnidade(produto, resumo);
  const real = margemReal(produto, resumo);

  async function aplicarPrecoSugerido() {
    if (!produto || !simulado) {
      haptico.erro();
      avisar('Margem inválida', 'Informe uma margem entre 0 e 90%.')
      return;
    }
    setSalvando(true);
    try {
      await produtos.update(produto.id, {
        margem: parseDecimal(margemTxt),
        precoVenda: simulado.precoSugerido,
      });
      haptico.sucesso();
    } catch {
      haptico.erro();
      avisar('Erro', 'Não foi possível salvar o preço.')
    } finally {
      setSalvando(false);
    }
  }

  function excluir() {
    if (!produto) return;
    confirmar('Excluir produto', `Excluir "${produto.nome}" do catálogo?`, 'Excluir', async () => {
      try {
        await produtos.remove(produto.id);
        haptico.sucesso();
        voltar(router, '/produtos');
      } catch {
        haptico.erro();
        avisar('Erro', 'Não foi possível excluir.')
      }
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: produto.nome }} />

      {produto.fotoUri ? <Image source={{ uri: produto.fotoUri }} style={styles.foto} resizeMode="cover" /> : null}
      <Text style={styles.nome}>{produto.nome}</Text>
      {produto.descricao ? <Text style={styles.descricao}>{produto.descricao}</Text> : null}
      <Text style={styles.rendimento}>Rendimento: {numeroParaTexto(produto.rendimento)} unidade(s) por receita</Text>

      <Text style={styles.secao}>Custo dos ingredientes</Text>
      <Card>
        {resumo.linhas.map((l, idx) => (
          <View key={`${l.item.ingredienteId}-${idx}`} style={styles.linhaCusto}>
            <View style={{ flex: 1 }}>
              <Text style={styles.ingNome}>{l.ingrediente?.nome ?? 'Ingrediente removido'}</Text>
              <Text style={styles.ingMeta}>
                {numeroParaTexto(l.item.quantidade)} {labelUnidade(l.item.unidade)}
                {l.problema ? ` · ${l.problema}` : ''}
              </Text>
            </View>
            <Text style={styles.ingValor}>{formatBRL(l.custo)}</Text>
          </View>
        ))}
        <View style={styles.divisor} />
        <Linha rotulo="Ingredientes" valor={formatBRL(resumo.custoIngredientes)} />
        <Linha rotulo="Outros custos" valor={formatBRL(resumo.outrosCustos)} />
        <Linha rotulo="Custo total da receita" valor={formatBRL(resumo.custoTotal)} forte />
        <Linha rotulo="Custo por unidade" valor={formatBRL(resumo.custoPorUnidade)} forte />
      </Card>

      <Text style={styles.secao}>Preço e lucro</Text>
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primary }}>
        <TextField
          label="Margem de lucro desejada (%)"
          keyboardType="decimal-pad"
          value={margemTxt}
          onChangeText={setMargemTxt}
          error={simulado ? undefined : 'Use um valor entre 0 e 90.'}
        />
        <Linha rotulo="Preço sugerido por unidade" valor={simulado ? formatBRL(simulado.precoSugerido) : '—'} destaque />
        <Button
          title="Usar preço sugerido"
          onPress={aplicarPrecoSugerido}
          loading={salvando}
          disabled={!simulado}
          style={{ marginTop: 10 }}
        />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Linha rotulo="Seu preço de venda" valor={produto.precoVenda !== undefined ? formatBRL(produto.precoVenda) : 'não definido'} forte />
        {lucro !== undefined && real !== undefined ? (
          <>
            <Linha
              rotulo="Lucro por unidade"
              valor={formatBRL(lucro)}
              cor={lucro >= 0 ? colors.success : colors.danger}
              forte
            />
            <Linha rotulo="Margem real" valor={`${real.toFixed(1).replace('.', ',')}%`} cor={real >= 0 ? colors.success : colors.danger} />
            <Linha rotulo="Lucro por receita completa" valor={formatBRL(lucro * produto.rendimento)} />
          </>
        ) : (
          <Text style={styles.dica}>Defina um preço de venda para ver o lucro.</Text>
        )}
      </Card>

      <View style={styles.acoes}>
        <Button
          title="Registrar venda"
          onPress={() => router.push({ pathname: '/lancamento-form', params: { produtoId: produto.id } })}
        />
        <Button title="Editar produto" variant="secondary" onPress={() => router.push({ pathname: '/produto/form', params: { id: produto.id } })} />
        <Button title="Excluir produto" variant="ghost" onPress={excluir} />
      </View>
    </ScrollView>
  );
}

function Linha({
  rotulo,
  valor,
  forte,
  destaque,
  cor,
}: {
  rotulo: string;
  valor: string;
  forte?: boolean;
  destaque?: boolean;
  cor?: string;
}) {
  return (
    <View style={styles.linha}>
      <Text style={[styles.linhaRotulo, forte && { fontWeight: '700', color: colors.text }]}>{rotulo}</Text>
      <Text style={[styles.linhaValor, destaque && { color: colors.primary, fontSize: 20 }, cor ? { color: cor } : null]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  foto: { width: '100%', height: 200, borderRadius: 14, marginBottom: 14 },
  nome: { fontSize: 24, fontWeight: '800', color: colors.choco },
  descricao: { color: colors.muted, marginTop: 4 },
  rendimento: { color: colors.muted, marginTop: 6 },
  secao: { fontSize: 16, fontWeight: '800', color: colors.choco, marginTop: 18, marginBottom: 8 },
  linhaCusto: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  ingNome: { fontWeight: '600', color: colors.text },
  ingMeta: { color: colors.muted, fontSize: 12 },
  ingValor: { fontWeight: '700', color: colors.text },
  divisor: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 8 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  linhaRotulo: { color: colors.muted },
  linhaValor: { fontWeight: '800', color: colors.text },
  dica: { color: colors.muted },
  acoes: { gap: 10, marginTop: 24 },
});
