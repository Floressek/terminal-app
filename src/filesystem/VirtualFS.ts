import { ShellError } from '../shell/errors';

export interface FileNode {
  type: 'file';
  content: string;
}

export interface DirNode {
  type: 'dir';
  children: Record<string, FsNode>;
}

export type FsNode = FileNode | DirNode;

class FsError extends ShellError {
  constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
  }
}

const MISSING = 'No such file or directory';
const byName = ([a]: [string, FsNode], [b]: [string, FsNode]) => (a < b ? -1 : 1);

/** Children have no prototype, so names like "constructor" are just names. */
export const dir = (children: Record<string, FsNode> = {}): DirNode => ({
  type: 'dir',
  children: Object.assign(Object.create(null) as Record<string, FsNode>, children),
});
export const file = (content = ''): FileNode => ({ type: 'file', content });

const copyOf = (node: FsNode): FsNode =>
  node.type === 'file'
    ? file(node.content)
    : dir(
        Object.fromEntries(
          Object.entries(node.children).map(([name, child]) => [name, copyOf(child)]),
        ),
      );

const basename = (absolute: string) => absolute.slice(absolute.lastIndexOf('/') + 1);

/** Files in memory. Paths can be relative, absolute or start with ~. */
export default class VirtualFS {
  readonly home: string;
  cwd: string;
  #root: DirNode;
  #previous: string;

  constructor(root: DirNode, home: string) {
    this.home = home;
    this.cwd = home;
    this.#root = root;
    this.#previous = home;
  }

  resolve(path = '.') {
    let from = `${this.cwd}/${path}`;
    if (path === '~' || path.startsWith('~/')) from = this.home + path.slice(1);
    else if (path.startsWith('/')) from = path;
    const stack: string[] = [];
    for (const part of from.split('/')) {
      if (part === '..') stack.pop();
      else if (part && part !== '.') stack.push(part);
    }
    return `/${stack.join('/')}`;
  }

  get place() {
    if (this.cwd === this.home) return '~';
    return this.cwd.startsWith(`${this.home}/`) ? `~${this.cwd.slice(this.home.length)}` : this.cwd;
  }

  find(path: string) {
    let node: FsNode | undefined = this.#root;
    for (const part of this.resolve(path).split('/').filter(Boolean)) {
      node = node?.type === 'dir' ? node.children[part] : undefined;
    }
    return node;
  }

  node(path: string) {
    const node = this.find(path);
    if (!node) throw new FsError(path, MISSING);
    return node;
  }

  /** The folder that holds `path`, which itself may not exist yet. */
  #slot(path: string) {
    const absolute = this.resolve(path);
    if (absolute === '/') throw new FsError(path, 'Is the root directory');
    const parent = this.find(absolute.slice(0, absolute.lastIndexOf('/')) || '/');
    if (!parent) throw new FsError(path, MISSING);
    if (parent.type !== 'dir') throw new FsError(path, 'Not a directory');
    return { parent, name: basename(absolute), absolute };
  }

  cd(path = '~') {
    const target = path === '-' ? this.#previous : path;
    if (this.node(target).type !== 'dir') throw new FsError(path, 'Not a directory');
    const next = this.resolve(target);
    this.#previous = this.cwd;
    this.cwd = next;
  }

  list(path = '.', { all = false } = {}): { name: string; node: FsNode }[] {
    const node = this.node(path);
    if (node.type === 'file') return [{ name: path, node }];
    const entries = Object.entries(node.children)
      .map(([name, child]) => ({ name, node: child }))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!all) return entries.filter(({ name }) => !name.startsWith('.'));
    return [{ name: '.', node }, { name: '..', node: this.node(`${path}/..`) }, ...entries];
  }

  read(path: string) {
    const node = this.node(path);
    if (node.type === 'dir') throw new FsError(path, 'Is a directory');
    return node.content;
  }

  write(path: string, content: string, { append = false } = {}) {
    const { parent, name } = this.#slot(path);
    const existing = parent.children[name];
    if (existing?.type === 'dir') throw new FsError(path, 'Is a directory');
    parent.children[name] = file(append && existing ? `${existing.content}\n${content}` : content);
  }

  touch(path: string) {
    if (!this.find(path)) this.write(path, '');
  }

  mkdir(path: string, { parents = false } = {}) {
    if (parents) {
      let folder = this.#root;
      for (const part of this.resolve(path).split('/').filter(Boolean)) {
        const next = (folder.children[part] ??= dir());
        if (next.type !== 'dir') throw new FsError(path, 'Not a directory');
        folder = next;
      }
      return;
    }
    const { parent, name } = this.#slot(path);
    if (parent.children[name]) throw new FsError(path, 'File exists');
    parent.children[name] = dir();
  }

  remove(path: string, { recursive = false } = {}) {
    if (this.node(path).type === 'dir' && !recursive) throw new FsError(path, 'Is a directory');
    const { parent, name, absolute } = this.#slot(path);
    if (`${this.cwd}/`.startsWith(`${absolute}/`))
      throw new FsError(path, 'You are standing in it');
    delete parent.children[name];
  }

  /** Where a copy or move ends up: inside `to` when that is a folder. */
  #landing(from: string, to: string) {
    const source = this.resolve(from);
    const target = this.find(to)?.type === 'dir' ? `${this.resolve(to)}/${basename(source)}` : to;
    const slot = this.#slot(target);
    if (slot.absolute === source)
      throw new FsError(from, 'Source and destination are the same file');
    if (slot.absolute.startsWith(`${source}/`)) throw new FsError(from, 'Cannot go inside itself');
    return slot;
  }

  copy(from: string, to: string, { recursive = false } = {}) {
    const node = this.node(from);
    if (node.type === 'dir' && !recursive) throw new FsError(from, 'Is a directory (use cp -r)');
    const { parent, name } = this.#landing(from, to);
    parent.children[name] = copyOf(node);
  }

  move(from: string, to: string) {
    const node = this.node(from);
    const { parent, name } = this.#landing(from, to);
    this.remove(from, { recursive: true });
    parent.children[name] = node;
  }

  walk(path: string, visit: (path: string, node: FsNode) => void) {
    const step = (at: string, node: FsNode) => {
      visit(at, node);
      if (node.type !== 'dir') return;
      for (const [name, child] of Object.entries(node.children).sort(byName))
        step(`${at === '/' ? '' : at}/${name}`, child);
    };
    step(path, this.node(path));
  }

  /** The ways a half-typed path could go on. Folders end with a slash. */
  complete(partial: string) {
    const cut = partial.lastIndexOf('/') + 1;
    const folder = this.find(cut ? partial.slice(0, cut) : '.');
    if (folder?.type !== 'dir') return [];
    const prefix = partial.slice(cut);
    return Object.entries(folder.children)
      .filter(
        ([name]) => name.startsWith(prefix) && (prefix.startsWith('.') || !name.startsWith('.')),
      )
      .map(([name, node]) => partial.slice(0, cut) + name + (node.type === 'dir' ? '/' : ''))
      .sort();
  }
}
