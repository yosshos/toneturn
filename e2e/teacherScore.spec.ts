import { expect, test } from '@playwright/test';

// Owner 2026-12-07: a teacher uploads a score (MusicXML), it is converted into our notation and previewed, the teacher
// picks a section (bars 5–8), a target tempo and the student, and assigns it; the student opens the assignment and the
// shared piece coach opens on exactly that section at that target. The teacher RPCs are answered by the dev mock
// (tt.mockTeacher = 1: one demo class where this device is the teacher and the student "Me").
// E2E_BASE: another dev server (a worktree's own vite).
test.use(process.env.E2E_BASE ? { baseURL: process.env.E2E_BASE } : {});

const xml = () => {
  const bars = Array.from(
    { length: 12 },
    (_, i) =>
      `<measure number="${i + 1}">${i === 0 ? '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>' : ''}${['C', 'D', 'E', 'F'].map((s) => `<note><pitch><step>${s}</step><octave>${i < 4 ? 4 : 5}</octave></pitch><duration>1</duration></note>`).join('')}</measure>`,
  ).join('');
  return `<?xml version="1.0"?><score-partwise><work><work-title>Teacher Study</work-title></work><part-list><score-part id="P1"/></part-list><part id="P1">${bars}</part></score-partwise>`;
};

for (const lang of ['en', 'he'] as const) {
  test(`teacher uploads a score, assigns bars 5–8 at a target → the student's piece coach opens on that section (${lang})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript(() => {
      localStorage.setItem('tt.mockTeacher', '1');
      sessionStorage.setItem('toneturn.friendsTab', 'class');
    });
    await page.goto(`/?unlock=all&lang=${lang}&demoFriends=1#/friends`);
    // the teacher's overview → the class tools (the assign form lives there)
    await page.locator('[data-tv-settings="demo-class"]').click();
    const card = page.locator('.class-card.teacher').first();
    await expect(card).toBeVisible({ timeout: 20_000 });
    const form = card.locator('[data-assign-form]').last();
    await form.locator('[data-assign-kind]').selectOption('piece');
    await expect(form.locator('[data-assign-piece-src="score"]')).toBeVisible();
    // nothing to assign before a score is loaded
    await expect(form.locator('[data-assign-go]')).toBeDisabled();
    // a PDF is refused in plain words (no OMR yet)
    // owner 2026-12-08: the same upload the learner has in My pieces (ui/ScoreUpload.tsx)
    await form.locator('[data-score-file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n') });
    await expect(form.locator('[data-score-err]')).toBeVisible();
    await form.locator('[data-score-file]').setInputFiles({ name: 'study.musicxml', mimeType: 'application/xml', buffer: Buffer.from(xml()) });
    await expect(form.locator('[data-score-err]')).toHaveCount(0);
    await expect(form.locator('[data-score-preview] svg').first()).toBeVisible({ timeout: 15_000 });
    // the whole piece first; the teacher narrows it to bars 5–8
    await expect(form.locator('[data-score-scope="whole"]')).toBeVisible();
    await form.locator('[data-score-scope-pick="bars"]').click();
    await form.locator('[data-score-from]').selectOption({ value: '4' });
    await form.locator('[data-score-to]').selectOption({ value: '7' });
    await expect(form.locator('[data-score-section="4-7"]')).toBeVisible();
    // the target tempo is the upload's own field (the generic one is hidden for a score)
    await expect(form.locator('.af-row input[type="number"][min="20"]')).toHaveCount(0);
    await form.locator('[data-score-target]').fill('72');
    await form.locator('[data-assign-to]').selectOption('me');
    await form.locator('[data-assign-go]').click();
    await expect(card.locator('[data-teacher-assignment]').first()).toBeVisible();
    await expect(card.locator('[data-section-progress="0"]').first()).toBeVisible();
    const db = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.mockTeacher.db') ?? '{}'));
    expect(db.assignments).toHaveLength(1);
    expect(db.assignments[0]).toMatchObject({ kind: 'piece', target_bpm: 72, student_id: 'me' });
    expect(String(db.assignments[0].ref)).toMatch(/^tscore:[0-9a-f-]+:4-7:piano:5%E2%80%938:Teacher%20Study$/);
    expect(Object.keys(db.scores ?? {})).toHaveLength(1);

    // the student (this device too): the assignment opens the shared piece coach on the section
    await page.goto(`/?unlock=all&lang=${lang}&demoFriends=1#/friends`);
    await page.reload(); // a hash change alone keeps the screen: load the lists again
    const mine = page.locator('[data-my-assignments]');
    await expect(mine).toBeVisible({ timeout: 20_000 });
    await expect(mine).toContainText('Teacher Study');
    await mine.locator('[data-open-assignment]').first().click();
    await expect(page.locator('[data-piece-practice]')).toBeVisible({ timeout: 20_000 });
    const sp = await page.evaluate(
      () =>
        new Promise<{ bars: string[]; target: number; assigned: unknown; id: string }>((res, rej) => {
          const r = indexedDB.open('toneturn-pieces', 1);
          r.onsuccess = () => {
            const g = r.result.transaction('pieces', 'readonly').objectStore('pieces').get('all');
            g.onsuccess = () => {
              const p = (g.result as { id: string; piece: { bars: { number: string }[] }; plan: { target: number }; assigned?: unknown }[]).find((x) => x.id.startsWith('tscore-'))!;
              res({ id: p.id, bars: p.piece.bars.map((b) => b.number), target: p.plan.target, assigned: p.assigned });
            };
            g.onerror = rej;
          };
          r.onerror = rej;
        }),
    );
    expect(sp.bars).toEqual(['5', '6', '7', '8']);
    expect(sp.target).toBe(72);
    expect(sp.assigned).toMatchObject({ from: 4, to: 7 });
    await expect(page.locator(`[data-piece-practice="${sp.id}"]`)).toBeVisible();
    await expect(page.locator('[data-piece-assigned]')).toBeVisible();
    await page.screenshot({ path: `test-results/teacher-score-student-${lang}.png` });
  });
}
