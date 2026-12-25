const ALGORITHM_NAME = "ECDSA";
const NAMED_CURVE = "P-256";
const HASH = "SHA-256";

export async function generateKeyPair(
  extractable = false,
): Promise<CryptoKeyPair> {
  return await window.crypto.subtle.generateKey(
    {
      name: ALGORITHM_NAME,
      namedCurve: NAMED_CURVE,
    },
    extractable,
    ["sign", "verify"],
  );
}

export async function exportPublicKey(key: CryptoKey): Promise<JsonWebKey> {
  return await window.crypto.subtle.exportKey("jwk", key);
}

export async function signData(
  privateKey: CryptoKey,
  data: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(data);

  const signature = await window.crypto.subtle.sign(
    {
      name: ALGORITHM_NAME,
      hash: { name: HASH },
    },
    privateKey,
    encodedData,
  );

  return arrayBufferToBase64(signature);
}

export async function verifySignature(
  publicKeyJwk: JsonWebKey,
  signatureBase64: string,
  data: string,
): Promise<boolean> {
  const publicKey = await window.crypto.subtle.importKey(
    "jwk",
    publicKeyJwk,
    {
      name: ALGORITHM_NAME,
      namedCurve: NAMED_CURVE,
    },
    true,
    ["verify"],
  );

  const encoder = new TextEncoder();
  const encodedData = encoder.encode(data);
  const signature = base64ToArrayBuffer(signatureBase64);

  return await window.crypto.subtle.verify(
    {
      name: ALGORITHM_NAME,
      hash: { name: HASH },
    },
    publicKey,
    signature,
    encodedData,
  );
}

export async function hashData(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(data);
  const hashBuffer = await window.crypto.subtle.digest(HASH, encodedData);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCodePoint(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.codePointAt(i) ?? 0;
  }
  return bytes.buffer;
}
