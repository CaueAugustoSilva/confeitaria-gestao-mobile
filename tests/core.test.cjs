/* Exercícios de regressão para cálculos e validações. Usa o compilador TypeScript
 * apenas para transpilação dos módulos puros; não precisa de simulador/Expo Go. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = function (mod, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const js = ts.transpileModule(source, {fileName: filename, compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  mod._compile(js, filename);
};
const { formatBRL, parseDecimal, brParaISO } = require('../src/utils/format.ts');
const { validarLogin, validarCadastro } = require('../src/utils/validation.ts');
const { custoDoItem, compativel, unidadesCompativeis } = require('../src/utils/units.ts');
const { calcularCusto, lucroPorUnidade, margemReal } = require('../src/services/costService.ts');

const farinha = {id:'farinha', nome:'Farinha', quantidadeCompra:1, unidade:'kg', preco:5.50, fonte:'manual', atualizadoEm:'2026-11-01T00:00:00Z'};

test('validação de login e cadastro não aceita campos inválidos', () => {
  assert.equal(validarLogin('emailerrado', '').email, 'E-mail inválido.');
  assert.ok(validarLogin('x@y.com', '').senha);
  assert.equal(Object.keys(validarLogin('x@y.com', '123456')).length, 0);
  assert.ok(validarCadastro('A','X','sem-email','123','a').confirmar);
});

test('formatação e valores monetários brasileiros', () => {
  assert.equal(formatBRL(-1234.5), '-R$ 1.234,50');
  assert.equal(parseDecimal('1.234,50'), 1234.50);
  assert.equal(parseDecimal('5,50'), 5.5);
  assert.equal(parseDecimal('-0,25'), -.25);
  assert.ok(Number.isNaN(parseDecimal('1,2,3')));
  assert.equal(brParaISO('31/02/2026'), null);
  assert.equal(brParaISO('01/12/2026'), '2026-12-01');
});

test('conversão de medidas e bloqueio de unidades incompatíveis', () => {
  assert.ok(compativel('kg','g'));
  assert.ok(!compativel('kg','ml'));
  assert.deepEqual(unidadesCompativeis('un'), ['un']);
  assert.equal(custoDoItem(farinha, 300, 'g'), 1.65);
  assert.equal(custoDoItem(farinha, 1, 'xic'), null);
});

test('cálculo da receita, preço com margem e lucro', () => {
  const receita = {itens:[{ingredienteId:'farinha', quantidade:300, unidade:'g'}], outrosCustos:2.35, rendimento:4, margem:40};
  const resumo = calcularCusto(receita, [farinha]);
  assert.equal(resumo.temProblemas, false);
  assert.equal(resumo.custoIngredientes, 1.65);
  assert.equal(resumo.custoTotal, 4);
  assert.equal(resumo.custoPorUnidade, 1);
  assert.equal(resumo.precoSugerido, 1.7);
  const prod = {...receita, id:'p1', nome:'Teste', descricao:'', criadoEm:'2026-01-01', precoVenda:2};
  assert.equal(lucroPorUnidade(prod, resumo),1);
  assert.equal(margemReal(prod, resumo),50);
  assert.equal(calcularCusto({...receita,itens:[{ingredienteId:'farinha',quantidade:1,unidade:'ml'}]},[farinha]).temProblemas,true);
});
