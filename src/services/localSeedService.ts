import type { Ingrediente, Lancamento, Produto } from '../types';
import { novoId } from '../utils/format';
import { collectionKey, writeJSON } from './storage';

function isoDiasAtras(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dados de exemplo para a conta de teste, para a demonstração já abrir com conteúdo. */
export async function semearDadosDemoLocal(userId: string): Promise<void> {
  const agora = new Date().toISOString();
  const ing = (
    nome: string,
    quantidadeCompra: number,
    unidade: Ingrediente['unidade'],
    preco: number,
  ): Ingrediente => ({
    id: novoId(),
    nome,
    quantidadeCompra,
    unidade,
    preco,
    fonte: 'referencia',
    atualizadoEm: agora,
  });

  const farinha = ing('Farinha de trigo', 1, 'kg', 5.5);
  const acucar = ing('Açúcar refinado', 1, 'kg', 4.8);
  const chocolate = ing('Chocolate em pó 50%', 200, 'g', 12);
  const ovos = ing('Ovos', 12, 'un', 11);
  const leite = ing('Leite integral', 1, 'l', 5.5);
  const oleo = ing('Óleo de soja', 900, 'ml', 7.5);
  const fermento = ing('Fermento em pó', 100, 'g', 6);
  const leiteCond = ing('Leite condensado', 395, 'g', 7.5);
  const cremeLeite = ing('Creme de leite', 200, 'g', 3.8);
  const ingredientes = [farinha, acucar, chocolate, ovos, leite, oleo, fermento, leiteCond, cremeLeite];

  const bolo: Produto = {
    id: novoId(),
    nome: 'Bolo de chocolate com brigadeiro',
    descricao: 'Bolo fofinho de chocolate com cobertura cremosa de brigadeiro.',
    rendimento: 12,
    itens: [
      { ingredienteId: farinha.id, quantidade: 300, unidade: 'g' },
      { ingredienteId: acucar.id, quantidade: 250, unidade: 'g' },
      { ingredienteId: chocolate.id, quantidade: 80, unidade: 'g' },
      { ingredienteId: ovos.id, quantidade: 3, unidade: 'un' },
      { ingredienteId: leite.id, quantidade: 1, unidade: 'xic' },
      { ingredienteId: oleo.id, quantidade: 100, unidade: 'ml' },
      { ingredienteId: fermento.id, quantidade: 15, unidade: 'g' },
      { ingredienteId: leiteCond.id, quantidade: 395, unidade: 'g' },
      { ingredienteId: cremeLeite.id, quantidade: 200, unidade: 'g' },
    ],
    outrosCustos: 6,
    margem: 40,
    precoVenda: 9,
    criadoEm: agora,
  };

  const lancamentos: Lancamento[] = [
    { id: novoId(), tipo: 'entrada', descricao: 'Venda: fatias de bolo', valor: 108, categoria: 'Vendas', data: isoDiasAtras(2), produtoId: bolo.id, quantidade: 12 },
    { id: novoId(), tipo: 'saida', descricao: 'Compra de ingredientes', valor: 64.3, categoria: 'Ingredientes', data: isoDiasAtras(3) },
    { id: novoId(), tipo: 'saida', descricao: 'Embalagens e caixas', valor: 22, categoria: 'Embalagens', data: isoDiasAtras(4) },
    { id: novoId(), tipo: 'entrada', descricao: 'Encomenda de aniversário', valor: 85, categoria: 'Vendas', data: isoDiasAtras(6) },
  ];

  await writeJSON(collectionKey(userId, 'ingredientes'), ingredientes);
  await writeJSON(collectionKey(userId, 'produtos'), [bolo]);
  await writeJSON(collectionKey(userId, 'lancamentos'), lancamentos);
}
