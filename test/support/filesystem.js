// Stands in for @capacitor/filesystem: files in memory. failWrites makes writing
// fail, cutWrites leaves half a file behind.
export const Directory = { Data: 'DATA', Documents: 'DOCUMENTS', Cache: 'CACHE', External: 'EXTERNAL' };
export const Encoding = { UTF8: 'utf8' };
export const files = new Map();
export const state = { failWrites: false, cutWrites: false };
const key = o => `${o.directory}/${o.path}`;
export const Filesystem = {
  async writeFile(o) {
    if (state.failWrites) throw new Error('ni prostora');
    files.set(key(o), state.cutWrites ? o.data.slice(0, o.data.length / 2) : o.data);
    return { uri: 'file:///' + key(o) };
  },
  async readFile(o) {
    if (!files.has(key(o))) throw new Error('File does not exist.');
    return { data: files.get(key(o)) };
  },
  async deleteFile(o) { if (!files.delete(key(o))) throw new Error('File does not exist.'); },
  async readdir(o) { return { files: [...files.keys()].filter(k => k.startsWith(key(o) + '/')).map(k => ({ name: k.slice(key(o).length + 1) })) }; },
  async rmdir(o) { for (const k of [...files.keys()]) if (k.startsWith(key(o) + '/')) files.delete(k); },
  async mkdir() {},
  async stat(o) { if (!files.has(key(o))) throw new Error('File does not exist.'); return { size: String(files.get(key(o))).length }; },
  async getUri(o) { return { uri: 'file:///' + key(o) }; },
  async appendFile(o) { files.set(key(o), (files.get(key(o)) || '') + o.data); }
};
