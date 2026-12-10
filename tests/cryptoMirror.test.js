import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { encryptBytes, decryptBytes } from '../src/engines/cryptoMirror.js';

globalThis.crypto ??= webcrypto;

test('encrypted file bytes decrypt to the original content', async () => {
  const original = new TextEncoder().encode('Vault Drive round-trip test').buffer;
  const encrypted = await encryptBytes(original, 'test-passphrase');
  const decrypted = await decryptBytes(encrypted, 'test-passphrase');
  assert.equal(new TextDecoder().decode(decrypted), 'Vault Drive round-trip test');
  assert.notDeepEqual([...new Uint8Array(encrypted.ciphertext)], [...new Uint8Array(original)]);
});

test('wrong passphrase is rejected by authenticated decryption', async () => {
  const original = new TextEncoder().encode('private data').buffer;
  const encrypted = await encryptBytes(original, 'correct-passphrase');
  await assert.rejects(() => decryptBytes(encrypted, 'incorrect-passphrase'));
});
