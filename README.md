# Confeitaria Gestão

**Aplicativo mobile autoral de precificação e gestão de uma confeitaria.** Criado com **React Native, Expo SDK 58 e TypeScript**, permite calcular custos de receitas, sugerir preços de venda e acompanhar vendas e despesas.

## 1. Problema e proposta

Confeiteiros que precificam bolos sem considerar rendimento, ingredientes e custos indiretos podem vender com margem inadequada. O app organiza receitas, transforma medidas (g/kg, ml/L, xícaras, colheres e unidades), calcula o custo por fatia e sugere um valor de venda com margem definida. Há um módulo de fluxo financeiro para receitas (vendas) e despesas (compras e contas).

**Funcionalidades:** login e cadastro, painel inicial com indicadores, catálogo de produtos, fotografia com câmera/galeria, cadastro de ingredientes, montagem da receita, cálculo de custo por ingrediente, simulação de margem e preço, registro de vendas e despesas, edição e exclusão de registros e tela de perfil com logout.

## 2. Início rápido no smartphone (sem Supabase)

**Pré-requisitos:** Node.js 22 ou outra versão compatível com Expo SDK 58, npm, celular Android/iOS e **Expo Go compatível com SDK 58**. Celular e computador devem estar na mesma rede para usar a conexão LAN; alternativamente, use o túnel.

```bash
npm install
npx expo start
```

1. Abra o **Expo Go atualizado** no smartphone e escaneie o QR code exibido no terminal. No iPhone, a leitura pode ser feita pela câmera do sistema.
2. Na primeira execução, a conta de demonstração é criada e suas receitas de exemplo são salvas **neste aparelho**.
3. Entre com as credenciais da tabela abaixo ou toque em **Entrar como demonstração**.
4. Em redes restritas, pare o servidor e tente `npx expo start --tunnel` (pode exigir baixar a dependência de túnel).

### Credenciais para avaliação

| Campo | Valor |
|---|---|
| E-mail | `demo@confeitaria.com` |
| Senha | `123456` |

**Teste de erro:** use `demo@confeitaria.com` e uma senha diferente; o login deve exibir **E-mail ou senha incorretos.** Campos em branco ou e-mail mal formatado também são validados. As credenciais são apenas para a **demonstração educacional**, não para contas reais.

### Onde os dados ficam salvos?

**Modo local (padrão, nenhuma variável de ambiente necessária):** dados em `AsyncStorage`, separados pelo ID de cada usuário; identidade da sessão em `expo-secure-store` no aparelho. Cadastro local salva *hash com salt* em vez da senha em texto puro. Fotos selecionadas são copiadas para a pasta persistente do app (`expo-file-system`), para não depender do cache temporário da câmera.

**Limitação importante:** é um login **local de demonstração**, não uma autenticação de segurança corporativa. Em um aparelho comprometido, armazenamento do app e hashes locais não substituem um backend de identidade com controles contra tentativas de força bruta. Desinstalar o app pode apagar dados e fotos locais. **Modo local e nuvem possuem conjuntos de dados independentes; ativar Supabase não migra automaticamente os dados locais.**

## 3. Rastreabilidade

| Exigência | Implementação e evidência prática |
|---|---|
| Login e validação | `src/app/login.tsx` e `src/utils/validation.ts`; campos vazios, formato de e-mail, credenciais inválidas e estado de carregamento |
| Cadastro de usuário | `src/app/cadastro.tsx`, `localAuthService.ts` (local) ou `cloudAuthService.ts` (Supabase) |
| Persistência de sessão | `AuthContext.tsx` + `storage.ts` (`expo-secure-store`), ou sessão do Supabase com AsyncStorage |
| Proteção de rotas | `Stack.Protected` em `src/app/_layout.tsx` + `Redirect` na área privada; logout em Perfil |
| Dois tipos de navegação | **Tabs** nas 5 telas principais e **Stack** para detalhes e formulários, via Expo Router |
| Pelo menos 4 telas | Login, Cadastro, Início, Catálogo, Ingredientes, Financeiro, Perfil + detalhes e formulários (mais de 4) |
| Estado global | `AuthContext` (usuário e ações de sessão); `DataContext` (3 coleções) |
| CRUD persistente completo | Produtos, Ingredientes e Lançamentos, via `useCollection.ts` + `AsyncStorage` local ou Supabase opcional |
| Estados assíncronos e erros | `ActivityIndicator`, estados de loading, `ErrorBanner`, validações, `try/catch`, feedback visual e tátil |
| Recurso nativo Expo | `expo-image-picker` (**câmera/galeria**) para fotografar produto; `expo-haptics` em operações |
| Lista performática | `FlatList` (Catálogo e Ingredientes), `SectionList` (Financeiro por mês) |
| Responsividade | `SafeAreaView`, `KeyboardAvoidingView`, `ScrollView`, Flexbox, limite de largura e teclado rolável |
| Documentação | Este README, esquema SQL opcional, testes automatizados e roteiro em `docs/ROTEIRO_APRESENTACAO.md` |

