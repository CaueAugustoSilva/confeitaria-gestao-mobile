# Checklist de validação no smartphone — preencher antes da entrega

## Autenticação e rotas

- [ ] Login com e-mail vazio mostra erro.
- [ ] Login com senha vazia mostra erro.
- [ ] Login com formato inválido de e-mail mostra erro.
- [ ] E-mail correto + senha errada mostra credenciais inválidas.
- [ ] Login demo abre as abas.
- [ ] Cadastro local funciona com conta nova, senha confirmada.
- [ ] Fechar e abrir mantém sessão.
- [ ] Logout volta ao login e protege as rotas internas.

## CRUD e persistência

- [ ] Criar, visualizar, atualizar e excluir ingrediente de teste.
- [ ] Criar, visualizar, atualizar e excluir produto de teste.
- [ ] Criar, visualizar, atualizar e excluir lançamento de teste.
- [ ] Fechar e reabrir o app preserva os registros adicionados e as exclusões.
- [ ] Não é permitido excluir ingrediente que esteja em uma receita.
- [ ] Busca do catálogo e dos ingredientes retorna resultados corretos.
- [ ] Atualização de valores referenciais não sobrescreve preços marcados como manuais.

## Expo e UI/UX

- [ ] Abrir câmera, dar permissão, tirar foto e ver a imagem na receita.
- [ ] Abrir galeria, escolher foto e salvar.
- [ ] A foto continua aparecendo após reabrir o app.
- [ ] Cancelar galeria/câmera não quebra o formulário.
- [ ] Rolagem dos campos funciona com teclado aberto no smartphone.
- [ ] A barra de abas e os botões não são cortados por notch/barra do sistema.
- [ ] Indicadores de carregamento aparecem em operações assíncronas.
- [ ] Falhas são mostradas ao usuário de forma compreensível.

## Repositório e apresentação

- [ ] `npm install` concluído sem erros no computador da apresentação.
- [ ] `npm test` passou.
- [ ] `npx tsc --noEmit` passou.
- [ ] App foi testado em **smartphone real** com Expo Go compatível.
- [ ] Prints **reais** adicionados em `docs/screenshots/` e exibidos no README.
- [ ] Repositório é público e o link foi enviado antes de apresentar.
- [ ] Histórico de commits preservado e incrementado com capturas reais.
- [ ] Ensaio do roteiro de 8 a 12 minutos foi realizado.
