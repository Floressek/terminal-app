const CODE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];
const LETTERS = CODE.indexOf('b');

/** Follows the code key by key. `closing` is true for the last two, which must do nothing else. */
export default function createKonami() {
  let typed = 0;
  return (key: string) => {
    typed = key === CODE[typed] ? typed + 1 : Number(key === CODE[0]);
    const complete = typed === CODE.length;
    const closing = typed > LETTERS;
    if (complete) typed = 0;
    return { complete, closing };
  };
}
