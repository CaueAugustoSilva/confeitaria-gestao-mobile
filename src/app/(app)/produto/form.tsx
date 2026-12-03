import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { FormScreen } from '../../../components/FormScreen';
import { ItemReceitaModal } from '../../../components/ItemReceitaModal';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../constants/theme';
import { useData } from '../../../contexts/DataContext';
import { calcularCusto } from '../../../services/costService';
import type { ItemReceita } from '../../../types';
import { avisar } from '../../../utils/dialogs';
import { voltar } from '../../../utils/navigation';
import { haptico } from '../../../utils/feedback';
import { formatBRL, numeroParaTexto, parseDecimal } from '../../../utils/format';
import { labelUnidade } from '../../../utils/units';
import type { ErrosCampos } from '../../../utils/validation';

export default function ProdutoFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { produtos, ingredientes } = useData();
  const existente = id ? produtos.items.find((p) => p.id === id) : undefined;

  const [fotoUri, setFotoUri] = useState<string | undefined>(existente?.fotoUri);
  const [nome, setNome] = useState(existente?.nome ?? '');
  const [descricao, setDescricao] = useState(existente?.descricao ?? '');
  const [rendimento, setRendimento] = useState(numeroParaTexto(existente?.rendimento) || '1');
  const [outrosCustos, setOutrosCustos] = useState(numeroParaTexto(existente?.outrosCustos) || '0');
  const [margem, setMargem] = useState(numeroParaTexto(existente?.margem) || '40');
  const [precoVenda, setPrecoVenda] = useState(numeroParaTexto(existente?.precoVenda));
  const [itens, setItens] = useState<ItemReceita[]>(existente?.itens ?? []);
  const [modalAberto, setModalAberto] = useState(false);
  const [erros, setErros] = useState<ErrosCampos>({});
  const [salvando, setSalvando] = useState(false);

  // Custo calculado em tempo real enquanto o vendedor monta a receita
  const resumo = useMemo(() => {
    const rend = parseDecimal(rendimento);
    const outros = parseDecimal(outrosCustos);
    const marg = parseDecimal(margem);
    return calcularCusto(
      {
        itens,
        rendimento: Number.isNaN(rend) || rend <= 0 ? 1 : rend,
        outrosCustos: Number.isNaN(outros) || outros < 0 ? 0 : outros,
        margem: Number.isNaN(marg) ? 0 : marg,
      },
      ingredientes.items,
    );
  }, [itens, rendimento, outrosCustos, margem, ingredientes.items]);

  async function salvar() {
    const novosErros: ErrosCampos = {};
    const rend = parseDecimal(rendimento);
    const outros = parseDecimal(outrosCustos);
    const marg = parseDecimal(margem);
    const preco = precoVenda.trim() ? parseDecimal(precoVenda) : undefined;
    if (nome.trim().length < 2) novosErros.nome = 'Informe o nome do produto.';
    if (Number.isNaN(rend) || rend <= 0) novosErros.rendimento = 'Informe quantas unidades a receita rende.';
    if (Number.isNaN(outros) || outros < 0) novosErros.outrosCustos = 'Valor inválido.';
    if (Number.isNaN(marg) || marg < 0 || marg > 90) novosErros.margem = 'Use um valor entre 0 e 90.';
    if (preco !== undefined && (Number.isNaN(preco) || preco <= 0)) novosErros.precoVenda = 'Preço inválido.';
    if (itens.length === 0) novosErros.itens = 'Adicione ao menos um ingrediente.';
    if (itens.length > 0 && resumo.temProblemas) novosErros.itens = 'Corrija as unidades incompatíveis da receita antes de salvar.';
    if (produtos.items.some((p) => p.id !== existente?.id && p.nome.trim().toLowerCase() === nome.trim().toLowerCase())) novosErros.nome = 'Já existe um produto com esse nome.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      haptico.erro();
      return;
    }

    setSalvando(true);
    try {
      const dados = {
        nome: nome.trim(),
        descricao: descricao.trim(),
        fotoUri,
        rendimento: rend,
        itens,
        outrosCustos: outros,
        margem: marg,
        precoVenda: preco,
        criadoEm: existente?.criadoEm ?? new Date().toISOString(),
      };
      if (existente) {
        await produtos.update(existente.id, dados);
        haptico.sucesso();
        voltar(router, '/produtos');
      } else {
        const novo = await produtos.add(dados);
        haptico.sucesso();
        router.replace(`/produto/${novo.id}`);
      }
    } catch {
      haptico.erro();
      avisar('Erro', 'Não foi possível salvar o produto. Tente novamente.')
      setSalvando(false);
    }
  }

  return (
    <FormScreen deslocamentoTeclado={90}>
      <Stack.Screen options={{ title: existente ? 'Editar produto' : 'Novo produto' }} />

      <PhotoPicker uri={fotoUri} onChange={setFotoUri} />

      <TextField label="Nome do bolo / produto" placeholder="Ex.: Bolo de chocolate" value={nome} onChangeText={setNome} error={erros.nome} />
      <TextField label="Descrição (opcional)" value={descricao} onChangeText={setDescricao} multiline style={{ minHeight: 70, paddingTop: 12 }} />

      <Text style={styles.secao}>Receita</Text>
      {erros.itens || itens.length === 0 ? (
        <Text style={erros.itens ? styles.erro : styles.dica}>
          {erros.itens ?? 'Adicione os ingredientes, a quantidade e a medida usada. O app calcula o custo.'}
        </Text>
      ) : null}

      {resumo.linhas.map((l, idx) => (
        <Card key={`${l.item.ingredienteId}-${idx}`} style={styles.item}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemNome}>{l.ingrediente?.nome ?? 'Ingrediente removido'}</Text>
            <Text style={styles.itemMeta}>
              {numeroParaTexto(l.item.quantidade)} {labelUnidade(l.item.unidade)}
            </Text>
            {l.problema ? <Text style={styles.problema}>{l.problema}</Text> : null}
          </View>
          <Text style={styles.itemCusto}>{formatBRL(l.custo)}</Text>
          <Pressable
            onPress={() => setItens((atual) => atual.filter((_, i) => i !== idx))}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Remover ingrediente"
          >
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </Pressable>
        </Card>
      ))}
      <Button title="+ Adicionar ingrediente" variant="secondary" onPress={() => setModalAberto(true)} style={{ marginBottom: 18 }} />

      <TextField
        label="Rendimento (unidades ou fatias por receita)"
        keyboardType="decimal-pad"
        value={rendimento}
        onChangeText={setRendimento}
        error={erros.rendimento}
      />
      <TextField
        label="Outros custos da receita (R$)"
        hint="Embalagem, gás, energia, mão de obra..."
        keyboardType="decimal-pad"
        value={outrosCustos}
        onChangeText={setOutrosCustos}
        error={erros.outrosCustos}
      />
      <TextField
        label="Margem de lucro desejada (%)"
        keyboardType="decimal-pad"
        value={margem}
        onChangeText={setMargem}
        error={erros.margem}
      />

      <Card style={styles.previa}>
        <Text style={styles.previaTitulo}>Prévia de custos</Text>
        <Linha rotulo="Ingredientes" valor={formatBRL(resumo.custoIngredientes)} />
        <Linha rotulo="Outros custos" valor={formatBRL(resumo.outrosCustos)} />
        <Linha rotulo="Custo total da receita" valor={formatBRL(resumo.custoTotal)} forte />
        <Linha rotulo="Custo por unidade" valor={formatBRL(resumo.custoPorUnidade)} forte />
        <Linha rotulo="Preço sugerido por unidade" valor={formatBRL(resumo.precoSugerido)} destaque />
      </Card>

      <TextField
        label="Preço de venda por unidade (R$)"
        hint="Deixe em branco para decidir depois. Toque em “Usar sugerido” para aplicar o preço calculado."
        keyboardType="decimal-pad"
        value={precoVenda}
        onChangeText={setPrecoVenda}
        error={erros.precoVenda}
      />
      <Button
        title="Usar preço sugerido"
        variant="ghost"
        onPress={() => setPrecoVenda(numeroParaTexto(resumo.precoSugerido))}
        style={{ marginBottom: 8 }}
      />

      <Button title={existente ? 'Salvar alterações' : 'Salvar produto'} onPress={salvar} loading={salvando} />

      <ItemReceitaModal
        visible={modalAberto}
        ingredientes={ingredientes.items}
        criarIngrediente={ingredientes.add}
        onClose={() => setModalAberto(false)}
        onConfirm={(item) => {
          setItens((atual) => [...atual, item]);
          setModalAberto(false);
        }}
      />
    </FormScreen>
  );
}

function Linha({ rotulo, valor, forte, destaque }: { rotulo: string; valor: string; forte?: boolean; destaque?: boolean }) {
  return (
    <View style={styles.linha}>
      <Text style={[styles.linhaRotulo, forte && { fontWeight: '700', color: colors.text }]}>{rotulo}</Text>
      <Text style={[styles.linhaValor, destaque && { color: colors.primary, fontSize: 18 }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { fontSize: 18, fontWeight: '800', color: colors.choco, marginTop: 6, marginBottom: 8 },
  dica: { color: colors.muted, marginBottom: 12 },
  erro: { color: colors.danger, marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8, padding: 12 },
  itemNome: { fontWeight: '700', color: colors.text },
  itemMeta: { color: colors.muted, fontSize: 13 },
  itemCusto: { fontWeight: '800', color: colors.text },
  problema: { color: colors.warning, fontSize: 12, fontWeight: '600' },
  previa: { backgroundColor: colors.primarySoft, borderColor: colors.primary, marginBottom: 16 },
  previaTitulo: { fontWeight: '800', color: colors.primaryDark, marginBottom: 8 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  linhaRotulo: { color: colors.muted },
  linhaValor: { fontWeight: '800', color: colors.text },
});
