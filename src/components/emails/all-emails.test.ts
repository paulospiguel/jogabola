import { render } from "@react-email/components";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { APP_URL } from "./base/email-layout";
import { EMAILS } from "./registry";
import { RosterMessageEmail } from "./roster-message-email";

vi.setConfig({ testTimeout: 30_000 });

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe("transactional e-mails", () => {
  for (const [name, Email] of Object.entries(EMAILS)) {
    it(`${name} renders with the Arena brand and no emoji`, async () => {
      const html = await render(React.createElement(Email, Email.PreviewProps));
      expect(html).toContain(`${APP_URL}/email/logo-white.png`);
      expect(html).toContain("#04114A");
      expect(html).not.toMatch(EMOJI);
      // Legacy dark neon palette must be gone.
      expect(html.toLowerCase()).not.toContain("#7cff4f");
      expect(html).not.toContain("display:flex");
    });
  }

  it("renders the roster message without injecting HTML", async () => {
    const html = await render(
      React.createElement(RosterMessageEmail, {
        name: "Rui",
        subject: "Olá",
        message: "<script>alert(1)</script>\nlinha dois",
      }),
    );
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });
});
