<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useDriveStore } from './stores/drive.js';
import { formatBytes, fileKind } from './engines/driveModel.js';
const drive = useDriveStore();
const dragging = ref(false);
const fileInput = ref(null);
const vaultInput = ref(null);
const activeFilter = ref('all');
const passphrase = ref('');
const showVault = ref(false);
const encryptedNote = ref('');
const previewUrls = new Map();
const hasFiles = computed(() => drive.files.length > 0);
function previewUrl(file) {
  if (!previewUrls.has(file.id)) previewUrls.set(file.id, URL.createObjectURL(file.blob));
  return previewUrls.get(file.id);
}
onUnmounted(() => {
  for (const url of previewUrls.values()) URL.revokeObjectURL(url);
  previewUrls.clear();
});
const filteredFiles = computed(() => drive.visibleFiles.filter(file => activeFilter.value === 'all' || (activeFilter.value === 'starred' ? file.starred : fileKind(file) === activeFilter.value)));
onMounted(() => drive.load());
function onDrop(event) { dragging.value = false; drive.addFiles(event.dataTransfer.files); }
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function download(file) { saveBlob(file.blob, file.name); }
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  return btoa(binary);
}
async function restoreEncrypted(event) {
  const source = event.target.files?.[0];
  event.target.value = '';
  if (!source) return;
  if (!passphrase.value) { encryptedNote.value = 'Enter the passphrase used to encrypt this file.'; return; }
  try {
    const container = JSON.parse(await source.text());
    if (container.format !== 'vault-drive-encrypted-file' || container.version !== 1) throw new Error('Unsupported encrypted file format.');
    const binary = atob(container.ciphertextBase64);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const { decryptBytes } = await import('./engines/cryptoMirror.js');
    const plain = await decryptBytes({ salt: container.salt, iv: container.iv, ciphertext: bytes.buffer }, passphrase.value);
    const restored = new Blob([plain], { type: container.type || 'application/octet-stream' });
    saveBlob(restored, container.name || 'restored-file');
    encryptedNote.value = 'Decryption succeeded. Your restored file was downloaded; the encrypted original was not changed.';
  } catch {
    encryptedNote.value = 'Could not restore this file. Check the passphrase and confirm the .vault file is intact.';
  }
}
function rename(file) { const next = window.prompt('Rename file', file.name); if (next) drive.renameFile(file.id, next); }
async function protectFile(file) {
  if (!passphrase.value) { encryptedNote.value = 'Enter a passphrase first.'; return; }
  try {
    const { encryptBytes } = await import('./engines/cryptoMirror.js');
    const encrypted = await encryptBytes(await file.blob.arrayBuffer(), passphrase.value);
    const container = {
      format: 'vault-drive-encrypted-file',
      version: 1,
      name: file.name,
      type: file.type,
      size: file.size,
      algorithm: encrypted.algorithm,
      salt: encrypted.salt,
      iv: encrypted.iv,
      ciphertextBase64: toBase64(encrypted.ciphertext),
      createdAt: new Date().toISOString()
    };
    saveBlob(new Blob([JSON.stringify(container)], { type: 'application/vnd.vault-drive.encrypted+json' }), `${file.name}.vault`);
    encryptedNote.value = `Encrypted copy exported as ${file.name}.vault. Keep your passphrase safe: there is no password recovery. Your original file remains unchanged.`;
  } catch (error) { encryptedNote.value = error.message; }
}
</script>

