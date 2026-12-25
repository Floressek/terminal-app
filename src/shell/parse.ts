import { ShellError } from './errors';

interface Token {
  type: 'word' | 'operator';
  text: string;
}

export interface Step {
  stages: string[][];
  redirect?: { path: string; append: boolean };
  needsSuccess: boolean;
}

export type Flags = Partial<Record<string, string | true>>;

const OPERATORS = ['&&', '>>', '|', '>', ';'];

/** Splits a line into words and operators, without the quotes. A lone apostrophe is just text. */
function tokenize(line: string) {
  const tokens: Token[] = [];
  let word: string | null = null;
  const flush = () => {
    if (word !== null) tokens.push({ type: 'word', text: word });
    word = null;
  };

  for (let i = 0; i < line.length; i++) {
    const char = line.charAt(i);
    if (char === '"' || char === "'") {
      const end = line.indexOf(char, i + 1);
      word = (word ?? '') + (end === -1 ? char : line.slice(i + 1, end));
      if (end !== -1) i = end;
      continue;
    }
    if (char === '\\' && i + 1 < line.length) {
      word = (word ?? '') + line.charAt(++i);
      continue;
    }
    if (/\s/.test(char)) {
      flush();
      continue;
    }
    const operator = OPERATORS.find((op) => line.startsWith(op, i));
    if (operator) {
      flush();
      tokens.push({ type: 'operator', text: operator });
      i += operator.length - 1;
      continue;
    }
    word = (word ?? '') + char;
  }
  flush();
  return tokens;
}

const unexpected = (token?: Token) =>
  new ShellError(`syntax error near unexpected token '${token?.text ?? 'newline'}'`);

/** "a | b > f && c" gives [[a], [b]] into f, then [[c]], which needs the first to succeed. */
export function parse(line: string) {
  const steps: Step[] = [];
  let argv: string[] = [];
  let step: Step = { stages: [argv], needsSuccess: false };
  const needCommand = (token?: Token) => {
    if (!argv.length) throw unexpected(token);
  };

  const rest = tokenize(line);
  for (let token = rest.shift(); token; token = rest.shift()) {
    if (token.type === 'word') {
      argv.push(token.text);
    } else if (token.text === '|') {
      needCommand(token);
      argv = [];
      step.stages.push(argv);
    } else if (token.text === '>' || token.text === '>>') {
      const target = rest.shift();
      if (target?.type !== 'word') throw unexpected(target);
      step.redirect = { path: target.text, append: token.text === '>>' };
    } else {
      needCommand(token);
      steps.push(step);
      argv = [];
      step = { stages: [argv], needsSuccess: token.text === '&&' };
    }
  }
  if (argv.length || step.stages.length > 1 || step.needsSuccess) {
    needCommand();
    steps.push(step);
  }
  return steps;
}

function readLetters(letters: string, values: string, rest: string[]) {
  const flags: Flags = {};
  for (const [i, letter] of [...letters].entries()) {
    if (values.includes(letter)) {
      flags[letter] = letters.slice(i + 1) || rest.shift();
      break;
    }
    flags[letter] = true;
  }
  return flags;
}

/** `values` names flags that take a value: with "n", -n 5, -n5 and -5 all set flags.n to "5". */
export function parseFlags(argv: string[], values = '') {
  const flags: Flags = {};
  const args: string[] = [];
  const rest = [...argv];
  for (let arg = rest.shift(); arg !== undefined; arg = rest.shift()) {
    if (arg === '--') {
      args.push(...rest);
      break;
    }
    if (values.includes('n') && /^-\d+$/.test(arg)) {
      flags.n = arg.slice(1);
    } else if (arg.startsWith('--')) {
      const [name = '', value = true] = arg.slice(2).split('=');
      flags[name] = value;
    } else if (arg.startsWith('-') && arg !== '-') {
      Object.assign(flags, readLetters(arg.slice(1), values, rest));
    } else {
      args.push(arg);
    }
  }
  return { flags, args };
}
