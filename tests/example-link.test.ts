import { describe, expect, test } from 'bun:test';
import { decodeExample, encodeExample } from '@/lib/example-link';
import { EMPTY_HEAT_INPUT, HEAT_PRESETS } from '@/lib/heat-equation';
import { EMPTY_WAVE_INPUT, WAVE_PRESETS } from '@/lib/wave-equation';

const roundTrip = <Input extends object>(input: Input, template: Input) =>
  decodeExample(`?${encodeExample(input)}`, template);

describe('examples in the address', () => {
  test('text, numbers and switches', () => {
    const template = { expression: 'x', epsilon: '0.01', count: 2, robin: false };
    const input = { expression: 'exp(-x) + 3*x^2 & 1', epsilon: '', count: 5, robin: true };
    expect(roundTrip(input, template)).toEqual(input);
  });
  test('points, lists and matrices keep commas inside a value', () => {
    const template = {
      points: [{ x: '', y: '' }],
      nodes: ['0'],
      matrix: [['0']],
    };
    const input = {
      points: [{ x: 'max(1,2)', y: '50%' }, { x: '-1/2', y: '' }],
      nodes: ['1/4', '1;2'],
      matrix: [['4', 'max(1,2)'], ['1', '3']],
    };
    expect(roundTrip(input, template)).toEqual(input);
  });
  test('heat and wave problems', () => {
    for (const { input } of HEAT_PRESETS) expect(roundTrip(input, EMPTY_HEAT_INPUT)).toEqual(input);
    for (const { input } of WAVE_PRESETS) expect(roundTrip(input, EMPTY_WAVE_INPUT)).toEqual(input);
  });
  test('links to the sweep method made by earlier versions still open', () => {
    const template = { rows: [{ a: '', b: '', c: '', d: '' }] };
    expect(decodeExample('?n=2&a=0,1&b=2,3&c=1,0&d=4,5&note=salom', template)).toEqual({
      rows: [
        { a: '0', b: '2', c: '1', d: '4' },
        { a: '1', b: '3', c: '0', d: '5' },
      ],
    });
  });
  test('an address without an example is not an example', () => {
    expect(decodeExample('', { expression: 'x' })).toBeNull();
    expect(decodeExample('?note=salom&utm_source=x', { expression: 'x' })).toBeNull();
  });
  test('a cut link is reported and a missing field keeps its usual value', () => {
    const rows = { points: [{ x: '', y: '' }], target: '7' };
    expect(decodeExample('?x=1,2&y=1', rows)).toBe('damaged');
    expect(decodeExample('?x=1&y=2', rows)).toEqual({ points: [{ x: '1', y: '2' }], target: '7' });
    expect(decodeExample('?matrix=1,2;3', { matrix: [['']] })).toBe('damaged');
    expect(decodeExample('?count=1e9', { count: 2 })).toBe('damaged');
  });
});
