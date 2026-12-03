import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { Fab } from '../../../components/Fab';
import { ProdutoCard } from '../../../components/ProdutoCard';
import { EmptyState, ErrorBanner, LoadingView } from '../../../components/StateViews';
import { colors, radius } from '../../../constants/theme';
import { useData } from '../../../contexts/DataContext';
import { calcularCusto } from '../../../services/costService';

export default function CatalogoScreen() {
  const router = useRouter();
  const { produtos, ingredientes } = useData();
  const [busca, setBusca] = useState('');

  const lista = useMemo(
    () =>
      produtos.items
        .filter((p) => p.nome.toLowerCase().includes(busca.trim().toLowerCase()))
        .map((p) => ({ produto: p, resumo: calcularCusto(p, ingredientes.items) })),
    [produtos.items, ingredientes.items, busca],
  );

  if (produtos.loading && produtos.items.length === 0) return <LoadingView />;

  return (
    <View style={styles.container}>
      <FlatList
        data={lista}
        keyExtractor={(x) => x.produto.id}
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={produtos.loading} onRefresh={produtos.reload} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View>
            {produtos.error ? <ErrorBanner message={produtos.error} onRetry={produtos.reload} /> : null}
            {produtos.items.length > 0 ? (
              <TextInput
                style={styles.busca}
                placeholder="Buscar bolo..."
                placeholderTextColor={colors.muted}
                value={busca}
                onChangeText={setBusca}
                accessibilityLabel="Buscar produto"
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title={busca ? 'Nenhum produto encontrado' : 'Seu catálogo está vazio'}
            message={busca ? 'Tente outro nome.' : 'Cadastre seu primeiro bolo com os ingredientes para ver o custo e o preço sugerido.'}
            actionLabel={busca ? undefined : 'Cadastrar bolo'}
            onAction={() => router.push('/produto/form')}
          />
        }
        renderItem={({ item }) => (
          <ProdutoCard
            produto={item.produto}
            resumo={item.resumo}
            onPress={() => router.push(`/produto/${item.produto.id}`)}
          />
        )}
      />
      <Fab label="Novo produto" onPress={() => router.push('/produto/form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lista: { padding: 14, paddingBottom: 90, flexGrow: 1 },
  busca: {
    minHeight: 46,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
  },
});
