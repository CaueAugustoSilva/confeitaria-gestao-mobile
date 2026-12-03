import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { FormScreen } from '../../components/FormScreen';
import { OptionChips } from '../../components/OptionChips';
import { TextField } from '../../components/TextField';
import { colors } from '../../constants/theme';
import { useData } from '../../contexts/DataContext';
import { buscarPrecoAtual } from '../../services/priceService';
import type { FontePreco, UnidadeCompra } from '../../types';
import { avisar, confirmar } from '../../utils/dialogs';
import { voltar } from '../../utils/navigation';
import { haptico } from '../../utils/feedback';
import { formatBRL, numeroParaTexto, parseDecimal } from '../../utils/format';
import { UNIDADES_COMPRA, labelUnidade } from '../../utils/units';
import type { ErrosCampos } from '../../utils/validation';

export default function IngredienteFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { ingredientes, produtos } = useData();
  const existente = id ? ingredientes.items.find((i) => i.id === id) : undefined;
  const editando = !!existente;

  const [nome, setNome] = useState(existente?.nome ?? '');
  const [quantidade, setQuantidade] = useState(numeroParaTexto(existente?.quantidadeCompra));
  const [unidade, setUnidade] = useState<UnidadeCompra>(existente?.unidade ?? 'kg');
  const [preco, setPreco] = useState(numeroParaTexto(existente?.preco));
  const [fonte, setFonte] = useState<FontePreco>(existente?.fonte ?? 'manual');
  const [erros, setErros] = useState<ErrosCampos>({});
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function buscarPreco() {
    setMensagem(null);
    if (nome.trim().length < 2) {
      setErros({ nome: 'Digite o nome do ingrediente para buscar o preço.' });
      return;
    }
    setBuscando(true);
    try {
      const achado = await buscarPrecoAtual(nome);
      setNome(achado.nome);
      setQuantidade(numeroParaTexto(achado.quantidadeCompra));
      setUnidade(achado.unidade);
      setPreco(numeroParaTexto(achado.preco));
      setFonte(achado.fonte);
      setErros({});
      setMensagem(
        `Preço ${achado.fonte === 'api' ? 'encontrado' : 'de referência'}: ${formatBRL(achado.preco)} por ${achado.quantidadeCompra} ${labelUnidade(achado.unidade)}. Ajuste se pagar outro valor.`,
      );
      haptico.sucesso();
    } catch (e) {
      haptico.erro();
      setMensagem(e instanceof Error ? e.message : 'Não foi possível buscar o preço.');
    } finally {
      setBuscando(false);
    }
  }

  async function salvar() {
    const novosErros: ErrosCampos = {};
    const qtd = parseDecimal(quantidade);
    const valor = parseDecimal(preco);
    if (nome.trim().length < 2) novosErros.nome = 'Informe o nome do ingrediente.';
    if (Number.isNaN(qtd) || qtd <= 0) novosErros.quantidade = 'Informe uma quantidade maior que zero.';
    if (Number.isNaN(valor) || valor < 0) novosErros.preco = 'Informe um preço válido.';
    const duplicado = ingredientes.items.some(
      (i) => i.id !== existente?.id && i.nome.trim().toLowerCase() === nome.trim().toLowerCase(),
    );
    if (duplicado) novosErros.nome = 'Você já cadastrou um ingrediente com esse nome.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      haptico.erro();
      return;
    }

    setSalvando(true);
    try {
      const dados = {
        nome: nome.trim(),
        quantidadeCompra: qtd,
        unidade,
        preco: valor,
        fonte,
        atualizadoEm: new Date().toISOString(),
      };
      if (existente) await ingredientes.update(existente.id, dados);
      else await ingredientes.add(dados);
      haptico.sucesso();
      voltar(router, '/ingredientes');
    } catch {
      haptico.erro();
      avisar('Erro', 'Não foi possível salvar o ingrediente. Tente novamente.')
      setSalvando(false);
    }
  }

  function excluir() {
    if (!existente) return;
    const usadoEm = produtos.items.filter((p) => p.itens.some((it) => it.ingredienteId === existente.id));
    if (usadoEm.length > 0) {
      avisar('Ingrediente em uso', `"${existente.nome}" faz parte de: ${usadoEm.map((p) => p.nome).join(', ')}. Remova-o das receitas antes de excluir.`);
      return;
    }
    confirmar('Excluir ingrediente', `Excluir "${existente.nome}"?`, 'Excluir', async () => {
      try {
        await ingredientes.remove(existente.id);
        haptico.sucesso();
        voltar(router, '/ingredientes');
      } catch {
        avisar('Erro', 'Não foi possível excluir.')
      }
    });
  }

  return (
    <FormScreen deslocamentoTeclado={90}>
      <Stack.Screen options={{ title: editando ? 'Editar ingrediente' : 'Novo ingrediente' }} />

      <TextField label="Nome" placeholder="Ex.: Chocolate em pó" value={nome} onChangeText={setNome} error={erros.nome} />

      <Button title="Buscar preço atual" variant="secondary" onPress={buscarPreco} loading={buscando} style={{ marginBottom: 8 }} />
      {mensagem ? <Text style={styles.mensagem}>{mensagem}</Text> : null}

      <TextField
        label="Quantidade comprada"
        placeholder="Ex.: 1"
        keyboardType="decimal-pad"
        value={quantidade}
        onChangeText={(t) => {
          setQuantidade(t);
          setFonte('manual');
        }}
        error={erros.quantidade}
      />
      <Text style={styles.label}>Medida da embalagem</Text>
      <OptionChips
        options={UNIDADES_COMPRA.map((u) => ({ value: u, label: labelUnidade(u) }))}
        value={unidade}
        onChange={(u) => {
          setUnidade(u);
          setFonte('manual');
        }}
      />
      <TextField
        label="Preço pago (R$)"
        placeholder="Ex.: 5,50"
        keyboardType="decimal-pad"
        value={preco}
        onChangeText={(t) => {
          setPreco(t);
          setFonte('manual');
        }}
        error={erros.preco}
        style={{ marginTop: 14 }}
      />

      <Button title={editando ? 'Salvar alterações' : 'Salvar ingrediente'} onPress={salvar} loading={salvando} style={{ marginTop: 8 }} />
      {editando ? <Button title="Excluir ingrediente" variant="ghost" onPress={excluir} style={{ marginTop: 8 }} /> : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.choco, marginBottom: 6 },
  mensagem: { color: colors.muted, fontSize: 13, marginBottom: 14 },
});
