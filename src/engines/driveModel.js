export function makeFileRecord(file, blob = file) {
  return { id: crypto.randomUUID(), name: file.name, size: file.size, type: file.type || 'application/octet-stream', updatedAt: Date.now(), blob, starred: false, folderId: 'root', encrypted: false };
}
export function formatBytes(bytes = 0) {
  if (!bytes) return '0 B';
  const units = ['B','KB','MB','GB','TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}
export function fileKind(file) {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('text/')) return 'text';
  return 'file';
}