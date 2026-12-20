import { Component, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { BACKUP_FILE_NAME, readBrowserBackup } from "@/features/prototype/error-recovery";
import { downloadText } from "@/features/prototype/settings";

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const backup = readBrowserBackup(browserStorage());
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
}

/**
 * Catches render errors so the user sees a recovery screen instead of a blank page.
 * It deliberately has no componentDidCatch and logs nothing: error messages can contain private free text.
 */
export class ErrorBoundary extends Component<Props, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <ErrorScreen onRetry={() => this.setState({ failed: false })} />;
    return this.props.children;
  }
}
