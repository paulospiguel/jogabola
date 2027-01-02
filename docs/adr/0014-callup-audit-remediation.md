# 14. Ciclo da convocatória e acesso aos dados

23 de dezembro de 2026 · Aceite para as correções da auditoria da plataforma

## Convocatórias e presenças

- Quem gere convocatórias revê a seleção antes de enviar. A convocação cria o aviso na aplicação e coloca o email numa fila Postgres. O cron existente pode repetir tentativas com a mesma chave de entrega. Os botões no email abrem a resposta escolhida para confirmação com a conta destinatária. Abrir o endereço por si só não altera a presença.
- Quem gere presenças ou comunicações pode rever e enviar um lembrete de texto fixo aos atletas pendentes. Cada destinatário recebe no máximo um lembrete por convocatória. O Dono e o staff autorizado veem as respostas.
- Guardar a pessoa que registou cada resposta e o instante da alteração. Distinguir resposta do atleta, convidado, registo do staff e promoção automática. Um registo histórico de autor desconhecido mantém essa condição.
- Promover a primeira inscrição elegível na fila quando houver uma vaga. Confirmar a promoção e a respetiva dívida na mesma transação.
- O fecho da convocatória distingue presença física, intenção de comparecer e ausência de informação. Resultado e marcadores pertencem à convocatória. O jogo competitivo associado continua a ter o seu próprio ciclo de vida.

## Cobranças e multas

- Uma vaga confirmada num evento com preço positivo cria uma dívida com o montante e a moeda da convocatória. O sinal de pagamento obrigatório indica adiantamento. Um evento com confirmações ou registo financeiro mantém o seu preço quando as outras informações são editadas. Escolher como pagar e declarar envio são ações distintas. As transições são validadas na escrita. Reembolsos, créditos e dados de revisão mantêm o histórico.
- As multas por cancelamento ficam desligadas em cada equipa até o Dono definir um valor. O valor inicial é zero. Treinos e jogos gratuitos ficam isentos. A multa só afeta elegibilidade na equipa de origem e o Dono pode perdoá-la. Os débitos históricos ficam disponíveis para revisão, sem bloquear automaticamente a confirmação.
- Só uma pessoa autorizada a gerir cobranças ou a pagar uma reserva confirmada de um evento pago vê os destinos de pagamento. Os comprovativos novos ficam num bucket privado com acesso temporário após autorização. O prazo técnico para comprovativos é revisto com a política de privacidade antes de publicar.

## Acesso e sequência de entrega

- Endereços para convidados usam identificadores aleatórios. Depois de confirmar o endereço de email, a credencial da reserva fica em cookie protegido e pode ser recuperada por código. Os endereços numéricos históricos ficam disponíveis a quem tenha acesso registado à convocatória.
- Entrar no plantel ou no staff por email exige aceitação pelo destinatário. Sair do plantel preserva presenças, resultados e histórico financeiro. A divulgação da data de nascimento fica limitada ao titular da conta.
- Quem tem `roster.manage` pode convidar para o Plantel. Só o Dono convida diretamente para Staff, como extensão do ADR 0006. O destinatário aceita com a conta de email verificado que consta do convite. Aceitar para Staff aplica as permissões base do cargo e só cria lugar no Plantel quando o convite inclui essa opção. A aceitação confirma novamente que a Equipa está ativa, que o emissor ainda pode conceder o acesso e que existe capacidade no Plantel quando aplicável. O convite expira após sete dias e cada aceitação fica registada. Um convite com opção de jogar reserva uma vaga até à aceitação ou expiração. Convites para o mesmo email na mesma equipa reservam uma única vaga, contando os registos de plantel existentes.
- O convite deixa de guardar nome e endereço depois da aceitação. O cron de lembretes limpa estes dados nos convites expirados por aceitar, preservando o registo das aceitações.
- Priorizar fecho do ciclo, fiabilidade e medição de equipas ativas. O Secretário permanece em desenvolvimento até um piloto. A lista de espera guarda o plano pretendido. A definição comercial de novos benefícios e a cobrança aguardam decisão própria.
