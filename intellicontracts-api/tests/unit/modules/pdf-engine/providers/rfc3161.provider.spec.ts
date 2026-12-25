import { describe, it, expect, afterEach } from "bun:test";
import { ServiceUnavailableException } from "@nestjs/common";
import { HttpRfc3161Provider } from "../../../../../src/modules/pdf-engine/providers/http-rfc3161.provider";

describe("RFC 3161 Provider (HttpRfc3161Provider)", () => {
  const dummyDigest =
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("must parse and return valid timestamp token when TSA responds successfully", async () => {
    const fakeToken = Buffer.from("test-tsa-token-bytes-12345");
    globalThis.fetch = (async () =>
      new Response(fakeToken, {
        status: 200,
        headers: { "Content-Type": "application/timestamp-reply" },
      })) as unknown as typeof fetch;

    const provider = new HttpRfc3161Provider();
    const response = await provider.requestTimestamp(dummyDigest);

    expect(response.token).toBeInstanceOf(Buffer);
    expect(response.token.toString()).toBe("test-tsa-token-bytes-12345");
    expect(response.authorityName).toBe("freetsa.org");
    expect(response.timestampUtc).toBeInstanceOf(Date);
  });

  it("must throw ServiceUnavailableException when TSA returns an error status", async () => {
    globalThis.fetch = (async () =>
      new Response("Internal error", { status: 503 })) as unknown as typeof fetch;

    const provider = new HttpRfc3161Provider();
    await expect(provider.requestTimestamp(dummyDigest)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it("must throw ServiceUnavailableException when TSA network connection fails", async () => {
    globalThis.fetch = (async () => {
      throw new Error("Connection refused");
    }) as unknown as typeof fetch;

    const provider = new HttpRfc3161Provider();
    await expect(provider.requestTimestamp(dummyDigest)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
