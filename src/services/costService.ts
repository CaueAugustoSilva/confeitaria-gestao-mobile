import type { Ingrediente, ItemReceita, Produto } from '../types';
import { custoDoItem } from '../utils/units';

export type LinhaCusto = {
  item: ItemReceita;
  ingrediente?: Ingrediente;
  custo: number;
  problema?: string;
};

export type ResumoCusto = {
  linhas: LinhaCusto[];
  custoIngredientes: number;
  outrosCustos: number;
  custoTotal: number;
  custoPorUnidade: number;
  /** Preço sugerido por unidade para atingir a margem desejada. */
  precoSugerido: number;
  temProblemas: boolean;
};

type EntradaCusto = Pick<Produto, 'itens' | 'outrosCustos' | 'rendimento' | 'margem'>;

export function calcularCusto(produto: EntradaCusto, ingredientes: Ingrediente[]): ResumoCusto {
  const linhas: LinhaCusto[] = produto.itens.map((item) => {
    const ingrediente = ingredientes.find((i) => i.id === item.ingredienteId);
    if (!ingrediente) return { item, custo: 0, problema: 'Ingrediente removido' };
    const custo = custoDoItem(ingrediente, item.quantidade, item.unidade);
    if (custo === null) return { item, ingrediente, custo: 0, problema: 'Unidade incompatível' };
    return { item, ingrediente, custo };
  });

  const custoIngredientes = linhas.reduce((soma, l) => soma + l.custo, 0);
  const custoTotal = custoIngredientes + produto.outrosCustos;
  const rendimento = produto.rendimento > 0 ? produto.rendimento : 1;
  const custoPorUnidade = custoTotal / rendimento;
  // margem sobre o preço de venda: preço = custo / (1 - margem)
  const margem = Math.min(Math.max(produto.margem, 0), 90) / 100;
  const precoSugerido = Math.ceil((custoPorUnidade / (1 - margem)) * 10) / 10;

  return {
    linhas,
    custoIngredientes,
    outrosCustos: produto.outrosCustos,
    custoTotal,
    custoPorUnidade,
    precoSugerido,
    temProblemas: linhas.some((l) => l.problema),
  };
}

/** Lucro por unidade vendida ao preço definido (undefined se não houver preço). */
export function lucroPorUnidade(produto: Produto, resumo: ResumoCusto): number | undefined {
  if (produto.precoVenda === undefined) return undefined;
  return produto.precoVenda - resumo.custoPorUnidade;
}

/** Margem real (%) sobre o preço de venda. */
export function margemReal(produto: Produto, resumo: ResumoCusto): number | undefined {
  if (!produto.precoVenda || produto.precoVenda <= 0) return undefined;
  return ((produto.precoVenda - resumo.custoPorUnidade) / produto.precoVenda) * 100;
}
