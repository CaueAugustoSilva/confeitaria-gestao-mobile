import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { FormScreen } from '../../components/FormScreen';
import { OptionChips } from '../../components/OptionChips';
import { TextField } from '../../components/TextField';
import { colors } from '../../constants/theme';
import { useData } from '../../contexts/DataContext';
import type { TipoLancamento } from '../../types';
import { avisar, confirmar } from '../../utils/dialogs';
import { voltar } from '../../utils/navigation';
import { haptico } from '../../utils/feedback';
import { brParaISO, hojeISO, isoParaBR, numeroParaTexto, parseDecimal } from '../../utils/format';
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
    setTipo(novo);
    setCategoria(CATEGORIAS[novo][0]);
    if (novo === 'saida') setProdutoSel('nenhum');
  }

  function mudarProduto(novo: string) {
    setProdutoSel(novo);
    if (novo === 'nenhum') return;
    const p = produtos.items.find((x) => x.id === novo);
    if (p && !descricao.trim()) setDescricao(`Venda: ${p.nome}`);
    const qtd = quantidade || '1';
    setQuantidade(qtd);
    recalcularValor(novo, qtd);
  }

  async function salvar() {
    const novosErros: ErrosCampos = {};
    const valorNum = parseDecimal(valor);
    const dataISO = brParaISO(data);
    const comProduto = tipo === 'entrada' && produtoSel !== 'nenhum';
    const qtdNum = parseDecimal(quantidade);
    if (descricao.trim().length < 2) novosErros.descricao = 'Descreva o lançamento.';
    if (Number.isNaN(valorNum) || valorNum <= 0) novosErros.valor = 'Informe um valor maior que zero.';
    if (!dataISO) novosErros.data = 'Use o formato DD/MM/AAAA.';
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
      voltar(router, '/financeiro');
    } catch {
      haptico.erro();
      avisar('Erro', 'Não foi possível salvar o lançamento. Tente novamente.')
      setSalvando(false);
    }
  }

  function excluir() {
    if (!existente) return;
    confirmar('Excluir lançamento', `Excluir "${existente.descricao}"?`, 'Excluir', async () => {
      try {
        await lancamentos.remove(existente.id);
        haptico.sucesso();
        voltar(router, '/financeiro');
      } catch {
        avisar('Erro', 'Não foi possível excluir.')
      }
    });
  }

  return (
    <FormScreen deslocamentoTeclado={90}>
      <Stack.Screen options={{ title: existente ? 'Editar lançamento' : 'Novo lançamento' }} />

      <Text style={styles.label}>Tipo</Text>
      <OptionChips<TipoLancamento>
        options={[
          { value: 'entrada', label: 'Entrada (venda)' },
          { value: 'saida', label: 'Saída (gasto)' },
        ]}
        value={tipo}
        onChange={mudarTipo}
      />

      <TextField
        label="Descrição"
        placeholder={tipo === 'entrada' ? 'Ex.: Venda de bolo de chocolate' : 'Ex.: Compra de ingredientes'}
        value={descricao}
        onChangeText={setDescricao}
        error={erros.descricao}
        style={{ marginTop: 14 }}
      />

      <Text style={styles.label}>Categoria</Text>
      <OptionChips options={CATEGORIAS[tipo].map((c) => ({ value: c, label: c }))} value={categoria} onChange={setCategoria} />

      {tipo === 'entrada' && produtos.items.length > 0 ? (
        <>
          <Text style={[styles.label, { marginTop: 14 }]}>Produto vendido (opcional)</Text>
          <OptionChips
            options={[{ value: 'nenhum', label: 'Nenhum' }, ...produtos.items.map((p) => ({ value: p.id, label: p.nome }))]}
            value={produtoSel}
            onChange={mudarProduto}
          />
          {produtoSel !== 'nenhum' ? (
            <TextField
              label="Quantidade vendida"
              keyboardType="decimal-pad"
              value={quantidade}
              onChangeText={(t) => {
                setQuantidade(t);
                recalcularValor(produtoSel, t);
              }}
              error={erros.quantidade}
              hint="O valor é calculado com o preço de venda do produto, mas você pode ajustá-lo."
              style={{ marginTop: 0 }}
            />
          ) : null}
        </>
      ) : null}

      <TextField
        label="Valor (R$)"
        placeholder="0,00"
        keyboardType="decimal-pad"
        value={valor}
        onChangeText={setValor}
        error={erros.valor}
        style={{ marginTop: 0 }}
      />
      <TextField
        label="Data"
        placeholder="DD/MM/AAAA"
        keyboardType="numbers-and-punctuation"
        value={data}
        onChangeText={setData}
        error={erros.data}
      />

      <Button title={existente ? 'Salvar alterações' : 'Salvar lançamento'} onPress={salvar} loading={salvando} style={{ marginTop: 8 }} />
      {existente ? <Button title="Excluir lançamento" variant="ghost" onPress={excluir} style={{ marginTop: 8 }} /> : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.choco, marginBottom: 6 },
});
