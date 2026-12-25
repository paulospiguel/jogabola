import {
  APP_URL,
  CardBody,
  CardFooter,
  EmailLayout,
  Notice,
  Paragraph,
  PrimaryButton,
  Strong,
} from "./base/email-layout";

export type TransferOutcome = "accepted" | "declined" | "expired";

interface TransferResolvedEmailProps {
  kind: "team" | "club";
  /** Team or club name. */
  entityName: string;
  /** The person who received the transfer request. */
  recipientName: string;
  outcome: TransferOutcome;
}

const COPY: Record<
  TransferOutcome,
  { kicker: string; badge: "success" | "danger" | "warning" }
> = {
  accepted: { kicker: "Transferência concluída", badge: "success" },
  declined: { kicker: "Transferência recusada", badge: "danger" },
  expired: { kicker: "Transferência expirada", badge: "warning" },
};

/** Sent to the original owner once a transfer request is resolved. */
export function TransferResolvedEmail({
  kind,
  entityName,
  recipientName,
  outcome,
}: TransferResolvedEmailProps) {
  const noun = kind === "team" ? "equipa" : "clube";
  const { kicker, badge } = COPY[outcome];

  const headline = {
    accepted: `${recipientName} aceitou a ${noun}`,
    declined: `${recipientName} recusou a ${noun}`,
    expired: `O pedido a ${recipientName} expirou`,
  }[outcome];

  return (
    <EmailLayout
      preview={`${kicker} — ${entityName}`}
      hero={{
        kicker,
        title: headline,
        subtitle: entityName,
        badge,
      }}
    >
      <CardBody>
        {outcome === "accepted" ? (
          <>
            <Paragraph>
              <Strong>{recipientName}</Strong> é agora o responsável pelo {noun}{" "}
              <Strong>{entityName}</Strong>.
            </Paragraph>
            <Notice tone="success" title="Nada mais a fazer">
              A tua conta mantém o histórico do {noun} registado até aqui.
            </Notice>
          </>
        ) : (
          <>
            <Paragraph>
              {outcome === "declined"
                ? `${recipientName} recusou o pedido de transferência d`
                : "O pedido de transferência d"}
              {kind === "team" ? "a equipa" : "o clube"}{" "}
              <Strong>{entityName}</Strong>
              {outcome === "declined"
                ? "."
                : " não foi respondido a tempo e deixou de ser válido."}
            </Paragraph>
            <Notice tone="info" title={`O ${noun} continua contigo`}>
              Nada mudou. Podes iniciar um novo pedido quando quiseres.
            </Notice>
          </>
        )}
        <PrimaryButton href={`${APP_URL}/arena`} label="Abrir a Arena" />
      </CardBody>
      <CardFooter>
        Recebeste este e-mail porque iniciaste o pedido de transferência.
      </CardFooter>
    </EmailLayout>
  );
}

TransferResolvedEmail.PreviewProps = {
  kind: "team",
  entityName: "Os Leões da Tapada",
  recipientName: "Maria Costa",
  outcome: "accepted",
} satisfies TransferResolvedEmailProps;

export default TransferResolvedEmail;
