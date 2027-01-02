# Cópias de segurança e restauro

Estado: **preparado, por ativar**. Nada corre até configurares os segredos abaixo. Este documento não certifica o que existe hoje na tua base de produção.

## Duas camadas

1. **Do fornecedor da base de dados (Neon ou outro).** Confirma no painel o plano, a janela de recuperação a um ponto no tempo (PITR) e quem pode restaurar. Esta camada protege contra erros recentes (um `DELETE` errado há 2 horas). Não sei o que o teu plano atual inclui.
2. **Cópia independente (este repositório).** `.github/workflows/db-backup.yml` faz um `pg_dump` diário às 03:30 UTC, cifra com AES-256 e envia para um bucket privado. Protege contra perda da conta ou do projeto no fornecedor.

## O que tens de configurar

Bucket novo e **privado** no Cloudflare R2 (nunca o bucket público das imagens), com regra de ciclo de vida para apagar objetos com mais de 30 dias. Depois, em GitHub > Settings > Environments > Production > Secrets:

| Segredo | Valor |
| --- | --- |
| `BACKUP_DATABASE_URL` | URL de ligação, de preferência de um utilizador só de leitura |
| `BACKUP_PASSPHRASE` | frase longa aleatória. Guarda-a também num gestor de palavras-passe: sem ela as cópias não abrem |
| `BACKUP_R2_ENDPOINT` | `https://<id>.r2.cloudflarestorage.com` |
| `BACKUP_R2_BUCKET` | nome do bucket privado |
| `BACKUP_R2_ACCESS_KEY_ID`, `BACKUP_R2_SECRET_ACCESS_KEY` | chave R2 limitada a esse bucket |

Corre o workflow à mão (Actions > DB backup > Run workflow) e confirma que aparece um ficheiro em `db/AAAA/MM/`.

## Restauro (testar, não só ter cópias)

Ao domingo o workflow restaura a cópia mais recente numa base PostgreSQL descartável e falha se o resultado não tiver tabelas. Para o fazer à mão:

```bash
aws s3 cp s3://<bucket>/db/2026/12/jogabola-<data>.dump.gpg . --endpoint-url <endpoint>
createdb jogabola_restore
RESTORE_DATABASE_URL=postgresql://localhost:5432/jogabola_restore \
BACKUP_PASSPHRASE=... scripts/db-restore-check.sh jogabola-<data>.dump.gpg
```

O script recusa destinos que não sejam `localhost`, `127.0.0.1` ou `postgres`, para ninguém restaurar por cima da produção por engano. Para recuperar produção a sério, restaura primeiro para uma base nova no fornecedor, valida e só depois muda o `DATABASE_URL`.

## Limites conhecidos

- RPO até 24 h na cópia independente (mais curto se o PITR do fornecedor estiver ativo).
- Os ficheiros no R2 (comprovativos, fotografias) não estão incluídos. Ativa o versionamento ou replicação no bucket se o histórico de comprovativos for importante.
- As cópias contêm dados pessoais. Têm de constar na política de privacidade, com prazo de 30 dias, e o pedido de apagamento de um utilizador só desaparece das cópias quando elas expiram.
- Validado em local com PostgreSQL 16: dump, cifra, restauro e recusa de destino remoto. O workflow em si só se valida no GitHub.
