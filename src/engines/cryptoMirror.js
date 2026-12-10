// Browser-native authenticated encryption baseline. This is NOT the Argon2id/XChaCha20 design in the product specification.
const encoder = new TextEncoder();
export async function deriveVaultKey(passphrase, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Secure Web Crypto is required (HTTPS or localhost).');
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt','decrypt']);
}
export async function encryptBytes(bytes, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveVaultKey(passphrase, salt);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  return { algorithm: 'AES-256-GCM/PBKDF2-SHA256', salt: [...salt], iv: [...iv], ciphertext };
}
export async function decryptBytes(payload, passphrase) {
  const key = await deriveVaultKey(passphrase, new Uint8Array(payload.salt));
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(payload.iv) }, key, payload.ciphertext);
}