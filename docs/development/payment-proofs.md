# Armazenamento de comprovativos

Os comprovativos novos são enviados pela Server Action, com um limite de 2 MB
e validação da assinatura do ficheiro recebido. O PostgreSQL conserva a
referência interna e a decisão sobre o pagamento. O acesso ao ficheiro exige
a sessão do atleta, a sessão de convidado da reserva ou a permissão
`payments.manage` na equipa. Cada acesso autorizado gera uma ligação R2 que
expira em 60 segundos.

## Configuração do R2

1. Cria o bucket `R2_PRIVATE_PROOFS_BUCKET_NAME` separado do bucket definido em
   `R2_BUCKET_NAME`. Deixa desativados o URL de desenvolvimento `r2.dev` e
   os domínios públicos no bucket privado.
2. Dá às credenciais R2 usadas pela aplicação acesso de leitura e escrita aos
   dois buckets necessários. Configura o bucket privado em cada ambiente antes
   de disponibilizar o envio de comprovativos.
3. No bucket privado, configura uma regra de ciclo de vida para apagar
   objetos do prefixo `payment-proofs/` após 90 dias. O limite de acesso na
   aplicação usa a data do comprovativo, mesmo durante o intervalo até à
   remoção física pelo R2. Se o prazo mudar, ajusta a regra e
   `PAYMENT_PROOF_RETENTION_DAYS` na mesma publicação.

[Documentação de buckets públicos do R2](https://developers.cloudflare.com/r2/buckets/public-buckets/)
· [Documentação de retenção do R2](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

## Objetos anteriores à separação

A mudança de código não revoga URLs já publicados. Na janela de publicação,
suspende temporariamente novos uploads de comprovativos na versão anterior.
Inventaria somente a pasta `payment-proofs/` do bucket público. Copia para o
bucket privado os objetos ainda no período de retenção com a mesma chave.
Verifica a assinatura de cada ficheiro, conserva o tipo de conteúdo validado
e aplica `Cache-Control: private, no-store`. Usa `Content-Disposition:
attachment` em PDFs. Confirma a contagem, os tamanhos e a abertura de uma
amostra autorizada.
A aplicação lê as referências antigas pelo bucket privado, sem reescrever
os registos de cobrança.

Depois de verificar a cópia e o acesso com sessão, remove as cópias públicas
dessa pasta, incluindo as expiradas e as que não têm referência útil.
Invalida em seguida essas URLs no CDN, se existir cache. Confirma que as
ligações antigas recusam acesso e que avatares, logótipos e imagens de eventos
continuam disponíveis. Mantém o bucket privado e as regras de retenção em
caso de recuo da aplicação.
