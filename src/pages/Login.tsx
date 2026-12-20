import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { signIn, signUp } from '../lib/auth-client';
import { cn } from '../lib/cn';
import { useGuestStore } from '../store/useGuestStore';

type Mode = 'login' | 'register';

// Borde navy en foco + ring suave: el ring solo (#AAC0E1 sobre blanco) queda
// por debajo del 3:1 de contraste no textual.
const INPUT_CLASSES =
  'mt-1.5 block min-h-12 w-full rounded-2xl border-2 border-border bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors duration-150 focus:border-signal focus:ring-4 focus:ring-signal/20';

const HIGHLIGHTS = [
  'Simulacros cronometrados como el examen oficial',
  'Tus puntos débiles por materia y tema',
  'Tutor IA para repasar cada pregunta',
] as const;

function formatAuthError(
  err: { message?: string | null; status?: number; statusText?: string },
  fallback: string,
): string {
  if (err.message && err.message.trim().length > 0) {
    return err.message;
  }
  if (err.status !== undefined) {
    return `${fallback} (HTTP ${err.status}${err.statusText ? `: ${err.statusText}` : ''})`;
  }
  return fallback;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.88-3a7.2 7.2 0 0 1-10.72-3.79H1.35v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.35 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.35a12 12 0 0 0 0 10.78l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.97 11.97 0 0 0 1.35 6.61l4 3.1A7.15 7.15 0 0 1 12 4.77z"
      />
    </svg>
  );
}

/**
 * Pantalla 2 de docs/PRODUCT.md: login y registro en una sola vista.
 * Email + contraseña con Better Auth; Google solo si el backend tiene credenciales.
 */
export default function Login() {
  const navigate = useNavigate();
  const leaveGuest = useGuestStore((state) => state.leaveGuest);

  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const googleEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const result = mode === 'login'
        ? await signIn.email({ email, password })
        : await signUp.email({ email, password, name });

      if (result.error) {
        console.error('[auth] Falló signIn/signUp:', result.error);
        setError(formatAuthError(result.error, 'No se pudo completar la operación.'));
        return;
      }

      leaveGuest();
      navigate('/dashboard');
    } catch (err) {
      console.error('[auth] Error de red en signIn/signUp:', err);
      setError('No se pudo contactar al servidor. Revisá tu conexión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);

    try {
      const result = await signIn.social({ provider: 'google', callbackURL: '/dashboard' });

      if (result.error) {
        console.error('[auth] Falló Google signIn:', result.error);
        setError(formatAuthError(result.error, 'No se pudo iniciar sesión con Google.'));
      }
    } catch (err) {
      console.error('[auth] Error de red en Google signIn:', err);
      setError('No se pudo contactar al servidor. Revisá tu conexión.');
    }
  };

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setError(null);
  };

  return (
    <AuthShell
      title="Simulacro CUP"
      subtitle="Prepará tu examen de admisión con preguntas reales y seguí tu progreso."
      highlights={HIGHLIGHTS}
    >
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {mode === 'login'
            ? 'Ingresá con tu cuenta para guardar tu progreso.'
            : 'Creá tu cuenta en menos de un minuto.'}
        </p>

        {googleEnabled && (
          <div className="mt-6">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => void handleGoogle()}
            >
              <GoogleIcon />
              Continuar con Google
            </Button>
            <div className="my-5 flex items-center gap-3" role="separator" aria-label="o">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs font-bold text-muted-foreground">o</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          </div>
        )}

        <form className={cn('space-y-4', googleEnabled ? '' : 'mt-6')} onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="block">
              <span className="text-sm font-semibold text-foreground">Nombre</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoComplete="name"
                placeholder="Tu nombre"
                className={INPUT_CLASSES}
              />
            </label>
          )}

          <label className="block">
            <span className="text-sm font-semibold text-foreground">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="vos@ejemplo.com"
              className={INPUT_CLASSES}
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-foreground">Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="Mínimo 8 caracteres"
              className={INPUT_CLASSES}
            />
            {mode === 'register' && (
              <span className="mt-1.5 block text-xs text-muted-foreground">
                Mínimo 8 caracteres.
              </span>
            )}
          </label>

          {error && (
            <Alert tone="danger" role="alert">
              {error}
            </Alert>
          )}

          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting
              ? 'Enviando…'
              : mode === 'login'
                ? 'Entrar'
                : 'Crear cuenta'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {mode === 'login' ? '¿No tenés cuenta?' : '¿Ya tenés cuenta?'}{' '}
            <button
              type="button"
              onClick={switchMode}
              className="rounded-md font-bold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {mode === 'login' ? 'Registrate' : 'Entrá'}
            </button>
          </p>
        </form>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          <Link
            to="/"
            className="font-semibold text-muted-foreground underline-offset-2 transition-colors hover:text-primary hover:underline"
          >
            Volver al inicio
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
