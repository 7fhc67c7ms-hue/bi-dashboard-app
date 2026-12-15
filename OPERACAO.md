# Guia de operação do BI Produção

## 1. Entrar no sistema

Abra a aplicação e inicie sessão. O dashboard mostra apenas os dados associados à sua conta. A sidebar permite regressar à visão geral, abrir a gestão de registros e consultar o histórico de importações.

## 2. Importar um PDF

Na visão geral, selecione **Importar PDF**. Arraste um romaneio para a área tracejada ou clique para escolher o ficheiro. O sistema aceita PDF até 15 MB. Informe o ano do documento; quando a IA encontrar um ano claro no próprio PDF, ele será usado por registro e o ano informado funcionará como fallback.

Clique em **Importar PDF** e aguarde. A IA interpreta as colunas ROMANEIO, OBS, CLIENTE, TIPO DE PLACA, QTD e MÊS, incluindo cabeçalhos equivalentes e números no padrão brasileiro. O ficheiro é guardado no armazenamento seguro e o hash evita que o mesmo PDF seja importado duas vezes.

Quando o documento contiver informação individual, a importação também separa automaticamente cada romaneio e guarda o destinatário, a data de envio, a lista de falecidos, o tipo/medida da placa, a data de cadastro e o prazo encontrado. Os registos individuais ficam associados ao romaneio e ao cliente sem substituir os dados agregados legados.

## 3. Interpretar o resultado

A mensagem de conclusão informa quantos registros foram inseridos, quantas linhas foram rejeitadas e quantos romaneios duplicados foram evitados. Uma linha pode ser rejeitada quando falta cliente, modelo, mês válido ou quantidade positiva. Use o histórico de importações para consultar o resultado mais tarde.

## 4. Rever e corrigir registros

Abra **Gerir registros**. A tabela mostra romaneio, cliente, modelo, quantidade e mês/ano. Use o ícone de edição para corrigir um lançamento. Use **Novo registro** para inserir uma produção que não veio do PDF. A eliminação pede confirmação e afeta somente um registro da sua conta.

## 5. Filtrar o painel

O seletor de meses aceita um ou vários meses. Os filtros adicionais permitem escolher cliente, tipo de placa e segmento: todos, clientes comuns ou clientes de obras. A regra de obras é simples: o nome do cliente contém “OBRAS”. Os KPIs, rankings, gráficos, tabela e exportações acompanham os filtros ativos.

## 6. Ler os indicadores

Os KPIs exibem produção total, pedidos, média por pedido e produto estrela. As métricas avançadas mostram clientes ativos, diversidade do mix, concentração dos cinco maiores clientes, evolução mensal e qualidade agregada das importações. Uma concentração elevada indica dependência comercial e deve ser acompanhada como risco.

## 7. Analisar clientes, romaneios e prazos

Abra **Clientes, romaneios e prazos** para consultar as duas perspectivas do dashboard. Em **Desempenho por cliente**, selecione qualquer cliente para ver o último envio, o histórico de romaneios, a quantidade de placas, os falecidos identificados e o tempo entre cadastro e envio. A média do romaneio considera apenas os registos individuais efetivamente relacionados com aquele envio; a data de importação do PDF não entra nos cálculos.

Em **Acompanhamento individual**, use os filtros de mês, ano e intervalo de datas, ou pesquise sem selecionar cliente para ver todos os falecidos. Cada linha mostra nome, cliente, data de cadastro, prazo, data limite, dias transcorridos, dias restantes, envio, romaneio e situação. O prazo é independente por falecido e começa na data de cadastro; outro romaneio do mesmo cliente não reinicia esse contador. Registos enviados, atrasados, próximos do vencimento e aguardando envio são apresentados separadamente.

Se o cliente da produção não coincidir com o destinatário do romaneio, o sistema assinala uma divergência para conferência. Confirme a associação com base no nome, cliente e demais dados do documento antes de corrigir qualquer informação; a importação não atualiza automaticamente um cliente divergente.

## 8. Exportar

Use **Exportar CSV** para baixar os registros filtrados e abrir no Excel. Use **Relatório operacional** para baixar uma página HTML resumida com período, KPIs, produção por cliente e notas de concentração. O relatório pode ser impresso pelo navegador ou convertido em PDF localmente quando necessário.

## 9. Consultar mercado

A secção **Inteligência de mercado** resume sinais observados em fornecedores públicos: variedade de formatos, memorial digital, programas de revenda, atendimento por WhatsApp, envio nacional e pressão de marketplaces. As fontes e limitações estão detalhadas em `market_analysis.md`.

## Boas práticas

Importe um PDF por vez, confirme o ano e revise linhas rejeitadas antes de usar o total para decisões. Não carregue documentos além do necessário. Se uma importação falhar, consulte o histórico e tente novamente apenas depois de verificar o ficheiro. Para análises comerciais mais profundas, mantenha preço, custo, canal, prazo prometido, prazo realizado e retrabalho junto do pedido; quantidade sozinha não mede margem.
