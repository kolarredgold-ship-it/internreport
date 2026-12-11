import { describe, expect, test } from 'vitest';
import { canGenerateChapter, getAccessibleChapters } from '../../supabase/functions/_shared/reportAccess';

const chapters = ['front', '1', '2', '3', '4', '5'].map((key) => ({ key }));

describe('free trial chapter access', () => {
  test('free reports include Front Matter and Chapters I-III only', () => {
    expect(getAccessibleChapters(chapters, false).map((chapter) => chapter.key)).toEqual(['front', '1', '2', '3']);
  });

  test('Chapter IV and Bibliography cannot be requested directly without full access', () => {
    expect(canGenerateChapter('4', false)).toBe(false);
    expect(canGenerateChapter('5', false)).toBe(false);
    expect(canGenerateChapter('3', false)).toBe(true);
  });

  test('a verified top-up or admin account receives every chapter', () => {
    expect(getAccessibleChapters(chapters, true)).toEqual(chapters);
    expect(canGenerateChapter('4', true)).toBe(true);
    expect(canGenerateChapter('5', true)).toBe(true);
  });
});
