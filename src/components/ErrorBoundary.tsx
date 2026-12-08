import { Component, type ReactNode } from 'react';
import { Sheet } from './Sheet';

interface State {
  failed: boolean;
}

/** רשת ביטחון: אם משהו קורס, מוצג מסך עם דרך חזרה ולא מסך לבן */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  private reset = () => {
    if (!window.confirm('למחוק את כל ההתקדמות השמורה במכשיר הזה? אי אפשר לשחזר.')) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith('psy:') && k !== 'psy:notes') // הפתק האישי לא נמחק באיפוס
      .forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app">
        <main className="screen entry">
          <h1 className="hero-title entry-title">
            <mark>משהו השתבש</mark>
          </h1>
          <Sheet title="מה עושים">
            <p className="hint">ההתקדמות שלך שמורה. קודם כדאי לנסות לטעון מחדש.</p>
            <button type="button" className="btn" onClick={() => window.location.reload()}>
              טעינה מחדש
            </button>
            <p className="hint">אם זה חוזר שוב ושוב, אפשר לאפס את הנתונים במכשיר. זה מוחק את ההתקדמות השמורה בו. הפתק האישי שלך לא נמחק.</p>
            <button type="button" className="btn btn-ghost" onClick={this.reset}>
              איפוס הנתונים במכשיר
            </button>
          </Sheet>
        </main>
      </div>
    );
  }
}
