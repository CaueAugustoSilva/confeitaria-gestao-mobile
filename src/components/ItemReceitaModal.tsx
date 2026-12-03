import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../constants/theme';
import { buscarPrecoAtual, sugerirNomes } from '../services/priceService';
import type { Ingrediente, ItemReceita, Unidade } from '../types';
import { haptico } from '../utils/feedback';
import { formatBRL, parseDecimal } from '../utils/format';
import { compativel, labelUnidade, unidadesCompativeis } from '../utils/units';
import { Button } from './Button';
import { OptionChips } from './OptionChips';
import { TextField } from './TextField';

type Props = {
  visible: boolean;
  ingredientes: Ingrediente[];
  onClose: () => void;
  onConfirm: (item: ItemReceita) => void;
  criarIngrediente: (dados: Omit<Ingrediente, 'id'>) => Promise<Ingrediente>;
};

const TODAS_UNIDADES: Unidade[] = ['g', 'kg', 'ml', 'l', 'un', 'xic', 'csopa', 'ccha'];

function chave(texto: string): string {
  return texto.trim().toLowerCase();
}

/**
 * Adiciona um ingrediente à receita. Se o ingrediente ainda não existe na lista do vendedor,
 * o app busca o preço atual (priceService) e já cadastra o ingrediente automaticamente.
 */
export function ItemReceitaModal({ visible, ingredientes, onClose, onConfirm, criarIngrediente }: Props) {
  const [nome, setNome] = useState('');
  const [selecionado, setSelecionado] = useState<Ingrediente | undefined>();
  const [quantidade, setQuantidade] = useState('');
  const [unidade, setUnidade] = useState<Unidade>('g');
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setNome('');
      setSelecionado(undefined);
      setQuantidade('');
      setUnidade('g');
      setErro(null);
    }
  }, [visible]);

  const sugestoes = useMemo(() => {
    if (selecionado || nome.trim().length < 2) return [];
    const meus = ingredientes
      .filter((i) => chave(i.nome).includes(chave(nome)))
      .slice(0, 4)
      .map((i) => ({ rotulo: i.nome, ingrediente: i }));
    const nomesMeus = new Set(ingredientes.map((i) => chave(i.nome)));
    const ref = sugerirNomes(nome)
      .filter((n) => !nomesMeus.has(chave(n)))
      .map((n) => ({ rotulo: n, ingrediente: undefined }));
    return [...meus, ...ref];
  }, [nome, ingredientes, selecionado]);

  const unidades = selecionado ? unidadesCompativeis(selecionado.unidade) : TODAS_UNIDADES;

  function escolher(s: { rotulo: string; ingrediente?: Ingrediente }) {
    haptico.toque();
    setNome(s.rotulo);
    setSelecionado(s.ingrediente);
    if (s.ingrediente) setUnidade(unidadesCompativeis(s.ingrediente.unidade)[0]);
  }

  async function confirmar() {
    setErro(null);
    const qtd = parseDecimal(quantidade);
    if (!nome.trim()) return setErro('Informe o ingrediente.');
    if (Number.isNaN(qtd) || qtd <= 0) return setErro('Informe uma quantidade maior que zero.');

    setBuscando(true);
    try {
      let ing = selecionado ?? ingredientes.find((i) => chave(i.nome) === chave(nome));
      if (ing && !compativel(ing.unidade, unidade)) {
        throw new Error(`"${ing.nome}" é comprado em ${labelUnidade(ing.unidade)}. Use uma unidade da mesma família.`);
      }
      if (!ing) {
        // ingrediente novo: busca o preço atual e cadastra
        const preco = await buscarPrecoAtual(nome);
        if (!compativel(preco.unidade, unidade)) {
          throw new Error(`"${preco.nome}" é vendido em ${labelUnidade(preco.unidade)}. Escolha uma unidade compatível.`);
        }
        ing = await criarIngrediente({
          nome: preco.nome,
          quantidadeCompra: preco.quantidadeCompra,
          unidade: preco.unidade,
          preco: preco.preco,
          fonte: preco.fonte,
          atualizadoEm: new Date().toISOString(),
        });
      }
      haptico.sucesso();
      onConfirm({ ingredienteId: ing.id, quantidade: qtd, unidade });
    } catch (e) {
      haptico.erro();
      setErro(e instanceof Error ? e.message : 'Não foi possível adicionar o ingrediente.');
    } finally {
      setBuscando(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Adicionar ingrediente</Text>
            <TextField
              label="Ingrediente"
              placeholder="Ex.: Farinha de trigo"
              value={nome}
              onChangeText={(t) => {
                setNome(t);
                setSelecionado(undefined);
              }}
              autoCapitalize="sentences"
            />
            {sugestoes.length > 0 ? (
              <View style={styles.sugestoes}>
                {sugestoes.map((s) => (
                  <Pressable key={s.rotulo} onPress={() => escolher(s)} style={styles.sugestao}>
                    <Text style={styles.sugestaoNome}>{s.rotulo}</Text>
                    <Text style={styles.sugestaoInfo}>
                      {s.ingrediente
                        ? `${formatBRL(s.ingrediente.preco)} / ${s.ingrediente.quantidadeCompra} ${labelUnidade(s.ingrediente.unidade)}`
                        : 'buscar preço'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <TextField
              label="Quantidade usada na receita"
              placeholder="Ex.: 300"
              keyboardType="decimal-pad"
              value={quantidade}
              onChangeText={setQuantidade}
            />
            <Text style={styles.label}>Medida</Text>
            <OptionChips
              options={unidades.map((u) => ({ value: u, label: labelUnidade(u) }))}
              value={unidade}
              onChange={setUnidade}
            />
            {erro ? <Text style={styles.erro}>{erro}</Text> : null}
            <View style={styles.acoes}>
              <Button title="Cancelar" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
              <Button
                title={selecionado ? 'Adicionar' : 'Buscar preço e adicionar'}
                onPress={confirmar}
                loading={buscando}
                style={{ flex: 2 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.choco, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: colors.choco, marginBottom: 6 },
  sugestoes: {
    marginTop: -8,
    marginBottom: 14,
    backgroundColor: '#fff',
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sugestao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sugestaoNome: { color: colors.text, fontWeight: '600' },
  sugestaoInfo: { color: colors.muted, fontSize: 12 },
  erro: { color: colors.danger, marginTop: 12 },
  acoes: { flexDirection: 'row', gap: 10, marginTop: 20 },
});
