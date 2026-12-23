import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Contract test (QA-045 / N-07):
 * Every exported Server Action in a `"use server"` file under `src/actions/`
 * must enforce both an unconditional session check and resource/caller scope
 * verification, or be explicitly justified in `PUBLIC_OR_EXEMPT_ACTIONS`.
 */

const PROJECT_ROOT = resolve(__dirname, "../../..");
const ACTIONS_DIR = resolve(PROJECT_ROOT, "src/actions");

/**
 * Small, explicitly documented allowlist for genuinely public actions,
 * guest-token reservation actions, and temporary Onda 1 grandfather entries.
 */
const PUBLIC_OR_EXEMPT_ACTIONS: Record<string, string> = {
  // Genuinely public pre-auth / guest / marketing / preference actions:
  "auth-otp.actions.ts#requestAuthSignInOTP":
    "Public sign-in OTP request (rate-limited in Onda 1B, QA-002a).",
  "guest-rsvp.actions.ts#requestGuestOTP":
    "Public guest RSVP PIN request for open match sessions.",
  "guest-rsvp.actions.ts#verifyGuestOTP":
    "Public guest RSVP PIN verification (capacity check in Onda 1.5, QA-034).",
  "waitlist.actions.ts#joinWaitlist": "Public marketing waitlist signup.",
  "locale.actions.ts#setLocale": "Public UI locale cookie preference.",
  "notices.actions.ts#getEventNotices":
    "Requires a shared event key or an existing authorized relationship to the event.",
  "match-sessions.actions.ts#getEvent":
    "Requires a shared event key or an existing authorized relationship to the event.",
  "attendance.actions.ts#getMyEventWaitlistPosition":
    "Returns only the position of the authenticated caller or verified guest for that event.",
  "guest-rsvp.actions.ts#cancelGuestAttendance":
    "Requires the event-specific guest reservation cookie.",
  "team-payment-settings.actions.ts#getEventPaymentSettings":
    "Requires the payer or verified guest cookie for a confirmed paid reservation.",
  "payments/payment-queries.actions.ts#getMyPaymentForEvent":
    "Queries only the authenticated caller or the holder of this event's guest cookie.",
  "attendance.actions.ts#getPublicEventAvailability":
    "Public aggregate event counts and capacity (no PII); roster-only events require team/roster membership.",

  // Guest-token + authenticated reservation payment actions (authorized via canActOnReservation):
  "payments/payment-queries.actions.ts#getPaymentById":
    "Authorized for authenticated payer/payments.manage or an event-scoped guest cookie checked by canActOnReservation.",
  "payments/payment-lifecycle.actions.ts#createPayment":
    "Authorized via canActOnReservation(matchReservationId).",
  "payments/payment-proofs.actions.ts#submitPaymentProof":
    "Authorized via canActOnReservation(matchReservationId) and the request session.",
  "payments/payment-verification.actions.ts#verifyPaymentProof":
    "Authorized via canActOnReservation(matchReservationId) and the request session.",

  // Internal server-only helpers exported from `"use server"` modules (marked react-doctor ignore):
  "player-ratings.actions.ts#getRatingsForUsers":
    "Internal server helper called by balanceTeamsWithAI.",
};

interface ExportedAction {
  file: string;
  name: string;
  actionKey: string;
  selfSource: string;
  expandedSource: string;
}

interface LocalFunctionEntry {
  node: ts.Node;
  text: string;
}

function listServerActionFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listServerActionFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      const content = readFileSync(fullPath, "utf8");
      if (/^["']use server["'];?/m.test(content)) {
        files.push(fullPath);
      }
    }
  }
  return files.sort();
}

function hasExportModifier(node: ts.Node): boolean {
  if (!ts.canHaveModifiers(node)) return false;
  return (
    ts
      .getModifiers(node)
      ?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword) ?? false
  );
}

