import { describe, expect, it } from "vitest";

import {
  generateId,
  hashString,
  removeRawHeaders,
  stringSimilarity,
  Uint8ArrayToString,
  utf8ByteLength,
} from "./utils";

describe("hashString", () => {
  it("returns a SHA256 hex digest", () => {
    const result = hashString("hello");
    expect(result).toBe(
      "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
    );
  });

  it("returns different hashes for different inputs", () => {
    expect(hashString("a")).not.toBe(hashString("b"));
  });

  it("returns the same hash for the same input", () => {
    expect(hashString("test")).toBe(hashString("test"));
  });

  it("handles empty string", () => {
    const result = hashString("");
    expect(result).toHaveLength(64);
  });
});

describe("generateId", () => {
  it("returns a non-empty string", () => {
    const id = generateId();
    expect(id.length).toBeGreaterThan(0);
  });

  it("returns unique values", () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });

  it("contains a timestamp prefix", () => {
    const before = Date.now();
    const id = generateId();
    const timestamp = Number.parseInt(id.split("-")[0]!, 10);
    expect(timestamp).toBeGreaterThanOrEqual(before);
  });
});

describe("Uint8ArrayToString", () => {
  it("converts a simple byte array to string", () => {
    const data = new Uint8Array([72, 101, 108, 108, 111]);
    expect(Uint8ArrayToString(data)).toBe("Hello");
  });

  it("handles empty array", () => {
    expect(Uint8ArrayToString(new Uint8Array([]))).toBe("");
  });

  it("handles data larger than chunk size", () => {
    const data = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      data[i] = 65;
    }
    const result = Uint8ArrayToString(data);
    expect(result).toHaveLength(512);
    expect(result).toBe("A".repeat(512));
  });
});

describe("removeRawHeaders", () => {
  const encoder = new TextEncoder();
  const concat = (...parts: Uint8Array[]) =>
    new Uint8Array(parts.flatMap((part) => [...part]));

  it("keeps a UTF-8 body byte for byte", () => {
    const body = encoder.encode('{"name":"Énergie café"}');
    const raw = concat(
      encoder.encode(
        "POST / HTTP/1.1\r\nHost: example.com\r\nIf-None-Match: abc\r\nContent-Length: 25\r\n\r\n",
      ),
      body,
    );

    const result = removeRawHeaders(raw, ["If-None-Match"]);

    expect(result).toEqual(
      concat(
        encoder.encode(
          "POST / HTTP/1.1\r\nHost: example.com\r\nContent-Length: 25\r\n\r\n",
        ),
        body,
      ),
    );
  });

  it("keeps a body that is not valid UTF-8", () => {
    const body = new Uint8Array([0xff, 0x00, 0xc3, 0x0a, 0x0d]);
    const raw = concat(
      encoder.encode("POST / HTTP/1.1\r\nIf-Modified-Since: x\r\n\r\n"),
      body,
    );

    const result = removeRawHeaders(raw, ["If-Modified-Since"]);

    expect(result).toEqual(
      concat(encoder.encode("POST / HTTP/1.1\r\n\r\n"), body),
    );
  });

  it("keeps non-ASCII header bytes", () => {
    const raw = new Uint8Array([
      ...encoder.encode("GET / HTTP/1.1\r\nX-Name: "),
      0xc3,
      0xa9,
      ...encoder.encode("\r\nIf-None-Match: abc\r\n\r\n"),
    ]);

    const result = removeRawHeaders(raw, ["If-None-Match"]);

    expect(result).toEqual(
      new Uint8Array([
        ...encoder.encode("GET / HTTP/1.1\r\nX-Name: "),
        0xc3,
        0xa9,
        ...encoder.encode("\r\n\r\n"),
      ]),
    );
  });
});

describe("utf8ByteLength", () => {
  it("counts bytes, not characters", () => {
    expect(utf8ByteLength("abc")).toBe(3);
    expect(utf8ByteLength('{"name":"Énergie café"}')).toBe(25);
    expect(utf8ByteLength("’😀")).toBe(7);
  });
});

describe("stringSimilarity", () => {
  it("returns 1 for identical strings", () => {
    expect(stringSimilarity("hello world", "hello world")).toBeCloseTo(1, 5);
  });

  it("returns 0 for completely different strings", () => {
    expect(stringSimilarity("abc", "xyz")).toBe(0);
  });

  it("returns 0 for strings shorter than substring length", () => {
    expect(stringSimilarity("a", "a")).toBe(0);
  });

  it("returns a value between 0 and 1 for partially similar strings", () => {
    const similarity = stringSimilarity("hello world", "hello earth");
    expect(similarity).toBeGreaterThan(0);
    expect(similarity).toBeLessThan(1);
  });

  it("is case insensitive by default", () => {
    expect(stringSimilarity("Hello", "hello")).toBeCloseTo(1, 5);
  });

  it("respects case sensitivity when enabled", () => {
    const insensitive = stringSimilarity("Hello", "hello", 2, false);
    const sensitive = stringSimilarity("Hello", "hello", 2, true);
    expect(insensitive).toBeGreaterThan(sensitive);
  });
});
