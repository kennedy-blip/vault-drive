import { defineStore } from 'pinia';
import { listFiles, saveFile, removeFile } from '../db/idb.js';
import { makeFileRecord } from '../engines/driveModel.js';
export const useDriveStore = defineStore('drive', {
  state: () => ({ files: [], loading: false, error: '', query: '', view: 'grid', selected: null }),
  getters: {
    visibleFiles: state => state.files.filter(file => file.name.toLowerCase().includes(state.query.toLowerCase())),
    totalBytes: state => state.files.reduce((sum, file) => sum + file.size, 0)
  },
  actions: {
    async load() { this.loading = true; try { this.files = await listFiles(); } catch (error) { this.error = error.message; } finally { this.loading = false; } },
    async addFiles(fileList) {
      for (const file of fileList) { const record = makeFileRecord(file); await saveFile(record); this.files.unshift(record); }
    },
    async deleteFile(id) { await removeFile(id); this.files = this.files.filter(file => file.id !== id); },
    async renameFile(id, name) { const record = this.files.find(file => file.id === id); if (!record || !name.trim()) return; record.name = name.trim(); record.updatedAt = Date.now(); await saveFile(record); },
    async toggleStar(id) { const record = this.files.find(file => file.id === id); if (!record) return; record.starred = !record.starred; await saveFile(record); }
  }
});