## 4. Tecnologia e arquitetura

- **Expo SDK 58**, **React Native 0.88**, **React 19**, **TypeScript**.
- **Expo Router:** Stack e Tabs em `src/app/` (roteamento por arquivos).
- **React Context + Hooks:** contexto de autenticação e dados, estados assíncronos.
- **AsyncStorage:** persistência de produtos, ingredientes e fluxo financeiro no modo local.
- **expo-secure-store:** sessão local persistente com armazenamento protegido.
- **expo-crypto:** hashing para contas locais educativas.
- **expo-image-picker / expo-file-system:** foto do celular e cópia persistente.
- **expo-haptics:** resposta tátil a ações.
- **Supabase (opcional):** Supabase Auth + PostgreSQL/RLS + Storage de fotos.

```text
confeitaria-gestao/
├── src/
│   ├── app/                  # Login, cadastro, área privada (Stack + Tabs)
│   ├── components/           # Botões, cartões, campos, modais, foto, alertas
│   ├── contexts/             # AuthContext e DataContext
│   ├── hooks/                # useCollection: CRUD e carregamento/erros
│   ├── services/             # Autenticação local/nuvem, persistência, preços, cálculos
│   ├── constants/            # Paleta de cores e espaçamentos
│   ├── types/                # Modelos de dados TypeScript
│   └── utils/                # Validação, medidas, formatação, navegação, feedback
├── assets/                   # Ícones e splash
├── docs/                     # Roteiro, checklist e espaço para prints reais
├── tests/                    # Testes puros de cálculo e validação
├── supabase/schema.sql       # Tabelas, RLS e bucket (uso opcional)
├── app.json                  # Identidade, permissões e plugins Expo
├── package.json
└── README.md
```

### Regra de negócio: precificação

- Custo do ingrediente = `(preço da embalagem / quantidade da embalagem na unidade-base) × quantidade utilizada na unidade-base`.
- Custo total = soma de ingredientes + embalagem/energia/mão de obra informadas em **Outros custos**.
- Custo por unidade = custo total / rendimento da receita.
- Preço sugerido por unidade = `custo por unidade / (1 − margem/100)`, arredondado para cima em R$ 0,10.
- O aplicativo impede salvar receitas com medidas incompatíveis (ex.: ingrediente comprado em `kg` medido em `ml`) e impede excluir um ingrediente que esteja em uma receita.
- **Preço de referência não significa cotação em tempo real:** os preços da tabela embutida são apenas estimativas e devem ser ajustados pelo vendedor. Uma API de preços pode ser adicionada separadamente.

## 5. Configuração opcional: Supabase

Para utilizar autenticação na nuvem e PostgreSQL, crie um projeto em [supabase.com](https://supabase.com), execute **`supabase/schema.sql`** no **SQL Editor**, configure autenticação por e-mail e crie na raiz um arquivo `.env` a partir de `.env.example`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=SUA-CHAVE-ANON-PUBLIC
```

Reinicie com `npx expo start -c`. As duas variáveis válidas ativam o backend na nuvem. Nunca use `service_role` no aplicativo. As políticas de **Row Level Security (RLS)** limitam registros ao usuário autenticado; confira essas regras no painel Supabase. Para que o cadastro abra uma sessão imediatamente, **desative a confirmação de e-mail** no projeto de demonstração ou implemente o fluxo de confirmação. A conta demo é criada no primeiro uso se a política do projeto permitir; no modo local ela já funciona sem essa dependência.

Opcional: a variável `EXPO_PUBLIC_PRICE_API_URL` permite `GET ?q=<ingrediente>` com objeto `{ "nome": "...", "quantidadeCompra": 1, "unidade": "kg", "preco": 5.5 }`. Sem API, o app utiliza referência offline; não apresenta referência offline como preço atualizado do mercado.

## 6. Testes e qualidade

```bash
npm test               # Testes de validação, números, datas, unidades e custo
npx tsc --noEmit        # Verificação de tipos após npm install
npx expo start -c       # Limpar cache se necessário
```
