# Roteiro de apresentação — 8 a 12 minutos

**Antes de começar:** instalar Expo Go compatível com SDK 58, executar `npm install`, `npx expo start`, abrir o app no smartphone e ensaiar com a rede que será usada na sala. Usar espelhamento do celular (scrcpy, AirPlay ou transmissão de tela). Ter uma foto ou bolo real disponível para a câmera/galeria.

| Tempo | Ação no smartphone | Critério demonstrado |
|---|---|---|
| 0:00–1:30 | Mostrar login. Tentar campos vazios, e-mail incorreto e senha errada; tocar em **Entrar como demonstração**. | Validação, feedback, autenticação |
| 1:30–2:30 | Mostrar Início: vendas, despesas, saldo e ranking de lucro. | Dashboard, dados persistidos e estado global |
| 2:30–4:30 | Em Ingredientes, criar **Baunilha** com preço e quantidade; buscar, editar preço, e depois excluir o ingrediente criado (sem usá-lo em receita). | CRUD completo e FlatList |
| 4:30–6:30 | Em Catálogo, criar um produto com nome, foto da **câmera ou galeria**, ingredientes existentes, rendimento e margem. Visualizar o detalhe e o preço sugerido; editar descrição. | CRUD de produtos, cálculo e recurso nativo |
| 6:30–7:30 | Registrar uma venda do produto, conferir valor e filtro no Financeiro; editar lançamento; excluir um lançamento de teste. | CRUD financeiro, SectionList e cálculos |
| 7:30–8:30 | Fechar o aplicativo de verdade e reabri-lo (se necessário reiniciar Expo Go, mas manter armazenamento). Conferir que ainda está logado e que os novos dados permanecem. | Sessão persistente e dados persistentes |
| 8:30–9:15 | Perfil → **Sair da conta**, confirmar. Mostrar que só login/cadastro estão acessíveis. | Logout e rotas protegidas |
| 9:15–10:30 | No computador, mostrar GitHub público, commits, `src/app`, `contexts`, `hooks/useCollection`, `services` e README com prints reais. | Arquitetura, organização, GitHub |

## Explicação técnica breve

"Escolhemos Expo Router porque ele combina abas para as funções principais com navegação em pilha para detalhes e formulários. AuthContext mantém a identidade e é responsável pela persistência da sessão. DataContext fornece os produtos, ingredientes e lançamentos para as telas. useCollection padroniza criar, ler, atualizar e remover e captura estados de carregamento e erro. O modo local usa AsyncStorage para dados e SecureStore para a sessão; há integração Supabase opcional. A câmera e a galeria são acessadas por expo-image-picker e as fotos do modo local são copiadas para o diretório de documentos do app."

## Desafios técnicos que podem ser citados

- Bloqueio de rotas para usuários deslogados e restauração assíncrona de sessão ao abrir.
- Conversão de unidades de receita e diferença entre margem sobre preço e margem sobre custo.
- Persistência das fotos fora do cache temporário; permissão de câmera/galeria.
- Separação entre os serviços de persistência e os componentes de interface.

**Não afirme ter usado um backend na apresentação se estiver executando sem o Supabase.** O modo local atende à alternativa de armazenamento local prevista nas instruções.
