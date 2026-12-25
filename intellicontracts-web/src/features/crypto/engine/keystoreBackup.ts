export interface KeystoreBackup {
  readonly version: "1.0.0";
  readonly kdf: {
    readonly algorithm: "PBKDF2";
    readonly hash: "SHA-512";
    readonly iterations: number;
    readonly saltBase64: string;
  };
  readonly cipher: {
    readonly algorithm: "AES-256-GCM";
    readonly ivBase64: string;
    readonly ciphertextBase64: string;
  };
  readonly publicKey: JsonWebKey;
  readonly fingerprint: string;
  readonly exportedAtUtc: string;
}

export class InvalidPassphraseException extends Error {
  constructor(
    message: string = "Invalid passphrase or corrupted keystore backup.",
  ) {
    super(message);
    this.name = "InvalidPassphraseException";
  }
}

export class CorruptedKeystoreException extends Error {
  constructor(message: string = "Keystore structure is invalid or tampered.") {
    super(message);
    this.name = "CorruptedKeystoreException";
  }
}

function getSubtleCrypto(): SubtleCrypto {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    return window.crypto.subtle;
  }
  if (typeof globalThis !== "undefined" && globalThis.crypto?.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error(
    "WebCrypto API is not available in the current runtime environment.",
  );
}

function getRandomValues(array: Uint8Array): Uint8Array {
  if (typeof window !== "undefined" && window.crypto) {
    return window.crypto.getRandomValues(array);
  }
  if (typeof globalThis !== "undefined" && globalThis.crypto) {
    return globalThis.crypto.getRandomValues(array);
  }
  throw new Error("WebCrypto getRandomValues is not available.");
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function computeJwkThumbprint(
  publicKeyJwk: JsonWebKey,
): Promise<string> {
  const subtle = getSubtleCrypto();
  if (
    publicKeyJwk.kty !== "EC" ||
    !publicKeyJwk.crv ||
    !publicKeyJwk.x ||
    !publicKeyJwk.y
  ) {
    throw new CorruptedKeystoreException(
      "RFC 7638 thumbprint requires valid EC P-256 public key fields (crv, kty, x, y).",
    );
  }

  const canonicalJwk = JSON.stringify({
    crv: publicKeyJwk.crv,
    kty: publicKeyJwk.kty,
    x: publicKeyJwk.x,
    y: publicKeyJwk.y,
  });

  const encoder = new TextEncoder();
  const hashBuffer = await subtle.digest(
    "SHA-256",
    encoder.encode(canonicalJwk),
  );
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `sha256:${hex}`;
}

export async function exportEncryptedKeystore(
  keyPair: CryptoKeyPair,
  passphrase: string,
): Promise<KeystoreBackup> {
  if (!passphrase || passphrase.length < 8) {
    throw new Error(
      "Backup passphrase must be at least 8 characters long for adequate entropy.",
    );
  }

  const subtle = getSubtleCrypto();
  const privateKeyJwk = await subtle.exportKey("jwk", keyPair.privateKey);
  const publicKeyJwk = await subtle.exportKey("jwk", keyPair.publicKey);

  const fingerprint = await computeJwkThumbprint(publicKeyJwk);

  const salt = getRandomValues(new Uint8Array(16));
  const iv = getRandomValues(new Uint8Array(12));

  const encoder = new TextEncoder();
  const passphraseKey = await subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  const iterations = 600000;
  const derivedKey = await subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations,
      hash: "SHA-512",
    },
    passphraseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );

  const payloadString = JSON.stringify(privateKeyJwk);
  const ciphertextBuffer = await subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv.buffer as ArrayBuffer,
      tagLength: 128,
    },
    derivedKey,
    encoder.encode(payloadString),
  );

  return {
    version: "1.0.0",
    kdf: {
      algorithm: "PBKDF2",
      hash: "SHA-512",
      iterations,
      saltBase64: uint8ArrayToBase64(salt),
    },
    cipher: {
      algorithm: "AES-256-GCM",
      ivBase64: uint8ArrayToBase64(iv),
      ciphertextBase64: uint8ArrayToBase64(new Uint8Array(ciphertextBuffer)),
    },
    publicKey: publicKeyJwk,
    fingerprint,
    exportedAtUtc: new Date().toISOString(),
  };
}

export async function importEncryptedKeystore(
  backup: KeystoreBackup,
  passphrase: string,
): Promise<CryptoKeyPair> {
  if (!backup || backup.version !== "1.0.0") {
    throw new CorruptedKeystoreException(
      "Unsupported or missing backup version.",
    );
  }
  if (
    backup.kdf.algorithm !== "PBKDF2" ||
    backup.cipher.algorithm !== "AES-256-GCM"
  ) {
    throw new CorruptedKeystoreException(
      "Unsupported cryptographic cipher or KDF algorithm.",
    );
  }

  const subtle = getSubtleCrypto();
  const salt = base64ToUint8Array(backup.kdf.saltBase64);
  const iv = base64ToUint8Array(backup.cipher.ivBase64);
  const ciphertext = base64ToUint8Array(backup.cipher.ciphertextBase64);

  const encoder = new TextEncoder();
  const passphraseKey = await subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  const derivedKey = await subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations: backup.kdf.iterations,
      hash: "SHA-512",
    },
    passphraseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );

  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv.buffer as ArrayBuffer,
        tagLength: 128,
      },
      derivedKey,
      ciphertext.buffer as ArrayBuffer,
    );
  } catch {
    throw new InvalidPassphraseException(
      "Decryption failed: Incorrect passphrase or tampered ciphertext.",
    );
  }

  const decoder = new TextDecoder();
  const privateKeyJwk = JSON.parse(
    decoder.decode(decryptedBuffer),
  ) as JsonWebKey;

  const privateKey = await subtle.importKey(
    "jwk",
    privateKeyJwk,
    {
      name: "ECDSA",
      namedCurve: "P-256",
    },
    true,
    ["sign"],
  );

  const publicKey = await subtle.importKey(
    "jwk",
    backup.publicKey,
    {
      name: "ECDSA",
      namedCurve: "P-256",
    },
    true,
    ["verify"],
  );

  const calculatedThumbprint = await computeJwkThumbprint(backup.publicKey);
  if (calculatedThumbprint !== backup.fingerprint) {
    throw new CorruptedKeystoreException(
      "Thumbprint integrity mismatch: Public key was altered.",
    );
  }

  return {
    privateKey,
    publicKey,
  };
}
