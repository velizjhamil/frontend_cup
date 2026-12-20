import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Alert } from '../components/Alert';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { signIn, signUp } from '../lib/auth-client';
import { useGuestStore } from '../store/useGuestStore';

type Mode = 'login' | 'register';
type View = 'auth' | 'recover';

const INPUT_CLASSES =
  'mt-1.5 block h-11 w-full rounded-lg border border-border bg-muted px-3.5 text-base text-foreground placeholder:text-muted-foreground/70 outline-none transition-colors duration-150 focus:border-signal focus:ring-2 focus:ring-ring/30 sm:text-sm';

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
    return fallback + ' (HTTP ' + err.status + (err.statusText ? ': ' + err.statusText : '') + ')';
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
 * Pantalla 2 de docs/PRODUCT.md: login, registro y recuperación de contraseña.
 * Email + contraseña con Better Auth. El botón de Google y la vista de
 * recuperación son solo UI: todavía no llaman a la API.
 */
export default function Login() {
  const navigate = useNavigate();
  const leaveGuest = useGuestStore((state) => state.leaveGuest);

  const [mode, setMode] = useState<Mode>('login');
  const [view, setView] = useState<View>('auth');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [isRecoverySent, setIsRecoverySent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGoogleNotice, setShowGoogleNotice] = useState(false);

  // El botón de Google es solo UI: muestra un aviso que se oculta solo.
  useEffect(() => {
    if (!showGoogleNotice) return;
    const timeoutId = window.setTimeout(() => setShowGoogleNotice(false), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [showGoogleNotice]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    // Validación en el frontend: no se llama al registro si no coinciden.
    if (mode === 'register' && password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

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

  const handleGoogle = () => {
    setShowGoogleNotice(true);
  };

  const handleRecoverySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsRecoverySent(true);
  };

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setConfirmPassword('');
    setError(null);
  };

  const openRecovery = () => {
    setView('recover');
    setIsRecoverySent(false);
    setError(null);
  };

  const closeRecovery = () => {
    setView('auth');
    setIsRecoverySent(false);
    setError(null);
  };

  const isRecovering = view === 'recover';

  return (
    <AuthShell
      title="Simulacro CUP"
      subtitle={
        isRecovering
          ? 'Te ayudamos a recuperar el acceso a tu cuenta.'
          : 'Prepará tu examen de admisión con preguntas reales y seguí tu progreso.'
      }
      highlights={isRecovering ? undefined : HIGHLIGHTS}
      compact={isRecovering}
    >
      <Card className="p-6 sm:p-7">
        {isRecovering ? (
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Recuperar contraseña
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Ingresá tu correo y te enviaremos un enlace para restablecer tu contraseña.
            </p>

            {isRecoverySent ? (
              <div className="mt-6 space-y-4">
                <Alert tone="info" role="status">
                  Si el correo existe, vas a recibir un enlace en tu bandeja de entrada o spam.
                </Alert>
                <button
                  type="button"
                  onClick={closeRecovery}
                  className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-accent transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Volver a iniciar sesión
                </button>
              </div>
            ) : (
              <form className="mt-6 space-y-4" onSubmit={handleRecoverySubmit}>
                <label className="block">
                  <span className="text-sm font-medium text-foreground">Email</span>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(event) => setRecoveryEmail(event.target.value)}
                    required
                    autoComplete="email"
                    placeholder="tu@gmail.com"
                    className={INPUT_CLASSES}
                  />
                </label>

                <Button type="submit" size="lg">
                  Enviar enlace de recuperación
                </Button>

                <button
                  type="button"
                  onClick={closeRecovery}
                  className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Volver a iniciar sesión
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {mode === 'login'
                ? 'Ingresá con tu cuenta para guardar tu progreso.'
                : 'Creá tu cuenta en menos de un minuto.'}
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              {mode === 'register' && (
                <label className="block">
                  <span className="text-sm font-medium text-foreground">Nombre</span>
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
                <span className="text-sm font-medium text-foreground">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  placeholder="tu@gmail.com"
                  className={INPUT_CLASSES}
                />
              </label>

              <label className="block">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">Contraseña</span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={openRecovery}
                      className="rounded-md text-xs font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'login' ? 'Tu contraseña' : 'Elegí una contraseña'}
                  className={INPUT_CLASSES}
                />
                {mode === 'register' && (
                  <span className="mt-1.5 block text-xs text-muted-foreground">
                    Mínimo 8 caracteres.
                  </span>
                )}
              </label>

              {mode === 'register' && (
                <label className="block">
                  <span className="text-sm font-medium text-foreground">Confirmar contraseña</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Repetí tu contraseña"
                    className={INPUT_CLASSES}
                  />
                </label>
              )}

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

              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleGoogle}
                  className="w-full"
                >
                  <GoogleIcon />
                  Continuar con Google
                </Button>
                {showGoogleNotice && (
                  <p role="status" className="mt-2.5 text-xs text-muted-foreground">
                    Inicio de sesión con Google próximamente.
                  </p>
                )}
                <div className="my-5 flex items-center gap-3" role="separator" aria-label="o">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-xs font-medium text-muted-foreground">o</span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                {mode === 'login' ? '¿No tenés cuenta?' : '¿Ya tenés cuenta?'}{' '}
                <button
                  type="button"
                  onClick={switchMode}
                  className="rounded-md font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {mode === 'login' ? 'Registrate' : 'Entrá'}
                </button>
              </p>
            </form>
          </>
        )}

        {!isRecovering && (
          <p className="mt-5 text-center text-xs text-muted-foreground">
            <Link
              to="/"
              className="font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              Volver al inicio
            </Link>
          </p>
        )}
      </Card>
    </AuthShell>
  );
}
