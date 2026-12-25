import { describe, expect, test } from 'bun:test';
import { DAILY_PROBLEMS, problemOfDay } from '@/lib/daily-problem';
import { decodeExample } from '@/lib/example-link';
import { seasonOf } from '@/lib/season';
import { DEFAULT_SETTINGS, parseSettings, SEASON_BOOT_SCRIPT } from '@/lib/settings';
import en from '@/lib/i18n/locales/en.json';
import ru from '@/lib/i18n/locales/ru.json';
import uz from '@/lib/i18n/locales/uz.json';

describe('season of the date', () => {
  test('changes on the first day of March, June, September and December', () => {
    const at = (month: number, day: number) => seasonOf(new Date(2027, month - 1, day));
    expect([at(2, 28), at(3, 1)]).toEqual(['winter', 'spring']);
    expect([at(5, 31), at(6, 1)]).toEqual(['spring', 'summer']);
    expect([at(8, 31), at(9, 1)]).toEqual(['summer', 'autumn']);
    expect([at(11, 30), at(12, 1), at(1, 1)]).toEqual(['autumn', 'winter', 'winter']);
  });
});

describe('settings of the seasonal look', () => {
  test('keep what was chosen in the old winter settings', () => {
    const old = parseSettings(JSON.stringify({ winter: 'auto', hats: false, garland: true, snow: false, snowLevel: 'heavy' }));
    expect(old).toMatchObject({ decor: true, hat: false, ribbon: true, particles: false, amount: 'heavy' });
    expect(parseSettings('{"winter":"off"}').decor).toBe(false);
    expect(parseSettings('{"winter":"on"}').decor).toBe(true);
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
  });

  test.each([
    '{}',
    '{"winter":"off"}',
    '{"winter":"off","decor":true}',
    '{"decor":false}',
    '{"hats":false,"snow":false}',
    '{"hats":false,"hat":true,"ribbon":false}',
  ])('the script before the first paint agrees with the app for %s', (raw) => {
    const root = { dataset: {} as Record<string, string> };
    new Function('settings', 'document', SEASON_BOOT_SCRIPT)(JSON.parse(raw), { documentElement: root });
    const settings = parseSettings(raw);
    const parts = (['hat', 'ribbon', 'particles'] as const).filter((part) => settings.decor && settings[part]);
    expect(root.dataset).toEqual({ season: seasonOf(new Date()), decor: parts.join(' ') });
  });
});

describe('problem of the day', () => {
  test('is the same all day and different on the next one', () => {
    const morning = problemOfDay(new Date(2027, 2, 21, 0, 5));
    expect(problemOfDay(new Date(2027, 2, 21, 23, 55))).toEqual(morning);
    expect(problemOfDay(new Date(2027, 2, 22)).href).not.toBe(morning.href);
  });

  test('every link opens the whole problem', () => {
    DAILY_PROBLEMS.forEach(({ input }, k) => {
      const { href } = problemOfDay(new Date(Date.UTC(1970, 0, 1 + 20_000 * DAILY_PROBLEMS.length + k, 12)));
      expect(decodeExample(new URLSearchParams(href.split('?')[1]), input)).toEqual(input);
    });
  });
});

test('the three languages have the same keys', () => {
  const keys = (value: object, path = ''): string[] =>
    Object.entries(value).flatMap(([key, item]) =>
      typeof item === 'object' ? keys(item, `${path}${key}.`) : [`${path}${key}`],
    );
  expect(keys(ru).sort()).toEqual(keys(uz).sort());
  expect(keys(en).sort()).toEqual(keys(uz).sort());
});
