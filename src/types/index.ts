/** Unidades aceitas nas receitas. */
export type Unidade = 'g' | 'kg' | 'ml' | 'l' | 'un' | 'xic' | 'csopa' | 'ccha';

/** Unidades em que um ingrediente pode ser comprado. */
export type UnidadeCompra = 'g' | 'kg' | 'ml' | 'l' | 'un';

export type User = {
  id: string;
  nome: string;
  negocio: string;
  email: string;
};

export type StoredUser = User & { salt: string; senhaHash: string };

export type FontePreco = 'manual' | 'referencia' | 'api';

export type Ingrediente = {
  id: string;
  nome: string;
  /** Quantidade comprada (ex.: 1 kg, 12 un). */
  quantidadeCompra: number;
  unidade: UnidadeCompra;
  /** Preço pago pela quantidade comprada, em reais. */
  preco: number;
  fonte: FontePreco;
  atualizadoEm: string;
};

export type ItemReceita = {
  ingredienteId: string;
  quantidade: number;
  unidade: Unidade;
};

export type Produto = {
  id: string;
  nome: string;
  descricao: string;
  fotoUri?: string;
  /** Quantas unidades/porções a receita rende. */
  rendimento: number;
  itens: ItemReceita[];
  /** Embalagem, gás, energia etc. por receita, em reais. */
  outrosCustos: number;
  /** Margem de lucro desejada sobre o preço de venda, em %. */
  margem: number;
  /** Preço de venda por unidade definido pelo vendedor. */
  precoVenda?: number;
  criadoEm: string;
};

export type TipoLancamento = 'entrada' | 'saida';

export type Lancamento = {
  id: string;
  tipo: TipoLancamento;
  descricao: string;
  valor: number;
  categoria: string;
  /** Data ISO (YYYY-MM-DD). */
  data: string;
  produtoId?: string;
  quantidade?: number;
};
