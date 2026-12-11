export const FREE_TRIAL_LOCKED_CHAPTERS = new Set(['4', '5']);

export function getAccessibleChapters<T extends { key: string }>(chapters: T[], hasFullAccess: boolean): T[] {
  return hasFullAccess ? chapters : chapters.filter((chapter) => !FREE_TRIAL_LOCKED_CHAPTERS.has(chapter.key));
}

export function canGenerateChapter(chapter: string | null, hasFullAccess: boolean): boolean {
  return hasFullAccess || chapter === null || !FREE_TRIAL_LOCKED_CHAPTERS.has(chapter);
}
