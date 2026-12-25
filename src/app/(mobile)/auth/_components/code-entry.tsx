import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowRight, CircleAlert, Clock3, LockKeyhole } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { type UseFormReturn, useController } from "react-hook-form";
import { InputOTP, InputOTPSlot } from "@/components/ui/input-otp";
import { Loader } from "@/components/ui/loader";

interface CodeProps {
  email: string;
  form: UseFormReturn<{ code: string }>;
  busy: boolean;
  locked: boolean;
  cooldown: number;
  onChangeEmail: () => void;
  onSubmit: (data: { code: string }) => Promise<void>;
  onResend: () => Promise<void>;
}
export function CodeEntry({
  email,
  form,
  busy,
  locked,
  cooldown,
  onChangeEmail,
  onSubmit,
  onResend,
}: CodeProps) {
  const t = useTranslations("authPage");
  const copy = useTranslations("entry");
  const {
    field,
    fieldState: { error },
  } = useController({ control: form.control, name: "code" });
  const warning = useRef<HTMLParagraphElement>(null);
  const { setFocus } = form;
  useEffect(() => {
    if (busy) return;
    if (locked) warning.current?.focus();
    else setFocus("code", { shouldSelect: !!error });
  }, [busy, locked, setFocus, error]);

  const time =
    cooldown >= 60
      ? copy("minutes", {
          minutes: Math.floor(cooldown / 60),
          seconds: cooldown % 60,
        })
      : copy("seconds", { seconds: cooldown });
  return (
    <>
      <p id="code-recipient">
        {t("codeSentTo")} <strong>{email}</strong>
        <button
          className="press"
          type="button"
          disabled={busy}
          onClick={onChangeEmail}
        >
          {t("changeEmail")}
        </button>
      </p>
      <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label htmlFor="otp-code">{t("codeLabel")}</label>
        <InputOTP
          id="otp-code"
          containerClassName="entry-digits"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          pushPasswordManagerStrategy="none"
          pattern={REGEXP_ONLY_DIGITS}
          pasteTransformer={text => text.replace(/\D/g, "")}
          disabled={locked || busy}
          value={field.value}
          ref={field.ref}
          onBlur={field.onBlur}
          onChange={value => {
            if (error) form.clearErrors("code");
            field.onChange(value);
          }}
          aria-invalid={!!error}
          aria-describedby={
            error || locked ? "code-recipient code-error" : "code-recipient"
          }
        >
          {[0, 1, 2, 3, 4, 5].map(i => (
            <InputOTPSlot index={i} key={i} />
          ))}
        </InputOTP>
        {(error || locked) && (
          <p
            className="entry-error"
            id="code-error"
            tabIndex={-1}
            ref={warning}
            role={locked ? "timer" : "alert"}
          >
            <CircleAlert size={18} aria-hidden />
            {locked ? copy("locked", { time }) : error?.message}
          </p>
        )}
        <button
          type="submit"
          className="entry-primary press"
          disabled={busy || locked || field.value.length !== 6}
          aria-busy={form.formState.isSubmitting}
        >
          {t("validateCode")}
          {form.formState.isSubmitting ? (
            <Loader size="sm" />
          ) : (
            <ArrowRight size={20} aria-hidden />
          )}
        </button>
        <button
          className="entry-resend press"
          type="button"
          disabled={busy || cooldown > 0}
          onClick={onResend}
        >
          {locked && <LockKeyhole size={17} aria-hidden />}
          {cooldown ? copy("resend", { time }) : copy("again")}
        </button>
        {!locked && !error && (
          <p className="entry-valid">
            <Clock3 size={16} aria-hidden />
            {copy("valid")}
          </p>
        )}
      </form>
    </>
  );
}
