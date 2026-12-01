// The official recording of a real-music item (content/officialRecordings.ts): an embedded official YouTube video in
// privacy-enhanced mode (youtube-nocookie.com). Shown only when the registry has a video; nothing loads from YouTube
// until the learner taps Listen (click-to-play, SPEC-HOLISTIC-2 §8.4 step 1). The app never hosts the recording.

import { useState } from 'react';
import { embedUrl, officialRecording } from '../content/officialRecordings';

export function OfficialEmbed({ id, title, lang }: { id: string; title: string; lang: 'en' | 'he' }) {
  const rec = officialRecording(id);
  const [open, setOpen] = useState(false);
  if (!rec) return null;
  const he = lang === 'he';
  return (
    <div className="rep-embed" data-official-embed={id}>
      {open ? (
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9' }}>
          <iframe
            src={embedUrl(rec.videoId)}
            title={title}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            allow="encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <button className="btn ghost" onClick={() => setOpen(true)} data-official-listen={id}>
          {he ? 'להאזין להקלטה הרשמית' : 'Listen to the official recording'}
        </button>
      )}
      <small className="field-hint" dir="auto">
        {he ? `סרטון רשמי (${rec.channel}), מוטמע ב־YouTube` : `Official video (${rec.channel}), embedded from YouTube`}
      </small>
    </div>
  );
}
