// The learner profile for a screen (AUDIT-UNIFY step 7): every take store loaded by its own loader (storage/takeStores.ts,
// the signed-in account's synced pieces joined), read as one take record (engine/takes/read.ts) and folded into the
// profile, with the course's Sight-reading level from the reading rank (progressView readingArea). Fails soft: null.

import type { CourseId } from '../engine/courses';
import { allTakes } from '../engine/takes/read';
import { learnerProfile, type LearnerProfile } from '../engine/takes/profile';
import { readingArea } from '../engine/progressView';
import { loadTakeStores } from '../storage/takeStores';
import { currentUser } from '../cloud/cloud';
import { progressStores } from './courseProgress';
import { store } from './services';

export async function loadLearnerProfile(course: CourseId): Promise<LearnerProfile | null> {
  try {
    const user = await currentUser().catch(() => null);
    const stores = await loadTakeStores({ progress: () => store.loadProgress(), uid: user?.id ?? null });
    const items = stores.progress?.drillItems ?? {};
    const reading = readingArea(course, { ...progressStores(), items })?.level ?? null;
    return learnerProfile(allTakes(stores), { now: Date.now(), reading: { [course]: reading } });
  } catch {
    return null;
  }
}
