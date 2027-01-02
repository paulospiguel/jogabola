import { z } from "zod";

export function getLegalIdentity() {
  const clean = (value: string | undefined) => value?.trim() || null;
  const email = z
    .string()
    .email()
    .safeParse(clean(process.env.JOGABOLA_CONTROLLER_EMAIL));
  return {
    name: clean(process.env.JOGABOLA_CONTROLLER_NAME),
    email: email.success ? email.data : null,
    taxNumber: clean(process.env.JOGABOLA_CONTROLLER_TAX_NUMBER),
    address: clean(process.env.JOGABOLA_CONTROLLER_ADDRESS),
  };
}
