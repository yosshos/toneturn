// SPEC-SOCIAL §2.1 "Age from the server" and "Share my stats" at sign-in (S0, 20270101000000), reduced to what the
// closed-beta floor needs: once per signed-in session, after settings are ready,
//   - a non-null server birth year is mirrored into the device setting (a server null never erases a device year;
//     the profile push then sends the device year, which the server keeps only when it had none);
//   - "Share my stats": a value chosen on this device that differs from the server's is pushed through
//     toneturn_set_share and the returned (possibly capped) value adopted; an untouched device takes the server's.
// Before S0 is applied, myShare() answers null and nothing happens.
import { useEffect, useRef } from 'react';
import { myShare, setShareOnServer } from '../cloud/account';
import type { Settings } from '../storage/progress';

export function useServerAge(userId: string | null | undefined, settings: Settings | null, onSettings: (p: Partial<Settings>) => void): void {
  const done = useRef<string | null>(null);
  const ready = !!settings;
  useEffect(() => {
    if (!userId || !ready || done.current === userId) return;
    done.current = userId;
    const device = settings;
    void myShare().then(async (m) => {
      if (!m || !device) return;
      const patch: Partial<Settings> = {};
      if (m.birth_year && m.birth_year !== device.birthYear) patch.birthYear = m.birth_year;
      if (device.shareStats && device.shareStats !== m.share) {
        const v = await setShareOnServer(device.shareStats);
        if (v && v !== device.shareStats) patch.shareStats = v;
      } else if (!device.shareStats && m.share) patch.shareStats = m.share;
      if (Object.keys(patch).length) onSettings(patch);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, ready]);
}
