import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useCollection, type Collection } from '../hooks/useCollection';
import { ingredientesConfig, lancamentosConfig, produtosConfig } from '../services/collections';
import type { Ingrediente, Lancamento, Produto } from '../types';
import { useAuth } from './AuthContext';

type DataValue = {
  ingredientes: Collection<Ingrediente>;
  produtos: Collection<Produto>;
  lancamentos: Collection<Lancamento>;
  loading: boolean;
  error: string | null;
  reloadAll: () => Promise<void>;
};

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const ingredientes = useCollection<Ingrediente>(user?.id, ingredientesConfig);
  const produtos = useCollection<Produto>(user?.id, produtosConfig);
  const lancamentos = useCollection<Lancamento>(user?.id, lancamentosConfig);

  const value = useMemo<DataValue>(
    () => ({
      ingredientes,
      produtos,
      lancamentos,
      loading: ingredientes.loading || produtos.loading || lancamentos.loading,
      error: ingredientes.error ?? produtos.error ?? lancamentos.error,
      reloadAll: async () => {
        await Promise.all([ingredientes.reload(), produtos.reload(), lancamentos.reload()]);
      },
    }),
    [ingredientes, produtos, lancamentos],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de DataProvider');
  return ctx;
}
