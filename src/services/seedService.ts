import type { Ingrediente } from '../types';
import { hojeISO } from '../utils/format';
import { ingredientesConfig, lancamentosConfig, produtosConfig } from './collections';
import { supabase } from './supabase';

function isoDiasAtras(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dados de exemplo para a conta de teste (o usuário precisa estar logado). */
export async function semearDadosDemo(): Promise<void> {
  const agora = new Date().toISOString();
  const ing = (
    nome: string,
    quantidadeCompra: number,
    unidade: Ingrediente['unidade'],
    preco: number,
  ): Omit<Ingrediente, 'id'> => ({ nome, quantidadeCompra, unidade, preco, fonte: 'referencia', atualizadoEm: agora });

  const base = [
    ing('Farinha de trigo', 1, 'kg', 5.5),
    ing('Açúcar refinado', 1, 'kg', 4.8),
    ing('Chocolate em pó 50%', 200, 'g', 12),
    ing('Ovos', 12, 'un', 11),
    ing('Leite integral', 1, 'l', 5.5),
    ing('Óleo de soja', 900, 'ml', 7.5),
    ing('Fermento em pó', 100, 'g', 6),
    ing('Leite condensado', 395, 'g', 7.5),
    ing('Creme de leite', 200, 'g', 3.8),
  ];

  const { data: criados, error: erroIng } = await supabase
    .from('ingredientes')
    .insert(base.map(ingredientesConfig.toRow))
    .select();
  if (erroIng || !criados) throw new Error(erroIng?.message ?? 'Falha ao criar ingredientes de exemplo.');
  const idDe = (nome: string): string => criados.find((c) => c.nome === nome)!.id;

  const { data: bolo, error: erroProd } = await supabase
    .from('produtos')
    .insert(
      produtosConfig.toRow({
        nome: 'Bolo de chocolate com brigadeiro',
        descricao: 'Bolo fofinho de chocolate com cobertura cremosa de brigadeiro.',
        rendimento: 12,
        itens: [
          { ingredienteId: idDe('Farinha de trigo'), quantidade: 300, unidade: 'g' },
          { ingredienteId: idDe('Açúcar refinado'), quantidade: 250, unidade: 'g' },
          { ingredienteId: idDe('Chocolate em pó 50%'), quantidade: 80, unidade: 'g' },
          { ingredienteId: idDe('Ovos'), quantidade: 3, unidade: 'un' },
          { ingredienteId: idDe('Leite integral'), quantidade: 1, unidade: 'xic' },
          { ingredienteId: idDe('Óleo de soja'), quantidade: 100, unidade: 'ml' },
          { ingredienteId: idDe('Fermento em pó'), quantidade: 15, unidade: 'g' },
          { ingredienteId: idDe('Leite condensado'), quantidade: 395, unidade: 'g' },
          { ingredienteId: idDe('Creme de leite'), quantidade: 200, unidade: 'g' },
        ],
        outrosCustos: 6,
        margem: 40,
        precoVenda: 9,
        criadoEm: agora,
      }),
    )
    .select()
    .single();
  if (erroProd || !bolo) throw new Error(erroProd?.message ?? 'Falha ao criar produto de exemplo.');

  const { error: erroLanc } = await supabase.from('lancamentos').insert(
    [
      { tipo: 'entrada', descricao: 'Venda: fatias de bolo', valor: 108, categoria: 'Vendas', data: isoDiasAtras(2), produtoId: bolo.id, quantidade: 12 },
      { tipo: 'saida', descricao: 'Compra de ingredientes', valor: 64.3, categoria: 'Ingredientes', data: isoDiasAtras(3) },
      { tipo: 'saida', descricao: 'Embalagens e caixas', valor: 22, categoria: 'Embalagens', data: isoDiasAtras(4) },
      { tipo: 'entrada', descricao: 'Encomenda de aniversário', valor: 85, categoria: 'Vendas', data: isoDiasAtras(6) },
      { tipo: 'saida', descricao: 'Gás de cozinha', valor: 18, categoria: 'Contas', data: hojeISO() },
    ].map((l) => lancamentosConfig.toRow(l as Parameters<typeof lancamentosConfig.toRow>[0])),
  );
  if (erroLanc) throw new Error(erroLanc.message);
}
