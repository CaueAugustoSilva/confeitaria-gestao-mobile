import type { FontePreco, UnidadeCompra } from '../types';

export type PrecoEncontrado = {
  nome: string;
  quantidadeCompra: number;
  unidade: UnidadeCompra;
  preco: number;
  fonte: FontePreco;
};

export class PrecoNaoEncontradoError extends Error {}

type Referencia = { nome: string; apelidos?: string[]; quantidadeCompra: number; unidade: UnidadeCompra; preco: number };

/**
 * Tabela de preços de REFERÊNCIA (estimativas de supermercado, em reais).
 * Serve como fonte padrão quando nenhuma API de preços está configurada. Os valores
 * são aproximados e variam por região/marca: o vendedor deve ajustar para o preço real
 * que paga (o campo fica marcado como "referência" até ser editado).
 */
const REFERENCIAS: Referencia[] = [
  { nome: 'Farinha de trigo', quantidadeCompra: 1, unidade: 'kg', preco: 5.5 },
  { nome: 'Açúcar refinado', apelidos: ['açúcar'], quantidadeCompra: 1, unidade: 'kg', preco: 4.8 },
  { nome: 'Açúcar cristal', quantidadeCompra: 1, unidade: 'kg', preco: 4.5 },
  { nome: 'Açúcar de confeiteiro', apelidos: ['açúcar impalpável'], quantidadeCompra: 500, unidade: 'g', preco: 7 },
  { nome: 'Chocolate em pó 50%', apelidos: ['chocolate em pó', 'achocolatado'], quantidadeCompra: 200, unidade: 'g', preco: 12 },
  { nome: 'Cacau em pó', apelidos: ['cacau'], quantidadeCompra: 200, unidade: 'g', preco: 18 },
  { nome: 'Chocolate meio amargo', quantidadeCompra: 1, unidade: 'kg', preco: 55 },
  { nome: 'Chocolate ao leite', quantidadeCompra: 1, unidade: 'kg', preco: 50 },
  { nome: 'Granulado de chocolate', apelidos: ['granulado'], quantidadeCompra: 500, unidade: 'g', preco: 14 },
  { nome: 'Leite integral', apelidos: ['leite'], quantidadeCompra: 1, unidade: 'l', preco: 5.5 },
  { nome: 'Leite condensado', quantidadeCompra: 395, unidade: 'g', preco: 7.5 },
  { nome: 'Creme de leite', quantidadeCompra: 200, unidade: 'g', preco: 3.8 },
  { nome: 'Doce de leite', quantidadeCompra: 400, unidade: 'g', preco: 9 },
  { nome: 'Cream cheese', quantidadeCompra: 150, unidade: 'g', preco: 8 },
  { nome: 'Manteiga', quantidadeCompra: 200, unidade: 'g', preco: 12 },
  { nome: 'Margarina', quantidadeCompra: 500, unidade: 'g', preco: 8.5 },
  { nome: 'Ovos', apelidos: ['ovo', 'dúzia de ovos'], quantidadeCompra: 12, unidade: 'un', preco: 11 },
  { nome: 'Óleo de soja', apelidos: ['óleo'], quantidadeCompra: 900, unidade: 'ml', preco: 7.5 },
  { nome: 'Fermento em pó', apelidos: ['fermento químico', 'fermento'], quantidadeCompra: 100, unidade: 'g', preco: 6 },
  { nome: 'Amido de milho', apelidos: ['maisena', 'maizena'], quantidadeCompra: 200, unidade: 'g', preco: 4.5 },
  { nome: 'Essência de baunilha', apelidos: ['baunilha'], quantidadeCompra: 30, unidade: 'ml', preco: 6 },
  { nome: 'Coco ralado', quantidadeCompra: 100, unidade: 'g', preco: 5.5 },
  { nome: 'Leite de coco', quantidadeCompra: 200, unidade: 'ml', preco: 4.5 },
  { nome: 'Gelatina sem sabor', quantidadeCompra: 12, unidade: 'g', preco: 3.5 },
  { nome: 'Creme de avelã', apelidos: ['nutella'], quantidadeCompra: 650, unidade: 'g', preco: 28 },
  { nome: 'Goiabada', quantidadeCompra: 300, unidade: 'g', preco: 6 },
  { nome: 'Cenoura', quantidadeCompra: 1, unidade: 'kg', preco: 6 },
  { nome: 'Morango', quantidadeCompra: 1, unidade: 'kg', preco: 18 },
  { nome: 'Limão', quantidadeCompra: 1, unidade: 'kg', preco: 7 },
  { nome: 'Sal', quantidadeCompra: 1, unidade: 'kg', preco: 3 },
];

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9% ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pontuar(busca: string, candidato: string): number {
  const b = normalizar(busca);
  const c = normalizar(candidato);
  if (!b || !c) return 0;
  if (b === c) return 100;
  if (c.includes(b) || b.includes(c)) return 60;
  const tokensB = b.split(' ');
  const tokensC = c.split(' ');
  const comuns = tokensB.filter((t) => t.length > 2 && tokensC.includes(t)).length;
  return comuns > 0 ? (comuns / Math.max(tokensB.length, tokensC.length)) * 50 : 0;
}

