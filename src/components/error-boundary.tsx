import { Component, useEffect, useRef, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  BACKUP_FILE_NAME,
  buildEntry,
  readBrowserBackup,
  readErrorLog,
  recordError,
  type ErrorLogEntry,
} from "@/features/prototype/error-recovery";
import { downloadText } from "@/features/prototype/settings";

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function ErrorScreen({ code, onRetry }: { code: string | null; onRetry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const backup = readBrowserBackup(browserStorage());
  const recent = readErrorLog(browserStorage()).slice(-5).reverse();
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <main className="prototype-section" role="alert">
      <section className="prototype-panel p-8">
        <h1 ref={heading} tabIndex={-1}>
          Coś poszło nie tak
        </h1>
        <p className="my-5">
          Aplikacja napotkała nieoczekiwany błąd i nie może wyświetlić tej strony. Twoje dane nie
          zostały zmienione i pozostają w pamięci tej przeglądarki.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onRetry}>Spróbuj ponownie</Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Odśwież stronę
          </Button>
          {backup !== null && (
            <Button
              variant="outline"
              onClick={() => downloadText(BACKUP_FILE_NAME, backup, "application/json")}
            >
              Pobierz zapis z przeglądarki
            </Button>
          )}
        </div>
        {code && (
          <p className="mt-5">
            Kod błędu: <strong>{code}</strong>. Podaj go, jeśli zgłaszasz problem. Kod nie zawiera
            treści Twoich danych.
          </p>
        )}
        {recent.length > 0 && (
          <details className="mt-5">
            <summary>Ostatnie kody błędów w tej przeglądarce</summary>
            <ul className="mt-3 space-y-1">
              {recent.map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <strong>{e.code}</strong> · {e.kind} · {e.view} ·{" "}
                  {new Date(e.at).toLocaleString("pl-PL")}
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="mt-5">
          Jeśli błąd wraca, pobierz zapis, a następnie zresetuj scenariusz w ustawieniach lub
          zaimportuj poprawny plik.
        </p>
      </section>
    </main>
  );
}

interface Props {
  children: ReactNode;
}
interface BoundaryState {
  failed: boolean;
  entry: ErrorLogEntry | null;
}

/**
 * Catches render errors so the user sees a recovery screen instead of a blank page.
 * It writes only a content-free code (error type, component names, route, time) to a separate
 * local register. The message and stack text are never stored, logged or sent: they can contain
 * private free text.
 */
export class ErrorBoundary extends Component<Props, BoundaryState> {
  state: BoundaryState = { failed: false, entry: null };

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const entry = buildEntry(error, info.componentStack, window.location.hash);
    recordError(browserStorage(), entry);
    this.setState({ entry });
  }

  render() {
    if (this.state.failed)
      return (
        <ErrorScreen
          code={this.state.entry?.code ?? null}
          onRetry={() => this.setState({ failed: false, entry: null })}
        />
      );
    return this.props.children;
  }
}
