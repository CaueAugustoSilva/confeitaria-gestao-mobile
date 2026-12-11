import { useCallback, useEffect, useRef, useState } from 'react';
import type { CollectionConfig } from '../services/collections';
import { collectionKey, readJSON, writeJSON } from '../services/storage';
import { supabase, supabaseConfigurado } from '../services/supabase';
import { novoId } from '../utils/format';

export type Collection<T extends { id: string }> = {
  items: T[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  add: (data: Omit<T, 'id'>) => Promise<T>;
  update: (id: string, patch: Partial<Omit<T, 'id'>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

/** Mostra a causa do erro sem exibir chaves, tokens ou dados pessoais.
 * Os códigos PostgREST/PostgreSQL facilitam identificar problemas de configuração.
 */
function mensagemCarregamento(erro: unknown, tabela: string): string {
  const e = erro as { code?: string; message?: string; details?: string } | null;
  const codigo = typeof e?.code === 'string' ? e.code : '';
  const mensagem = typeof e?.message === 'string' ? e.message : '';
  const texto = mensagem.toLowerCase();
  let motivo: string;
  if (codigo === '42P01' || codigo === 'PGRST205' || texto.includes('could not find the table')) {
    motivo = 'Tabela não encontrada neste projeto. Confirme o projeto do .env e a tabela no Table Editor.';
  } else if (codigo === '42501' || texto.includes('permission denied')) {
    motivo = 'Permissão negada. Confira a sessão autenticada e as políticas RLS.';
  } else if (codigo === 'PGRST301' || texto.includes('jwt') || texto.includes('invalid api key') || texto.includes('api key')) {
    motivo = 'Chave ou sessão inválida. Confira URL, chave publicável e faça logout/login.';
  } else if (texto.includes('fetch') || texto.includes('network') || texto.includes('failed to fetch')) {
    motivo = 'Falha de rede. Confirme internet, URL do Supabase e disponibilidade do projeto.';
  } else if (codigo === '42703' || texto.includes('column')) {
    motivo = 'Coluna inexistente ou esquema desatualizado. Confira o schema.sql e o projeto do .env.';
  } else {
    motivo = mensagem ? mensagem.slice(0, 220) : 'Erro desconhecido durante a consulta.';
  }
  return `Falha ao carregar ${tabela}${codigo ? ` (${codigo})` : ''}: ${motivo}`;
}

/** Camada de dados única: AsyncStorage por usuário (padrão) ou Supabase com RLS (opcional).
 * Não altera o estado antes de uma escrita bem-sucedida. As escritas locais são serializadas. */
export function useCollection<T extends { id: string }>(
  userId: string | undefined,
  config: CollectionConfig<T>,
): Collection<T> {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const atual = useRef<T[]>([]);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const geracao = useRef(0);

  const reload = useCallback(async () => {
    const idChamada = ++geracao.current;
    if (!userId) {
      atual.current = [];
      setItems([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let dados: T[];
      if (supabaseConfigurado) {
        const { data, error: erro } = await supabase.from(config.table)
          .select('*').eq('user_id', userId).order(config.orderBy, { ascending: config.ascending });
        if (erro) throw erro;
        dados = (data ?? []).map(config.fromRow);
      } else {
        // Espera operações de gravação pendentes para impedir que um refresh use dados antigos.
        await fila.current;
        dados = await readJSON<T[]>(collectionKey(userId, config.table), []);
      }
      if (idChamada !== geracao.current) return;
      atual.current = dados;
      setItems(dados);
    } catch (erro) {
      console.error(`[Confeitaria Gestão] Falha ao carregar ${config.table}:`, erro);
      if (idChamada === geracao.current) setError(mensagemCarregamento(erro, config.table));
    } finally {
      if (idChamada === geracao.current) setLoading(false);
    }
  }, [userId, config]);

  useEffect(() => {
    void reload();
    return () => { ++geracao.current; };
  }, [reload]);

  const escreverLocal = useCallback(async (fazer: (atual: T[]) => T[]) => {
    if (!userId) throw new Error('Faça login para continuar.');
    const tarefa = fila.current.catch(() => undefined).then(async () => {
      const proximo = fazer(atual.current);
      await writeJSON(collectionKey(userId, config.table), proximo);
      atual.current = proximo;
      setItems(proximo);
      setError(null);
    });
    fila.current = tarefa;
    try { await tarefa; } catch { setError('Não foi possível salvar os dados.'); throw new Error('Não foi possível salvar. Verifique o armazenamento e tente novamente.'); }
  }, [userId, config]);

  const add = useCallback(async (data: Omit<T, 'id'>): Promise<T> => {
    if (!userId) throw new Error('Sessão inválida.');
    if (supabaseConfigurado) {
      const { data: linha, error: erro } = await supabase.from(config.table)
        .insert({ ...config.toRow(data), user_id: userId }).select().single();
      if (erro || !linha) throw new Error(erro?.message ?? 'Falha ao salvar.');
      const novo = config.fromRow(linha);
      setItems((anterior) => [...anterior, novo]);
      return novo;
    }
    const novo = { ...data, id: novoId() } as T;
    await escreverLocal((antes) => [...antes, novo]);
    return novo;
  }, [userId, config, escreverLocal]);

  const update = useCallback(async (id: string, patch: Partial<Omit<T, 'id'>>) => {
    if (!userId) throw new Error('Sessão inválida.');
    if (supabaseConfigurado) {
      const { data: linha, error: erro } = await supabase.from(config.table)
        .update(config.toRow(patch)).eq('id', id).eq('user_id', userId).select().single();
      if (erro || !linha) throw new Error(erro?.message ?? 'Falha ao atualizar.');
      const atualizado = config.fromRow(linha);
      setItems((antes) => antes.map((x) => x.id === id ? atualizado : x));
      return;
    }
    await escreverLocal((antes) => {
      if (!antes.some((x) => x.id === id)) throw new Error('Registro não encontrado.');
      return antes.map((x) => x.id === id ? { ...x, ...patch } : x);
    });
  }, [userId, config, escreverLocal]);

  const remove = useCallback(async (id: string) => {
    if (!userId) throw new Error('Sessão inválida.');
    if (supabaseConfigurado) {
      const { data, error: erro } = await supabase.from(config.table)
        .delete().eq('id', id).eq('user_id', userId).select('id');
      if (erro || !data?.length) throw new Error(erro?.message ?? 'Registro não encontrado.');
      setItems((antes) => antes.filter((x) => x.id !== id));
      return;
    }
    await escreverLocal((antes) => {
      if (!antes.some((x) => x.id === id)) throw new Error('Registro não encontrado.');
      return antes.filter((x) => x.id !== id);
    });
  }, [userId, config, escreverLocal]);

  return { items, loading, error, reload, add, update, remove };
}