function melhorReferencia(nome: string): Referencia | null {
  let melhor: Referencia | null = null;
  let melhorNota = 0;
  for (const ref of REFERENCIAS) {
    const nota = Math.max(pontuar(nome, ref.nome), ...(ref.apelidos ?? []).map((a) => pontuar(nome, a)));
    if (nota > melhorNota) {
      melhorNota = nota;
      melhor = ref;
    }
  }
  return melhorNota >= 20 ? melhor : null;
}

/** Nomes do catálogo de referência que combinam com o texto digitado (autocomplete). */
export function sugerirNomes(texto: string, limite = 5): string[] {
  if (normalizar(texto).length < 2) return [];
  return REFERENCIAS.map((r) => ({
    nome: r.nome,
    nota: Math.max(pontuar(texto, r.nome), ...(r.apelidos ?? []).map((a) => pontuar(texto, a))),
  }))
    .filter((x) => x.nota >= 20)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, limite)
    .map((x) => x.nome);
}

const API_URL = process.env.EXPO_PUBLIC_PRICE_API_URL;

async function consultarApi(nome: string): Promise<PrecoEncontrado | null> {
  if (!API_URL) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(`${API_URL}?q=${encodeURIComponent(nome)}`, { signal: controller.signal });
    if (!resp.ok) return null;
    const dados = (await resp.json()) as Partial<PrecoEncontrado>;
    if (typeof dados.preco !== 'number' || typeof dados.quantidadeCompra !== 'number' || !dados.unidade) {
      return null;
    }
    return {
      nome: dados.nome ?? nome,
      preco: dados.preco,
      quantidadeCompra: dados.quantidadeCompra,
      unidade: dados.unidade,
      fonte: 'api',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Busca o preço atual de um ingrediente.
 * 1) Se EXPO_PUBLIC_PRICE_API_URL estiver definida, consulta essa API REST (GET ?q=nome).
 * 2) Caso contrário (ou se a API falhar), usa a tabela de preços de referência.
 * Lança PrecoNaoEncontradoError se nada for encontrado.
 */
export async function buscarPrecoAtual(nome: string): Promise<PrecoEncontrado> {
  const daApi = await consultarApi(nome);
  if (daApi) return daApi;

  // pequena espera para o usuário perceber a consulta (e o indicador de carregamento)
  await new Promise((resolve) => setTimeout(resolve, 500));
  const ref = melhorReferencia(nome);
  if (!ref) {
    throw new PrecoNaoEncontradoError(
      `Não encontramos um preço de referência para "${nome}". Informe o valor manualmente.`,
    );
  }
  return {
    nome: ref.nome,
    quantidadeCompra: ref.quantidadeCompra,
    unidade: ref.unidade,
    preco: ref.preco,
    fonte: 'referencia',
  };
}
