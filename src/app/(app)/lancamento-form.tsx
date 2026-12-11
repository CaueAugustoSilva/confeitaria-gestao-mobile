import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { FormScreen } from '../../components/FormScreen';
import { OptionChips } from '../../components/OptionChips';
import { TextField } from '../../components/TextField';
import { colors, radius, radiusSm, LARGURA_MAXIMA } from '../../constants/theme';
import { useData } from '../../contexts/DataContext';
import type { TipoLancamento } from '../../types';
import { avisar, confirmar } from '../../utils/dialogs';
import { haptico } from '../../utils/feedback';
import { brParaISO, formatBRL, hojeISO, isoParaBR, numeroParaTexto, parseDecimal } from '../../utils/format';
import type { ErrosCampos } from '../../utils/validation';

const CATEGORIAS: Record<TipoLancamento, string[]> = {
  entrada: ['Vendas', 'Encomendas', 'Outros'],
  saida: ['Ingredientes', 'Embalagens', 'Contas', 'Equipamentos', 'Outros'],
};

export default function LancamentoFormScreen() {
  const { id, produtoId } = useLocalSearchParams<{ id?: string; produtoId?: string }>();
  const router = useRouter();
  const { lancamentos, produtos } = useData();
  const existente = id ? lancamentos.items.find((l) => l.id === id) : undefined;
  const produtoInicial = existente?.produtoId ?? produtoId;
  const prodInicial = produtos.items.find((p) => p.id === produtoInicial);

  const [tipo, setTipo] = useState<TipoLancamento>(existente?.tipo ?? 'entrada');
  const [descricao, setDescricao] = useState(existente?.descricao ?? (prodInicial ? `Venda: ${prodInicial.nome}` : ''));
  const [categoria, setCategoria] = useState(existente?.categoria ?? 'Vendas');
  const [produtoSel, setProdutoSel] = useState<string>(produtoInicial ?? 'nenhum');
  const [quantidade, setQuantidade] = useState(numeroParaTexto(existente?.quantidade) || (prodInicial ? '1' : ''));
  const [valor, setValor] = useState(
    existente ? numeroParaTexto(existente.valor) : prodInicial?.precoVenda !== undefined ? numeroParaTexto(prodInicial.precoVenda) : '',
  );
  const [data, setData] = useState(isoParaBR(existente?.data ?? hojeISO()));
  const [erros, setErros] = useState<ErrosCampos>({});
  const [salvando, setSalvando] = useState(false);

  function recalcularValor(produto: string, qtdTexto: string) {
    const p = produtos.items.find((x) => x.id === produto);
    const qtd = parseDecimal(qtdTexto);
    if (p?.precoVenda !== undefined && !Number.isNaN(qtd) && qtd > 0) {
      setValor(numeroParaTexto(Math.round(p.precoVenda * qtd * 100) / 100));
    }
  }

  function mudarTipo(novo: TipoLancamento) {
    if (novo === tipo) return;
    setTipo(novo);
    setCategoria(CATEGORIAS[novo][0]);
    setErros({});
    if (novo === 'saida') {
      setProdutoSel('nenhum');
      if (descricao.startsWith('Venda: ')) setDescricao('');
    }
  }

  function mudarProduto(novo: string) {
    setProdutoSel(novo);
    if (novo === 'nenhum') return;
    const p = produtos.items.find((x) => x.id === novo);
    if (p && (!descricao.trim() || descricao.startsWith('Venda: '))) setDescricao(`Venda: ${p.nome}`);
    const qtd = quantidade || '1';
    setQuantidade(qtd);
    recalcularValor(novo, qtd);
  }

  async function salvar() {
    if (salvando) return;
    const novosErros: ErrosCampos = {};
    const valorNum = parseDecimal(valor);
    const dataISO = brParaISO(data);
    const comProduto = tipo === 'entrada' && produtoSel !== 'nenhum';
    const qtdNum = parseDecimal(quantidade);
    if (descricao.trim().length < 2) novosErros.descricao = 'Informe o que foi vendido ou comprado.';
    if (!categoria) novosErros.categoria = 'Selecione uma categoria.';
    if (Number.isNaN(valorNum) || valorNum <= 0) novosErros.valor = 'Informe um valor maior que zero.';
    if (!dataISO) novosErros.data = 'Informe uma data válida no formato DD/MM/AAAA.';
    if (comProduto && (Number.isNaN(qtdNum) || qtdNum <= 0)) novosErros.quantidade = 'Informe a quantidade vendida.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !dataISO) {
      haptico.erro();
      return;
    }

    setSalvando(true);
    try {
      const dados = {
        tipo,
        descricao: descricao.trim(),
        valor: valorNum,
        categoria,
        data: dataISO,
        produtoId: comProduto ? produtoSel : undefined,
        quantidade: comProduto ? qtdNum : undefined,
      };
      if (existente) await lancamentos.update(existente.id, dados);
      else await lancamentos.add(dados);
      haptico.sucesso();
      // O lançamento foi persistido: a tela inicial mostra o resumo financeiro atualizado.
      router.replace('/');
    } catch (erro) {
      haptico.erro();
      avisar('Não foi possível salvar', 'Confira sua conexão ou os dados informados e tente novamente.');
      setSalvando(false);
    }
  }

  function excluir() {
    if (!existente || salvando) return;
    confirmar('Excluir lançamento', `Excluir "${existente.descricao}"?`, 'Excluir', async () => {
      try {
        await lancamentos.remove(existente.id);
        haptico.sucesso();
        router.replace('/');
      } catch {
        avisar('Erro', 'Não foi possível excluir o lançamento.');
      }
    });
  }

  const valorNumerico = parseDecimal(valor);
  const valorValido = Number.isFinite(valorNumerico) && valorNumerico > 0;
  const produtoEscolhido = produtos.items.find((p) => p.id === produtoSel);

  return (
    <FormScreen deslocamentoTeclado={90} larguraMaxima={LARGURA_MAXIMA}>
      <Stack.Screen options={{ title: existente ? 'Editar lançamento' : 'Novo lançamento' }} />
      <View style={styles.apresentacao}>
        <Text style={styles.titulo}>{existente ? 'Editar movimentação' : 'Registrar movimentação'}</Text>
        <Text style={styles.subtitulo}>
          Registre o dinheiro que entrou com as vendas ou o que saiu com as despesas da confeitaria.
        </Text>
      </View>

      <View style={styles.bloco}>
        <Text style={styles.tituloBloco}>1. O que aconteceu?</Text>
        <Text style={styles.ajuda}>Escolha se recebeu dinheiro ou se teve uma despesa.</Text>
        <View style={styles.tipos}>
          <Pressable
            onPress={() => mudarTipo('entrada')}
            accessibilityRole="radio"
            accessibilityState={{ checked: tipo === 'entrada' }}
            style={[styles.tipoOpcao, tipo === 'entrada' && styles.tipoAtivo]}
          >
            <Ionicons name="arrow-down-circle-outline" size={23} color={colors.primaryDark} />
            <Text style={styles.tipoTitulo}>Recebi dinheiro</Text>
            <Text style={styles.tipoAjuda}>Venda ou encomenda</Text>
            {tipo === 'entrada' ? <Ionicons name="checkmark-circle" size={18} color={colors.primaryDark} style={styles.check} /> : null}
          </Pressable>
          <Pressable
            onPress={() => mudarTipo('saida')}
            accessibilityRole="radio"
            accessibilityState={{ checked: tipo === 'saida' }}
            style={[styles.tipoOpcao, tipo === 'saida' && styles.tipoAtivo]}
          >
            <Ionicons name="arrow-up-circle-outline" size={23} color={colors.primaryDark} />
            <Text style={styles.tipoTitulo}>Paguei uma despesa</Text>
            <Text style={styles.tipoAjuda}>Compra ou outro gasto</Text>
            {tipo === 'saida' ? <Ionicons name="checkmark-circle" size={18} color={colors.primaryDark} style={styles.check} /> : null}
          </Pressable>
        </View>
      </View>

      <View style={styles.bloco}>
        <Text style={styles.tituloBloco}>2. Descreva a movimentação</Text>
        <Text style={styles.ajuda}>Escreva uma descrição que ajude você a identificar esse registro depois.</Text>
        <TextField
          label={tipo === 'entrada' ? 'O que você vendeu?' : 'O que você pagou?'}
          placeholder={tipo === 'entrada' ? 'Ex.: Venda de bolo de chocolate' : 'Ex.: Compra de farinha e açúcar'}
          value={descricao}
          onChangeText={setDescricao}
          error={erros.descricao}
        />
        <Text style={styles.label}>Categoria</Text>
        <OptionChips options={CATEGORIAS[tipo].map((c) => ({ value: c, label: c }))} value={categoria} onChange={setCategoria} />
        <Text style={styles.legenda}>A categoria organiza os registros no seu controle financeiro.</Text>
      </View>

      {tipo === 'entrada' ? (
        <View style={styles.bloco}>
          <Text style={styles.tituloBloco}>3. Relacionar a um produto</Text>
          <Text style={styles.ajuda}>
            Se a venda for de uma receita cadastrada, selecione o produto. Se não for, escolha "Venda avulsa".
          </Text>
          <OptionChips
            options={[{ value: 'nenhum', label: 'Venda avulsa' }, ...produtos.items.map((p) => ({ value: p.id, label: p.nome }))]}
            value={produtoSel}
            onChange={mudarProduto}
          />
          {produtoEscolhido ? (
            <View style={styles.infoProduto}>
              <Text style={styles.infoProdutoTexto}>
                {produtoEscolhido.precoVenda !== undefined
                  ? `Preço cadastrado: ${formatBRL(produtoEscolhido.precoVenda)} por unidade.`
                  : 'Este produto ainda não tem preço de venda cadastrado.'}
              </Text>
              <TextField
                label="Quantidade vendida"
                placeholder="Ex.: 2"
                keyboardType="decimal-pad"
                value={quantidade}
                onChangeText={(texto) => {
                  setQuantidade(texto);
                  recalcularValor(produtoSel, texto);
                }}
                error={erros.quantidade}
                hint="O valor total pode ser preenchido automaticamente, mas você pode alterá-lo."
              />
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.bloco}>
        <Text style={styles.tituloBloco}>{tipo === 'entrada' ? '4. Quanto você recebeu?' : '3. Quanto você gastou?'}</Text>
        <Text style={styles.ajuda}>Informe o valor total da movimentação, em reais.</Text>
        <TextField
          label={tipo === 'entrada' ? 'Valor total recebido (R$)' : 'Valor total pago (R$)'}
          placeholder="Ex.: 45,90"
          keyboardType="decimal-pad"
          value={valor}
          onChangeText={setValor}
          error={erros.valor}
        />
        <TextField
          label="Data da movimentação"
          placeholder="DD/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          value={data}
          onChangeText={setData}
          error={erros.data}
          hint="Informe o dia em que recebeu ou pagou esse valor."
        />
      </View>

      <View style={styles.resumo}>
        <Text style={styles.resumoTitulo}>Confira antes de salvar</Text>
        <Text style={styles.resumoAjuda}>{tipo === 'entrada' ? 'Esta quantia será somada às entradas.' : 'Esta quantia será somada às saídas.'}</Text>
        <View style={styles.resumoLinha}>
          <Text style={styles.resumoRotulo}>{tipo === 'entrada' ? 'Entrada' : 'Saída'}</Text>
          <Text style={styles.resumoValor}>
            <Text style={{ color: tipo === 'entrada' ? colors.success : colors.danger }}>{tipo === 'entrada' ? '+ ' : '− '}</Text>
            {valorValido ? formatBRL(valorNumerico) : 'R$ 0,00'}
          </Text>
        </View>
      </View>
      <Button
        title={salvando ? 'Salvando...' : existente ? 'Salvar alterações e voltar ao início' : 'Salvar e voltar ao início'}
        onPress={salvar}
        loading={salvando}
        style={styles.botaoSalvar}
      />
      {existente ? <Button title="Excluir lançamento" variant="ghost" onPress={excluir} disabled={salvando} style={styles.botaoExcluir} /> : null}
      <Text style={styles.rodape}>Após salvar, você será levado à página inicial para conferir seu resumo financeiro.</Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  apresentacao: { marginBottom: 18, marginTop: 4 },
  titulo: { fontSize: 22, fontWeight: '800', color: colors.choco, marginBottom: 6 },
  subtitulo: { fontSize: 14, lineHeight: 21, color: colors.muted },
  bloco: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: 16,
    marginBottom: 14,
  },
  tituloBloco: { fontSize: 16, fontWeight: '800', color: colors.choco, marginBottom: 5 },
  ajuda: { fontSize: 13, lineHeight: 19, color: colors.muted, marginBottom: 15 },
  tipos: { flexDirection: 'row', gap: 10 },
  tipoOpcao: {
    flex: 1,
    minWidth: 0,
    minHeight: 116,
    padding: 12,
    borderRadius: radiusSm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 5,
  },
  tipoAtivo: { borderColor: colors.primaryDark, backgroundColor: colors.primarySoft },
  tipoTitulo: { fontWeight: '800', fontSize: 13, color: colors.text },
  tipoAjuda: { fontSize: 11, color: colors.muted, lineHeight: 15 },
  check: { position: 'absolute', right: 9, top: 9 },
  label: { fontSize: 13, fontWeight: '700', color: colors.choco, marginBottom: 8 },
  legenda: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 9 },
  infoProduto: { marginTop: 15 },
  infoProdutoTexto: { fontSize: 12, color: colors.primaryDark, marginBottom: 10, lineHeight: 18 },
  resumo: { borderWidth: 1, borderColor: colors.border, borderRadius: radius, backgroundColor: colors.primarySoft, padding: 16 },
  resumoTitulo: { fontSize: 15, fontWeight: '800', color: colors.choco },
  resumoAjuda: { fontSize: 12, color: colors.muted, marginTop: 5, lineHeight: 18 },
  resumoLinha: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  resumoRotulo: { fontSize: 14, fontWeight: '700', color: colors.choco },
  resumoValor: { fontSize: 19, fontWeight: '800', color: colors.text },
  botaoSalvar: { marginTop: 16 },
  botaoExcluir: { marginTop: 8 },
  rodape: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 12, lineHeight: 18 },
});