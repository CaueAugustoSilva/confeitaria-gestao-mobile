import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Fab } from '../../../components/Fab';
import { IngredienteRow } from '../../../components/IngredienteRow';
import { EmptyState, ErrorBanner, LoadingView } from '../../../components/StateViews';
import { colors, radius } from '../../../constants/theme';
import { useData } from '../../../contexts/DataContext';
import { buscarPrecoAtual } from '../../../services/priceService';
import { avisar } from '../../../utils/dialogs';
import { haptico } from '../../../utils/feedback';

export default function IngredientesScreen() {
  const router = useRouter();
  const { ingredientes } = useData();
  const [atualizando, setAtualizando] = useState(false);
  const [busca, setBusca] = useState('');
  const lista = useMemo(() => ingredientes.items
    .filter((i) => i.nome.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), [ingredientes.items, busca]);

  async function atualizarPrecos() {
    const alvos = ingredientes.items.filter((i) => i.fonte !== 'manual');
    if (alvos.length === 0) {
      avisar('Nada para atualizar', 'Seus ingredientes têm preço informado manualmente. Edite-os para mudar o valor.')
      return;
    }
    setAtualizando(true);
    let ok = 0;
    let falhas = 0;
    for (const ing of alvos) {
      try {
        const novo = await buscarPrecoAtual(ing.nome);
        await ingredientes.update(ing.id, {
          preco: novo.preco,
          quantidadeCompra: novo.quantidadeCompra,
          unidade: novo.unidade,
          fonte: novo.fonte,
          atualizadoEm: new Date().toISOString(),
        });
        ok++;
      } catch {
        falhas++;
      }
    }
    setAtualizando(false);
    ok > 0 ? haptico.sucesso() : haptico.erro();
    avisar('Preços atualizados', `${ok} atualizado(s)${falhas ? `, ${falhas} sem preço disponível` : ''}.`);
  }

  if (ingredientes.loading && ingredientes.items.length === 0) return <LoadingView />;

  return (
    <View style={styles.container}>
      <FlatList
        data={lista}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.lista}
        refreshControl={
          <RefreshControl refreshing={ingredientes.loading} onRefresh={ingredientes.reload} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View>
            {ingredientes.error ? <ErrorBanner message={ingredientes.error} onRetry={ingredientes.reload} /> : null}
            {ingredientes.items.length > 0 ? (
              <>
              <Text style={styles.contador}>{ingredientes.items.length} ingredientes cadastrados</Text>
              <TextInput
                style={styles.busca}
                placeholder="Buscar ingrediente..."
                placeholderTextColor={colors.muted}
                value={busca}
                onChangeText={setBusca}
                accessibilityLabel="Buscar ingrediente"
                returnKeyType="search"
              />
              <Button
                title="Atualizar preços de referência"
                variant="secondary"
                onPress={atualizarPrecos}
                loading={atualizando}
                style={{ marginBottom: 12 }}
              />
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="basket-outline"
            title={busca ? "Nenhum resultado" : "Nenhum ingrediente ainda"}
            message={busca ? "Tente buscar por outro nome." : "Eles são criados automaticamente quando você monta uma receita, ou você pode cadastrar aqui."}
            actionLabel={busca ? undefined : "Cadastrar ingrediente"}
            onAction={() => router.push('/ingrediente-form')}
          />
        }
        renderItem={({ item }) => (
          <IngredienteRow
            item={item}
            onPress={() => router.push({ pathname: '/ingrediente-form', params: { id: item.id } })}
          />
        )}
      />
      <Fab label="Novo ingrediente" onPress={() => router.push('/ingrediente-form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lista: { padding: 14, paddingBottom: 90, flexGrow: 1 },
  contador: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  busca: { minHeight: 48, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius, paddingHorizontal: 14, fontSize: 16, color: colors.text, marginBottom: 10 },
});
