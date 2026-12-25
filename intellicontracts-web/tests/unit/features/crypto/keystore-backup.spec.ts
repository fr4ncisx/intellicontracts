import { describe, it, expect } from 'bun:test';
import {
  computeJwkThumbprint,
  exportEncryptedKeystore,
  importEncryptedKeystore,
  InvalidPassphraseException,
  CorruptedKeystoreException,
} from '../../../../src/features/crypto/engine/keystoreBackup';

describe('Cryptographic Keystore Disaster Recovery Engine', () => {
  async function generateTestKeyPair(): Promise<CryptoKeyPair> {
    return (await globalThis.crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    )) as CryptoKeyPair;
  }

  it('must compute RFC 7638 deterministic JWK thumbprint', async () => {
    const mockJwk: JsonWebKey = {
      kty: 'EC',
      crv: 'P-256',
      x: 'f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU',
      y: 'x_daaqurwbgUmb8aqUpZG0q05VDd6S3_TXMWnCdurDA',
    };

    const thumbprint1 = await computeJwkThumbprint(mockJwk);
    const thumbprint2 = await computeJwkThumbprint(mockJwk);

    expect(thumbprint1).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(thumbprint1).toBe(thumbprint2);
  });

  it('must encrypt, export, and decrypt keystore with valid passphrase', async () => {
    const keyPair = await generateTestKeyPair();
    const passphrase = 'SuperSecureDevPassphrase2026!';

    const backup = await exportEncryptedKeystore(keyPair, passphrase);

    expect(backup.version).toBe('1.0.0');
    expect(backup.kdf.algorithm).toBe('PBKDF2');
    expect(backup.kdf.hash).toBe('SHA-512');
    expect(backup.kdf.iterations).toBe(600000);
    expect(backup.cipher.algorithm).toBe('AES-256-GCM');
    expect(backup.fingerprint).toMatch(/^sha256:[a-f0-9]{64}$/);

    const restoredKeyPair = await importEncryptedKeystore(backup, passphrase);
    expect(restoredKeyPair.privateKey).toBeDefined();
    expect(restoredKeyPair.publicKey).toBeDefined();

    const sampleMessage = new TextEncoder().encode('Legal Commitment Non-Repudiation Test');
    const signature = await globalThis.crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      restoredKeyPair.privateKey,
      sampleMessage
    );

    const isValid = await globalThis.crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      restoredKeyPair.publicKey,
      signature,
      sampleMessage
    );

    expect(isValid).toBe(true);
  });

  it('must reject import when passphrase is incorrect', async () => {
    const keyPair = await generateTestKeyPair();
    const backup = await exportEncryptedKeystore(keyPair, 'CorrectPassphrase123#');

    await expect(
      importEncryptedKeystore(backup, 'WrongPassphrase!')
    ).rejects.toThrow(InvalidPassphraseException);
  });

  it('must reject import if backup payload was tampered', async () => {
    const keyPair = await generateTestKeyPair();
    const backup = await exportEncryptedKeystore(keyPair, 'CorrectPassphrase123#');

    const tamperedBackup = {
      ...backup,
      fingerprint: 'sha256:' + '0'.repeat(64),
    };

    await expect(
      importEncryptedKeystore(tamperedBackup, 'CorrectPassphrase123#')
    ).rejects.toThrow(CorruptedKeystoreException);
  });
});
