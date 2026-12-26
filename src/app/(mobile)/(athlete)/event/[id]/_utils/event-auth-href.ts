interface EventAuthOptions {
  eventId: number;
  eventSlug?: string | null;
  mode?: "login" | "register";
  email?: string;
}

/** Only carry the invitation path, never a guest token or payment query. */
export function eventAuthHref({
  eventId,
  eventSlug,
  mode = "login",
  email,
}: EventAuthOptions) {
  const segment =
    eventSlug && /^[a-z0-9_-]+$/i.test(eventSlug) ? eventSlug : eventId;
  const params = new URLSearchParams({ next: `/event/${segment}` });
  if (mode === "register") {
    params.set("mode", mode);
    if (email) params.set("email", email);
  }
  return `/auth?${params}`;
}
