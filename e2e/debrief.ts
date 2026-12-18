import type { Locator, Page } from '@playwright/test';

/**
 * A lesson's end (SPEC-SESSION-FRAME, c8a78d513): the session frame's debrief (`main[data-recap]`, ui/session/LessonDebrief)
 * replaced the paged Recap. Its headline line carries "Lesson complete" and the score; there is no heading element.
 */
export const lessonComplete = (page: Page): Locator => page.locator('main[data-recap] [data-sf-headline]', { hasText: 'Lesson complete' });
