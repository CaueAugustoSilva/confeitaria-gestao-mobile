import type { FontePreco, Ingrediente, ItemReceita, Lancamento, Produto, TipoLancamento, UnidadeCompra } from '../types';

/** Descreve como uma tabela do Supabase se converte nos tipos do app (e vice-versa). */
export type CollectionConfig<T> = {
  table: string;
  orderBy: string;
  ascending: boolean;
  fromRow: (row: Record<string, any>) => T;
  /** Converte só os campos presentes; um campo `undefined` explícito vira NULL no banco. */
  toRow: (data: Partial<Omit<T, 'id'>>) => Record<string, unknown>;
};

function paraLinha(data: object, mapa: Record<string, string>): Record<string, unknown> {
  const linha: Record<string, unknown> = {};
  for (const [campo, coluna] of Object.entries(mapa)) {
    if (campo in data) linha[coluna] = (data as Record<string, unknown>)[campo] ?? null;
  }
  return linha;
}

const num = (v: unknown): number => Number(v);
const numOuUndefined = (v: unknown): number | undefined => (v === null || v === undefined ? undefined : Number(v));

export const ingredientesConfig: CollectionConfig<Ingrediente> = {
  table: 'ingredientes',
  orderBy: 'nome',
  ascending: true,
  fromRow: (r) => ({
    id: r.id,
    nome: r.nome,
    quantidadeCompra: num(r.quantidade_compra),
    unidade: r.unidade as UnidadeCompra,
    preco: num(r.preco),
    fonte: r.fonte as FontePreco,
    atualizadoEm: r.atualizado_em,
  }),
  toRow: (d) =>
    paraLinha(d, {
      nome: 'nome',
      quantidadeCompra: 'quantidade_compra',
      unidade: 'unidade',
      preco: 'preco',
      fonte: 'fonte',
      atualizadoEm: 'atualizado_em',
    }),
};

export const produtosConfig: CollectionConfig<Produto> = {
  table: 'produtos',
  orderBy: 'criado_em',
  ascending: false,
  fromRow: (r) => ({
    id: r.id,
    nome: r.nome,
    descricao: r.descricao ?? '',
    fotoUri: r.foto_url ?? undefined,
    rendimento: num(r.rendimento),
    itens: ((r.itens ?? []) as ItemReceita[]).map((i) => ({ ...i, quantidade: num(i.quantidade) })),
    outrosCustos: num(r.outros_custos),
    margem: num(r.margem),
    precoVenda: numOuUndefined(r.preco_venda),
    criadoEm: r.criado_em,
  }),
  toRow: (d) =>
    paraLinha(d, {
      nome: 'nome',
      descricao: 'descricao',
      fotoUri: 'foto_url',
      rendimento: 'rendimento',
      itens: 'itens',
      outrosCustos: 'outros_custos',
      margem: 'margem',
      precoVenda: 'preco_venda',
      criadoEm: 'criado_em',
    }),
};

export const lancamentosConfig: CollectionConfig<Lancamento> = {
  table: 'lancamentos',
  orderBy: 'data',
  ascending: false,
  fromRow: (r) => ({
    id: r.id,
    tipo: r.tipo as TipoLancamento,
    descricao: r.descricao,
    valor: num(r.valor),
    categoria: r.categoria,
    data: r.data,
    produtoId: r.produto_id ?? undefined,
    quantidade: numOuUndefined(r.quantidade),
  }),
  toRow: (d) =>
    paraLinha(d, {
      tipo: 'tipo',
      descricao: 'descricao',
      valor: 'valor',
      categoria: 'categoria',
      data: 'data',
      produtoId: 'produto_id',
      quantidade: 'quantidade',
    }),
};