<template>
  <main class="app-shell" @dragenter.prevent="dragging = true" @dragover.prevent @dragleave.self="dragging = false" @drop.prevent="onDrop">
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-mark">V</span><span>vault<span class="brand-light">drive</span></span></a>
      <div class="top-actions"><span class="status"><i></i> On this device</span><button class="icon-btn" aria-label="Open vault settings" @click="showVault = true">⌑</button><div class="avatar">K</div></div>
    </header>
    <section class="workspace">
      <aside class="sidebar">
        <button class="new-button" @click="fileInput.click()">＋ <span>Upload files</span></button>
        <input ref="fileInput" type="file" multiple hidden @change="drive.addFiles($event.target.files); $event.target.value = ''">
        <nav><button :class="{active:activeFilter==='all'}" @click="activeFilter='all'">▦ <span>My Drive</span></button><button :class="{active:activeFilter==='starred'}" @click="activeFilter='starred'">☆ <span>Starred</span></button><button @click="activeFilter='image'">▧ <span>Photos</span></button><button @click="activeFilter='pdf'">▤ <span>Documents</span></button></nav>
        <div class="storage-card"><div class="storage-title">Local storage <span>●</span></div><div class="storage-bar"><i :style="{width: Math.min(drive.totalBytes/1073741824*100,100)+'%'}"></i></div><p>{{ formatBytes(drive.totalBytes) }} stored locally</p><small>Browser storage · not cloud synced</small></div>
        <div class="sidebar-foot">PRIVATE BY DESIGN<br><span>Offline-first workspace</span></div>
      </aside>
      <section class="file-area">
        <div class="welcome-row"><div><p class="eyebrow">YOUR WORKSPACE</p><h1>My Drive<span class="count">{{ filteredFiles.length }}</span></h1><p class="subhead">Everything you keep, in one calm place.</p></div><button class="vault-button" @click="showVault=true">♢ <span>Open Vault</span></button></div>
        <div class="toolbar"><label class="search">⌕ <input v-model="drive.query" placeholder="Search your files"></label><div class="view-switch"><button :class="{chosen:drive.view==='grid'}" @click="drive.view='grid'">▦</button><button :class="{chosen:drive.view==='list'}" @click="drive.view='list'">☷</button></div></div>
        <div v-if="dragging" class="drop-overlay">Drop files to add them to your drive</div>
        <div v-if="drive.error" class="notice">{{ drive.error }}</div>
        <div v-if="drive.loading" class="empty-state">Opening your local drive…</div>
        <div v-else-if="!filteredFiles.length" class="empty-state" @click="fileInput.click()"><div class="empty-icon">↥</div><h2>{{ hasFiles ? "No matching files" : "Your drive starts here" }}</h2><p>{{ hasFiles ? "Try a different search or switch back to My Drive." : "Drop files anywhere or choose files to store them on this device." }}</p><button class="new-button" @click.stop="hasFiles ? (drive.query = '', activeFilter = 'all') : fileInput.click()">{{ hasFiles ? "Show all files" : "＋ Upload your first files" }}</button></div>
        <div v-else :class="['file-grid', drive.view]">
          <article v-for="file in filteredFiles" :key="file.id" class="file-card" @dblclick="download(file)">
            <div class="file-preview"><img v-if="file.type.startsWith('image/')" :src="previewUrl(file)" :alt="file.name"><span v-else class="file-glyph">{{ fileKind(file)==='pdf'?'PDF':fileKind(file)==='video'?'▶':fileKind(file)==='audio'?'♫':'▤' }}</span><button class="star" :class="{starred:file.starred}" @click.stop="drive.toggleStar(file.id)">{{ file.starred?'★':'☆' }}</button></div>
            <div class="file-meta"><strong :title="file.name">{{ file.name }}</strong><span>{{ formatBytes(file.size) }} · {{ new Date(file.updatedAt).toLocaleDateString() }}</span></div>
            <div class="file-actions"><button @click="download(file)">Download</button><button @click="rename(file)">Rename</button><button @click="drive.deleteFile(file.id)">Delete</button></div>
          </article>
        </div>
        <footer class="area-foot"><span>VAULT DRIVE / PERSONAL SPACE</span><span>{{ filteredFiles.length }} ITEMS</span></footer>
      </section>
    </section>
    <div v-if="showVault" class="modal-backdrop" @click.self="showVault=false"><section class="vault-modal"><button class="close" @click="showVault=false">×</button><div class="vault-symbol">♢</div><p class="eyebrow">PRIVATE WORKSPACE</p><h2>Vault encryption lab</h2><p class="modal-copy">Test authenticated file encryption in your browser. This is a local cryptography preview, not yet a zero-knowledge cloud vault.</p><label class="pass-label">Passphrase<input v-model="passphrase" type="password" autocomplete="new-password" placeholder="Enter a test passphrase"></label><input ref="vaultInput" type="file" accept=".vault,application/vnd.vault-drive.encrypted+json" hidden @change="restoreEncrypted"><div class="modal-actions"><button class="new-button" :disabled="!drive.files.length" @click="protectFile(drive.files[0])">Export encrypted copy of first file</button><button class="text-button" @click="vaultInput.click()">Restore .vault file</button><button class="text-button" @click="showVault=false">Close</button></div><p v-if="encryptedNote" class="notice">{{ encryptedNote }}</p><small>Current prototype: PBKDF2 + AES-GCM using Web Crypto. Do not use as your only copy of important files.</small></section></div>
  </main>
</template>