function collectSameFileCalls(
  node: ts.Node,
  localFunctions: Map<string, LocalFunctionEntry>,
  visited = new Set<string>(),
): string[] {
  const bodies: string[] = [];
  const visit = (current: ts.Node) => {
    if (ts.isCallExpression(current) && ts.isIdentifier(current.expression)) {
      const callee = current.expression.text;
      const entry = localFunctions.get(callee);
      if (entry && !visited.has(callee)) {
        visited.add(callee);
        bodies.push(entry.text);
        bodies.push(
          ...collectSameFileCalls(entry.node, localFunctions, visited),
        );
      }
    }
    ts.forEachChild(current, visit);
  };
  visit(node);
  return bodies;
}

function extractActionsFromFile(filePath: string): ExportedAction[] {
  const sourceText = readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
  );
  const relFile = relative(ACTIONS_DIR, filePath).replaceAll("\\", "/");

  const localFunctions = new Map<string, LocalFunctionEntry>();
  const exportedNodes: Array<{ name: string; node: ts.Node }> = [];

  for (const stmt of sourceFile.statements) {
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      const text = stmt.getText(sourceFile);
      localFunctions.set(stmt.name.text, { node: stmt, text });
      if (hasExportModifier(stmt)) {
        exportedNodes.push({ name: stmt.name.text, node: stmt });
      }
    } else if (ts.isVariableStatement(stmt)) {
      const isExported = hasExportModifier(stmt);
      for (const decl of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
        const text = decl.getText(sourceFile);
        localFunctions.set(decl.name.text, { node: decl, text });
        if (isExported) {
          exportedNodes.push({ name: decl.name.text, node: decl });
        }
      }
    }
  }

  return exportedNodes.map(({ name, node }) => {
    const selfText = node.getText(sourceFile);
    const helperTexts = collectSameFileCalls(node, localFunctions);
    return {
      file: relFile,
      name,
      actionKey: `${relFile}#${name}`,
      selfSource: selfText,
      expandedSource: [selfText, ...helperTexts].join("\n"),
    };
  });
}

