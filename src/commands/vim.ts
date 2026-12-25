import type { Program } from '../shell/command';
import { cmd, html } from '../utils/markup';

const OUT = /^:(q|wq|x|qa|wqa)!$|^:(wq|x|wqa)$|^Z[ZQ]$/;

const vim: Program = {
  name: 'vim',
  quit: ':q!',
  splash: html`<pre>~
~            VIM
~     it's your problem now
~
"untitled" [New]</pre>`,

  answer(line, attempt) {
    if (OUT.test(line)) {
      const say = attempt
        ? 'Out. It takes everyone a few tries.'
        : 'Out on the first try. Respect.';
      return { say, leave: true };
    }
    if (line === 'please-let-me-out') return { say: 'Since you asked nicely.', leave: true };
    if (/^:qa?$/.test(line)) return { say: 'E37: No write since last change (add ! to override)' };
    const say = line.startsWith(':')
      ? `E492: Not an editor command: ${line.slice(1)}`
      : `-- INSERT -- ${line}`;
    return { say: attempt < 2 ? say : html`${say}\n${cmd(':q!')} gets you out.` };
  },
};

export default vim;
