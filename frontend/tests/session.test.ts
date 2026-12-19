import assert from "node:assert/strict";
import test from "node:test";
import { getSession, setSession, type Session } from "../src/lib/session.ts";

function storage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => { values.delete(key); },
    setItem: (key, value) => { values.set(key, value); },
  };
}

const customer: Session = { token: "customer-test-token", user: { id: 1, name: "Customer", email: "customer@example.test", role: "customer" } };
const driver: Session = { token: "driver-test-token", user: { id: 2, name: "Driver", email: "driver@example.test", role: "driver" } };

function browser(localStorage = storage(), sessionStorage = storage()) {
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage, sessionStorage } });
  return { localStorage, sessionStorage };
}

test.afterEach(() => { Reflect.deleteProperty(globalThis, "window"); });

test("remembered login survives a new tab and expires at exactly 24 hours", (context) => {
  const now = new Date("2026-01-01T00:00:00Z").getTime();
  context.mock.timers.enable({ apis: ["Date"], now });
  const first = browser();
  setSession(customer);
  browser(first.localStorage);
  assert.equal(getSession()?.user.role, "customer");
  assert.equal(getSession()?.expiresAt, now + 86400000);
  context.mock.timers.tick(86400000 - 1);
  assert.equal(getSession()?.user.role, "customer");
  context.mock.timers.tick(1);
  assert.equal(getSession(), null);
});

test("different remembered logins do not replace another tab's current account", () => {
  const first = browser();
  setSession(customer);
  browser(first.localStorage);
  assert.equal(getSession()?.user.role, "customer");
  setSession(driver);
  assert.equal(getSession()?.user.role, "driver");
  browser(first.localStorage, first.sessionStorage);
  assert.equal(getSession()?.user.role, "customer");
  browser(first.localStorage);
  assert.equal(getSession()?.user.role, "driver");
});

test("tab-only login takes precedence without deleting another remembered login", () => {
  const first = browser();
  setSession(customer);
  const second = browser(first.localStorage);
  setSession(driver, false);
  assert.equal(getSession()?.user.role, "driver");
  assert.equal(JSON.parse(second.localStorage.getItem("tc.auth") ?? "{}").user.role, "customer");
  browser(first.localStorage, first.sessionStorage);
  assert.equal(getSession()?.user.role, "customer");
});

test("login storage failures are reported instead of silently succeeding", () => {
  const local = storage();
  local.setItem = () => { throw new Error("Storage blocked"); };
  browser(local);
  assert.throws(() => setSession(customer), /Could not save your login session/);
});