function hasUnconditionalSessionCheck(source: string): boolean {
  if (/\bwithAuth(?:Action|Query)\s*\(/.test(source)) {
    return true;
  }

  const callsSession =
    /\bgetAuthUser\s*\(\s*\)/.test(source) ||
    /\bauth\.api\.getSession\s*\(/.test(source);
  if (!callsSession) return false;

  // Must explicitly guard against missing session (not only `if (authUser && ...)`).
  return /if\s*\(\s*!(?:authUser|user|userAuth|session|session\?\.user\?\.id)\b/.test(
    source,
  );
}

/**
 * Returns the identifier(s) holding the authenticated caller object in this
 * action, avoiding false positives from Drizzle's `user` schema table.
 */
function detectCallerBindings(selfSource: string): string[] {
  const bindings: string[] = [];

  if (/\bsession\.user\.id\b/.test(selfSource)) {
    bindings.push("session\\.user");
  }

  const sessionVarMatch = selfSource.match(
    /\bconst\s+(authUser|userAuth|user)\s*=\s*await\s+getAuthUser\s*\(/,
  );
  if (sessionVarMatch) {
    bindings.push(sessionVarMatch[1]);
  }

  const wrapperParamMatch = selfSource.match(
    /\bwithAuth(?:Action|Query)\s*\(\s*(?:[^,]+,\s*)?(?:async\s*)?\(?\s*(authUser|currentUser|user)\b/,
  );
  if (wrapperParamMatch) {
    bindings.push(wrapperParamMatch[1]);
  }

  return Array.from(new Set(bindings));
}

function hasScopeVerification(action: ExportedAction): boolean {
  const source = action.expandedSource;

  // 1. Explicit team/club/event/chat/reservation/transfer authorization helpers.
  const explicitAuthzPatterns = [
    /\bcanViewTeam\s*\(/,
    /\bcan\s*\(/,
    /\bgetTeamAccess\s*\(/,
    /\bisTeamOwner\s*\(/,
    /\bcanParticipateInChat\s*\(/,
    /\bcanModerateEventChat\s*\(/,
    /\bcanActOnReservation\s*\(/,
    /\brequireOwner\s*\(/,
    /\bresolveForRecipient\s*\(/,
  ];
  if (explicitAuthzPatterns.some(pattern => pattern.test(source))) {
    return true;
  }

  // 2. Delegated domain modules that enforce club/team/owner scope internally.
  const delegatedScopePatterns = [
    /\bclubCalendar\.\w+\s*\(/,
    /\bclubLifecycle\.\w+\s*\(/,
    /\bteamLifecycle\.\w+\s*\(/,
    /\bexportPersonalData\s*\(\s*authUser\.id\s*\)/,
    /\bclaimRosterEmail\s*\(/,
    /\brecordMatchReport\s*\(/,
    /\bsendTeamInvitation\s*\(/,
    /\bacceptMembershipInvitation\s*\(\s*token,\s*user\.id\s*\)/,
    /\bcreateMatchSessionsWithPayout\s*\(/,
    /\bupdateMatchSessionWithPayout\s*\(/,
    /\bupsertTeamPaymentSettingsForUser\s*\(/,
  ];
  if (delegatedScopePatterns.some(pattern => pattern.test(source))) {
    return true;
  }

  // 3. Token-scoped transfer lookup or global category catalog behind withAuthAction.
  if (
    /\bhashToken\s*\(\s*data\.token\s*\)/.test(source) ||
    /\bfrom\s*\(\s*teamCategories\s*\)|\.insert\s*\(\s*teamCategories\s*\)/.test(
      source,
    )
  ) {
    return true;
  }

  // 4. Self-scoped / ownership checks bound strictly to the authenticated caller's ID.
  const callerBindings = detectCallerBindings(action.selfSource);
  if (callerBindings.length === 0) return false;

  const callerIdExpr = `(?:${callerBindings.join("|")})\\.id`;
  const selfOrOwnershipPatterns = [
    // Explicit ownership comparison against caller ID
    new RegExp(`(?:===|!==)\\s*${callerIdExpr}\\b`),
    // DB predicate or record insert/update scoped to caller ID
    new RegExp(`\\beq\\s*\\([^,]+,\\s*${callerIdExpr}\\s*\\)`),
    new RegExp(
      `\\b(?:userId|ownerId|followerId|fromUserId|actorUserId|invitedByManagerId)\\s*:\\s*${callerIdExpr}\\b`,
    ),
    // Storage key path scoped to caller ID (e.g. `avatars/${authUser.id}/...`)
    new RegExp(`\\$\\{\\s*${callerIdExpr}\\s*\\}`),
    // `const userId = session.user.id` followed by `playerId: userId` / `eq(..., userId)`
    /\bconst\s+userId\s*=\s*session\.user\.id\b[\s\S]*(?:playerId\s*:\s*userId\b|eq\s*\([^,]+,\s*userId\s*\))/,
    // User's own team summaries
    new RegExp(`\\blistMyTeamSummaries\\s*\\(\\s*${callerIdExpr}`),
  ];

  return selfOrOwnershipPatterns.some(pattern => pattern.test(source));
}

const serverActionFiles = listServerActionFiles(ACTIONS_DIR);
const allActions = serverActionFiles.flatMap(extractActionsFromFile);

describe("Server Action session & scope contract (QA-045)", () => {
  it("discovers all 'use server' action files", () => {
    expect(serverActionFiles.length).toBeGreaterThanOrEqual(25);
    expect(allActions.length).toBeGreaterThanOrEqual(90);
  });

  it("every allowlist entry points to an existing exported Server Action", () => {
    const discovered = new Set(allActions.map(action => action.actionKey));
    for (const key of Object.keys(PUBLIC_OR_EXEMPT_ACTIONS)) {
      expect(discovered.has(key), `Stale allowlist key: ${key}`).toBe(true);
    }
  });

  it.each(
    allActions.map(action => [action.actionKey, action] as const),
  )("%s enforces session and scope (or is explicitly allowlisted)", (actionKey, action) => {
    if (actionKey in PUBLIC_OR_EXEMPT_ACTIONS) {
      return;
    }

    expect(
      hasUnconditionalSessionCheck(action.expandedSource),
      `${actionKey} is missing an unconditional session check (withAuthAction/withAuthQuery or getAuthUser/getSession + null guard)`,
    ).toBe(true);

    expect(
      hasScopeVerification(action),
      `${actionKey} is missing resource/team/club/caller scope verification`,
    ).toBe(true);
  });
});
