// Error boundaries (platform floor, 2026-12-01): a screen that throws while rendering is reported (src/cloud/errlog.ts)
// and replaced by a calm fallback with a way back, instead of a blank app. ScreenBoundary resets itself when the
// route changes, so leaving the broken screen brings the app back; RootBoundary (main.tsx) catches the rest.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportError } from '../cloud/errlog';

const isHe = () => typeof document !== 'undefined' && document.documentElement.lang === 'he';

function Fallback({ onHome }: { onHome?: () => void }) {
  const he = isHe();
  return (
    <main className="panel-screen err-fallback" role="alert" data-err-fallback="1" style={{ padding: 24, maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
      <h1>{he ? 'משהו השתבש במסך הזה' : 'Something went wrong on this screen'}</h1>
      <p className="field-hint">{he ? 'ההתקדמות שלכם שמורה. התקלה נרשמה כדי שנתקן אותה.' : 'Your progress is saved. The problem was logged so it can be fixed.'}</p>
      <div className="row" style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {onHome && (
          <button className="btn primary" onClick={onHome}>
            {he ? 'חזרה להיום' : 'Back to Today'}
          </button>
        )}
        <button className="btn ghost" onClick={() => location.reload()}>
          {he ? 'לטעון מחדש' : 'Reload'}
        </button>
      </div>
    </main>
  );
}

/** Wraps the screens: reports a render error, shows the fallback, and resets when `resetKey` (the route) changes. */
export class ScreenBoundary extends Component<{ children: ReactNode; resetKey: string; onHome?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(withComponentStack(error, info), 'boundary');
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <Fallback onHome={this.props.onHome} /> : this.props.children;
  }
}

/** The outermost net (main.tsx): the whole app failed to render. */
export class RootBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(withComponentStack(error, info), 'boundary');
  }
  render() {
    return this.state.failed ? <Fallback onHome={() => ((location.hash = ''), location.reload())} /> : this.props.children;
  }
}

/** Adds the first component frames to the stack (component names only; no props or state). */
function withComponentStack(error: Error, info: ErrorInfo): Error {
  const comp = (info.componentStack ?? '').split('\n').filter(Boolean).slice(0, 6).join('\n');
  if (!comp || !(error instanceof Error)) return error;
  const e = new Error(error.message);
  e.name = error.name;
  e.stack = `${error.stack ?? ''}\n--- components ---\n${comp}`;
  return e;
}
