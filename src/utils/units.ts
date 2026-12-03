import type { Ingrediente, Unidade, UnidadeCompra } from '../types';

type Familia = 'massa' | 'volume' | 'unidade';

const TABELA: Record<Unidade, { familia: Familia; base: number; label: string }> = {
  g: { familia: 'massa', base: 1, label: 'g' },
  kg: { familia: 'massa', base: 1000, label: 'kg' },
  ml: { familia: 'volume', base: 1, label: 'ml' },
  l: { familia: 'volume', base: 1000, label: 'L' },
  xic: { familia: 'volume', base: 240, label: 'xícara' },
  csopa: { familia: 'volume', base: 15, label: 'col. sopa' },
  ccha: { familia: 'volume', base: 5, label: 'col. chá' },
  un: { familia: 'unidade', base: 1, label: 'un' },
};

export const UNIDADES_COMPRA: UnidadeCompra[] = ['kg', 'g', 'l', 'ml', 'un'];

export function labelUnidade(u: Unidade): string {
  return TABELA[u].label;
}

export function familiaDe(u: Unidade): Familia {
  return TABELA[u].familia;
}

/** Unidades de receita que combinam com a unidade em que o ingrediente é comprado. */
export function unidadesCompativeis(compra: UnidadeCompra): Unidade[] {
  const familia = familiaDe(compra);
  return (Object.keys(TABELA) as Unidade[]).filter((u) => TABELA[u].familia === familia);
}

export function compativel(a: Unidade, b: Unidade): boolean {
  return familiaDe(a) === familiaDe(b);
}

export function paraBase(quantidade: number, unidade: Unidade): number {
  return quantidade * TABELA[unidade].base;
}

/** Preço de 1 unidade-base (g, ml ou un) do ingrediente. */
export function precoPorBase(ing: Ingrediente): number {
  const base = paraBase(ing.quantidadeCompra, ing.unidade);
  return base > 0 ? ing.preco / base : 0;
}

/** Custo de usar `quantidade` `unidade` de um ingrediente; null se as unidades forem incompatíveis. */
export function custoDoItem(ing: Ingrediente, quantidade: number, unidade: Unidade): number | null {
  if (!compativel(ing.unidade, unidade)) return null;
  return precoPorBase(ing) * paraBase(quantidade, unidade);
}
