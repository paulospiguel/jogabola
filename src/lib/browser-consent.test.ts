import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readPreferences, storePreferences } from "./browser-consent";
import {
  ANALYTICS_CONSENT_CHANGE_EVENT,
  CONSENT_MAX_AGE_MS,
  CONSENT_SETTINGS_COOKIE,
  parseConsentRecord,
} from "./consent";

const choice = { functional: true, analytics: false, marketing: false };
const cookies: string[] = [];
const stored = new Map<string, string>();
const setItem = vi.fn((key: string, value: string) => stored.set(key, value));
const dispatchEvent = vi.fn();
describe("browser consent", () => {
  beforeEach(() => {
    cookies.length = 0;
    stored.clear();
    vi.stubGlobal("document", {
      get cookie() {
        return cookies
          .slice(-2)
          .map(c => c.split(";")[0])
          .join("; ");
      },
      set cookie(v: string) {
        cookies.push(v);
      },
    });
    vi.stubGlobal("localStorage", {
      setItem,
      getItem: (k: string) => stored.get(k) ?? null,
      removeItem: (k: string) => stored.delete(k),
    });
    vi.stubGlobal("window", { dispatchEvent });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });
  it("publishes the same decision to the client and server", () => {
    expect(storePreferences("custom", choice)).toBe(true);
    const record = readPreferences();
    expect(record).toMatchObject({ status: "custom", settings: choice });
    const cookie = cookies.find(c =>
      c.startsWith(`${CONSENT_SETTINGS_COOKIE}=`),
    );
    expect(cookie).toContain(`max-age=${CONSENT_MAX_AGE_MS / 1000}`);
    expect(parseConsentRecord(cookie?.split(";")[0].split("=")[1])).toEqual(
      record,
    );
    expect(dispatchEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: ANALYTICS_CONSENT_CHANGE_EVENT }),
    );
  });
  it("removes a previous opt-in if the browser refuses to write the new decision", () => {
    storePreferences("accepted", {
      ...choice,
      analytics: true,
      marketing: true,
    });
    setItem.mockImplementationOnce(() => {
      throw Error("Quota exceeded");
    });
    expect(storePreferences("declined", { ...choice, functional: false })).toBe(
      false,
    );
    expect(readPreferences()).toBeNull();
    expect(cookies.at(-2)).toContain(
      `${CONSENT_SETTINGS_COOKIE}=; path=/; max-age=0`,
    );
    expect(dispatchEvent).toHaveBeenCalledTimes(2);
  });
  it("ignores an old opt-in even if storage is readable but read-only", () => {
    storePreferences("accepted", {
      ...choice,
      analytics: true,
      marketing: true,
    });
    const old = localStorage.getItem(CONSENT_SETTINGS_COOKIE);
    const previous = document.cookie;
    vi.stubGlobal("document", {
      get cookie() {
        return previous;
      },
      set cookie(_: string) {},
    });
    vi.stubGlobal("localStorage", {
      getItem: () => old,
      removeItem: () => {
        throw Error("Read-only");
      },
      setItem: () => {
        throw Error("Read-only");
      },
    });
    expect(storePreferences("declined", { ...choice, functional: false })).toBe(
      false,
    );
    expect(readPreferences()).toBeNull();
    expect(dispatchEvent).toHaveBeenCalledTimes(2);
  });
  it("reports a silent cookie failure when withdrawing analytics", () => {
    expect(
      storePreferences("accepted", {
        ...choice,
        analytics: true,
        marketing: true,
      }),
    ).toBe(true);
    const previous = document.cookie;
    vi.stubGlobal("document", {
      get cookie() {
        return previous;
      },
      set cookie(_: string) {},
    });
    expect(storePreferences("declined", { ...choice, functional: false })).toBe(
      false,
    );
    expect(readPreferences()).toBeNull();
  });
  it("detects an ignored local write", () => {
    vi.stubGlobal("localStorage", {
      setItem: vi.fn(),
      getItem: () => null,
      removeItem: vi.fn(),
    });
    expect(storePreferences("custom", choice)).toBe(false);
    expect(readPreferences()).toBeNull();
  });
  it("denies analytics even when both storage APIs throw", () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw Error("Blocked");
      },
    });
    vi.stubGlobal("document", {
      set cookie(_: string) {
        throw Error("Blocked");
      },
    });
    expect(readPreferences()).toBeNull();
    expect(storePreferences("custom", choice)).toBe(false);
    expect(dispatchEvent).toHaveBeenCalledOnce();
  });
});
