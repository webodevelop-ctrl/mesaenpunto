import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { clientIp, createRateLimiter } from "./rate-limit";

describe("clientIp", () => {
  test.each([
    ["203.0.113.7", "203.0.113.7"],
    // El cliente inventó la primera; el proxy agregó la última.
    ["1.2.3.4, 203.0.113.7", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:0:1::1", "2001:db8:0:1"],
    ["2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd", "2001:db8:0:1"],
    ["::1", "0:0:0:0"],
    ["cualquier cosa", "unknown"],
    [undefined, "unknown"],
  ])("%s cuenta como %s", (header, expected) => {
    const headers: HeadersInit = header ? { "x-forwarded-for": header } : {};
    expect(clientIp(new Request("http://localhost", { headers }))).toBe(
      expected,
    );
  });
});

describe("createRateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000_000 });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("bloquea al llegar al límite, por clave, hasta que pasa el tiempo", () => {
    const limiter = createRateLimiter(2, 60_000);
    expect(limiter.take("a").ok).toBe(true);
    vi.advanceTimersByTime(10_000);
    expect(limiter.take("a").ok).toBe(true);
    expect(limiter.take("a")).toEqual({ ok: false, retryAfter: 50 });
    expect(limiter.take("b").ok).toBe(true);

    vi.advanceTimersByTime(50_000);
    expect(limiter.take("a").ok).toBe(true);
    expect(limiter.take("a").ok).toBe(false);
  });

  test("un intento devuelto no cuenta, y devolverlo dos veces no suma", () => {
    const limiter = createRateLimiter(2, 60_000);
    const first = limiter.take("a");
    limiter.take("a");
    if (first.ok) {
      first.release();
      first.release();
    }
    expect(limiter.take("a").ok).toBe(true);
    expect(limiter.take("a").ok).toBe(false);
  });
});
