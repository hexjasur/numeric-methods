// The example of a calculator travels in the address: it survives a refresh and can be
// sent as a link. The shape of the form decides the format, so no method needs its own:
//
//   expression: 'x^2 - 2'          → expression=x^2 - 2
//   points: [{ x, y }, …]          → x=1,2,3 & y=1,4,9   (one parameter per column)
//   points: ['1/4', '1/2']         → points=1/4,1/2
//   matrix: [['4', '1'], …]        → matrix=4,1;1,3

export const NOTE_PARAM = 'note';

type Cells = string[];
type RecordRow = Record<string, string>;

/** Longest list that is accepted from a link. */
const MAX_ITEMS = 64;

const escapeCell = (value: string) => value.replace(/[%,;]/g, encodeURIComponent);
const unescapeCell = (value: string) =>
  value.trim().replace(/%(?:25|2C|3B)/gi, (code) => decodeURIComponent(code));
const joinCells = (cells: Cells) => cells.map(escapeCell).join(',');
const splitCells = (value: string): Cells => value.split(',').map(unescapeCell);

const isMatrix = (value: unknown[]): value is Cells[] => Array.isArray(value[0]);
const isRecords = (value: unknown[]): value is RecordRow[] =>
  typeof value[0] === 'object' && !Array.isArray(value[0]);

/** Parameters of the address that describe the form values. */
export function encodeExample(input: object): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (!Array.isArray(value)) params.set(key, String(value));
    else if (isMatrix(value)) params.set(key, value.map(joinCells).join(';'));
    else if (isRecords(value)) {
      for (const column of Object.keys(value[0])) {
        params.set(column, joinCells(value.map((row) => row[column])));
      }
    } else params.set(key, joinCells(value));
  }
  return params;
}

/**
 * Form values from the address: `null` when it holds no example, `'damaged'` when a part
 * of it is lost. `template` gives the fields and the values of the ones that are missing.
 */
export function decodeExample<Input extends object>(
  search: string,
  template: Input,
): Input | 'damaged' | null {
  const params = new URLSearchParams(search);
  const names = Object.entries(template).flatMap(([key, value]) =>
    Array.isArray(value) && isRecords(value) ? Object.keys(value[0]) : [key],
  );
  if (!names.some((name) => params.has(name))) return null;

  const read = (key: string, fallback: unknown): unknown => {
    if (Array.isArray(fallback) && isRecords(fallback)) {
      const keys = Object.keys(fallback[0]);
      const columns = keys.map((column) => splitCells(params.get(column) ?? ''));
      const size = columns[0].length;
      if (size > MAX_ITEMS || columns.some((column) => column.length !== size)) return undefined;
      return columns[0].map((_, i) => Object.fromEntries(keys.map((name, k) => [name, columns[k][i]])));
    }
    const value = params.get(key);
    if (value === null) return fallback;
    if (typeof fallback === 'number') return /^\d{1,3}$/.test(value) ? Number(value) : undefined;
    if (typeof fallback === 'boolean') return value === 'true';
    if (!Array.isArray(fallback)) return value;
    if (!isMatrix(fallback)) {
      const cells = splitCells(value);
      return cells.length <= MAX_ITEMS ? cells : undefined;
    }
    const rows = value.split(';').map(splitCells);
    const square = rows.length <= MAX_ITEMS && rows.every((row) => row.length === rows.length);
    return square ? rows : undefined;
  };

  const entries = Object.entries(template).map(([key, fallback]) => [key, read(key, fallback)]);
  return entries.some(([, value]) => value === undefined)
    ? 'damaged'
    : (Object.fromEntries(entries) as Input);
}

/** Puts the example into the address. The note of an opened link stays. */
export function writeExample(input: object): void {
  const params = encodeExample(input);
  const note = new URLSearchParams(window.location.search).get(NOTE_PARAM);
  if (note) params.set(NOTE_PARAM, note);
  const search = `?${params}`;
  if (search !== window.location.search) {
    window.history.replaceState(null, '', `${window.location.pathname}${search}`);
  }
}
