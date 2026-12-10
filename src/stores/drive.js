import { defineStore } from 'pinia';
import { listFiles, saveFile, removeFile } from '../db/idb.js';
import { makeFileRecord } from '../engines/driveModel.js';

export const useDriveStore = defineStore('drive', {
  state: () => ({ files: [], loading: false, error: '', query: '', view: 'grid', selected: null }),
  getters: {
    visibleFiles: state => state.files.filter(file => file.name.toLowerCase().includes(state.query.trim().toLowerCase())),
    totalBytes: state => state.files.reduce((sum, file) => sum + file.size, 0)
  },
  actions: {
    async load() {
      this.loading = true;
      this.error = '';
      try {
        this.files = await listFiles();
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Could not open local storage.';
      } finally {
        this.loading = false;
      }
    },
    async addFiles(fileList) {
      this.error = '';
      const added = [];
      try {
        for (const file of Array.from(fileList || [])) {
          if (!(file instanceof Blob)) continue;
          const record = makeFileRecord(file);
          await saveFile(record);
          added.push(record);
        }
        this.files = [...added, ...this.files];
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'One or more files could not be saved.';
        if (added.length) this.files = [...added, ...this.files];
      }
    },
    async deleteFile(id) {
      try {
        await removeFile(id);
        this.files = this.files.filter(file => file.id !== id);
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Could not delete this file.';
      }
    },
    async renameFile(id, name) {
      const record = this.files.find(file => file.id === id);
      const nextName = name.trim();
      if (!record || !nextName) return;
      const previousName = record.name;
      record.name = nextName;
      record.updatedAt = Date.now();
      try {
        await saveFile(record);
      } catch (error) {
        record.name = previousName;
        this.error = error instanceof Error ? error.message : 'Could not rename this file.';
      }
    },
    async toggleStar(id) {
      const record = this.files.find(file => file.id === id);
      if (!record) return;
      record.starred = !record.starred;
      try {
        await saveFile(record);
      } catch (error) {
        record.starred = !record.starred;
        this.error = error instanceof Error ? error.message : 'Could not update this file.';
      }
    }
  }
});
