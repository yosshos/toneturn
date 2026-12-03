// SPEC-SUNG-TIME §4.4.4: a one-time hint while singing on the click, "more accurate with headphones". Android and
// desktop: shown when no output device other than the built-in speaker is listed (enumerateDevices). iPhone hides the
// device names, so it is shown once to everyone there.

import { useEffect, useState } from 'react';
import { isIOSDevice } from '../audio/bgPlayer';

const KEY = 'toneturn.hpHint.v1';

/** An output label that is the device's own speaker (after a "Default - " / "Communications - " prefix). */
const SPEAKER = /speaker|built-?in|internal|רמקול/i;

/** Pure: is the hint wanted? `outputs` = the audio output devices' labels (empty labels = unknown). */
export function headphoneHintNeeded(outputs: readonly string[], ios: boolean, shownBefore: boolean): boolean {
  if (shownBefore) return false;
  if (ios) return true;
  const named = outputs.map((l) => l.replace(/^(default|communications)\s*-\s*/i, '').trim()).filter((l) => l && !/^(default|communications)$/i.test(l));
  // headphones (or any other output than the speaker) are plugged in: no hint
  return !named.some((l) => !SPEAKER.test(l));
}

const shownBefore = (): boolean => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
};
const markShown = () => {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode */
  }
};

async function outputLabels(): Promise<string[]> {
  try {
    const ds = await navigator.mediaDevices?.enumerateDevices?.();
    return (ds ?? []).filter((d) => d.kind === 'audiooutput').map((d) => d.label);
  } catch {
    return [];
  }
}

/** True from the first sung take on the click that needs the hint, for the rest of that screen; then never again. */
export function useHeadphoneHint(active: boolean): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!active || show || shownBefore()) return;
    let live = true;
    void outputLabels().then((labels) => {
      if (!live || !headphoneHintNeeded(labels, isIOSDevice(), shownBefore())) return;
      markShown();
      setShow(true);
    });
    return () => {
      live = false;
    };
  }, [active, show]);
  return show;
}
