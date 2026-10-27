# BI Produção · Fotoporcelanas

Aplicação full-stack para analisar a produção de fotoporcelanas e placas memoriais. O projeto inclui painel de BI, importação de romaneios em PDF, filtros e relatórios, gestão operacional e cliente desktop Electron.

## Funcionalidades

- Dashboard e análises de produção por período, cliente, categoria e modelo, com rankings, comparações, evolução e exportações.
- Importação de PDFs com extração assistida por IA, deduplicação, histórico e gestão de registos.
- Operações industriais: stock e movimentos, custos, cadastros mestres, fichas técnicas, ordens de produção, compras/recebimentos, qualidade, manutenção, financeiro e vendas.
- Auditoria de operações, assistente do BI, mapa/cobertura de clientes e modo claro/escuro.
- Autenticação OAuth da plataforma Manus, API Express/tRPC, MySQL via Drizzle e cliente Windows com Electron.

## Stack e estrutura

- `client/`: aplicação React, interface e páginas.
- `server/`: API Express/tRPC, autenticação, consultas, processamento de PDFs e análises.
- `shared/`: tipos, contratos e utilitários comuns.
- `drizzle/`: schema e migrações MySQL.
- `desktop/`: cliente Electron e configuração do endereço do dashboard.
- `docs/`: requisitos, handoff e procedimentos específicos.

## Requisitos

- Node.js 22 LTS (ou uma versão compatível com Vite 7/Electron 38).
- pnpm 10.4.1, conforme `packageManager` no `package.json`.
- Base de dados MySQL para persistência.
- Credenciais/configuração OAuth da aplicação Manus para o login e a configuração da sessão.
- Credenciais do serviço Manus Forge para extração de PDFs e recursos de IA. Sem elas, as funções que dependem do Forge não ficam disponíveis.

## Instalação e execução local

```bash
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
cp .env.example .env
```

Edite `.env` com valores próprios de desenvolvimento. Não reutilize a base de dados de produção: migrações e testes com escrita podem afetar os dados dessa base. Consulte o responsável pela plataforma para obter as configurações OAuth, Forge e MySQL; não grave segredos no Git.

Inicie o servidor de desenvolvimento:

```bash
pnpm dev
```

O servidor seleciona `PORT` ou usa `3000` por omissão. O frontend e a API são servidos pelo mesmo processo de desenvolvimento.

## Configuração

As variáveis aceites pelo servidor estão listadas em `.env.example`:

- `DATABASE_URL`: ligação MySQL utilizada pelo Drizzle.
- `VITE_APP_ID` e `OAUTH_SERVER_URL`: identificação da aplicação e endpoint do fluxo OAuth Manus.
- `JWT_SECRET`: segredo usado para assinar a sessão. Gere um valor forte e exclusivo por ambiente.
- `OWNER_OPEN_ID`: identificador Manus a quem a aplicação atribui o papel de administrador.
- `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY`: API Manus Forge usada por funções de IA e armazenamento.
- `PORT`: porta HTTP opcional.

O ficheiro de exemplo contém apenas marcadores; não contém credenciais funcionais. Os registos operacionais residem na base de dados, não no repositório.

## Verificações e compilação

```bash
pnpm check
pnpm test
pnpm build
```

`pnpm build` compila o frontend para `dist/public` e o servidor para `dist/index.js`. Para executar a versão compilada, configure o ambiente de produção e corra:

```bash
NODE_ENV=production pnpm start
```

A integração contínua em `.github/workflows/ci.yml` instala dependências a partir do lockfile e executa verificação de tipos, testes e build em cada push e pull request para `main`.

## Base de dados

O schema está em `drizzle/schema.ts` e as migrações versionadas em `drizzle/`. A aplicação requer uma base MySQL compatível com esse schema. `pnpm db:push` gera e aplica migrações; execute-o apenas contra uma base de desenvolvimento autorizada, depois de rever a migração gerada. **Não** o execute contra produção sem aprovação, cópia de segurança e plano de migração.

## Cliente Windows e publicação

O cliente Electron usa `desktop/dashboard-config.json` para conhecer o dashboard e o portal OAuth. Não embuta endereços temporários de preview num instalador distribuído. Confirme primeiro a URL pública definitiva e siga `docs/PUBLICATION-HANDOFF.md` e `docs/RELEASE-CHECKLIST.md`.

Os executáveis `.exe` são artefactos de release, não código-fonte; mantenha-os fora do Git e publique-os como artefactos/releases quando necessário. O ZIP fornecido continha instaladores grandes, que não foram adicionados ao repositório.

## Instalar como aplicação (PWA)

O endereço HTTPS oficial verificado é **https://bidashweb-wamckvfr.manus.space/dashboard**; use exatamente este endereço no PC e no iPhone. O site serve o Web App Manifest, os ícones e o service worker necessários à instalação. No Windows, abra-o no Chrome ou Edge, inicie sessão e escolha **Instalar BI Produção** no ícone de instalação da barra de endereço ou no menu do navegador (**Instalar esta página como aplicação**). A aplicação aparecerá no menu Iniciar e poderá ser afixada na barra de tarefas.

No iPhone, abra o mesmo endereço no **Safari**, inicie sessão, toque em **Partilhar** e escolha **Adicionar ao ecrã principal**. Se a opção **Abrir como aplicação web** aparecer, ative-a e toque em **Adicionar**. Abra depois o ícone BI Produção no ecrã principal. A primeira autenticação poderá ter de ser feita dentro da aplicação instalada.

No PC e no iPhone, use o mesmo endereço e a mesma conta: os dados são lidos e gravados no servidor/base de dados existente e ficam partilhados quando há ligação à Internet. A PWA não mantém uma fila de alterações offline; produção, consultas e gravações exigem ligação à Internet. O service worker não guarda respostas da API nem dados de clientes em cache.

## Segurança

- Nunca faça commit de `.env`, tokens, chaves, credenciais de banco ou dados de clientes.
- Use segredos distintos e com privilégios mínimos em desenvolvimento e produção.
- Confirme autorização e backup antes de qualquer migração que escreva numa base partilhada.
- O sistema usa autenticação Manus; um clone local precisa das respetivas credenciais e configuração para que o login funcione.
