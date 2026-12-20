import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogIn, PlayCircle, Sparkles } from 'lucide-react';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { getSessionUser, useSession } from '../lib/auth-client';
import { useGuestStore } from '../store/useGuestStore';

/**
 * Pantalla 1 de docs/PRODUCT.md: qué es el simulacro y las dos entradas
 * ("Entrar" con cuenta o "Probar como invitado").
 */
export default function Landing() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const user = getSessionUser(session);
  const enterAsGuest = useGuestStore((state) => state.enterAsGuest);

  const startAsGuest = () => {
    enterAsGuest();
    navigate('/dashboard');
  };

  return (
    <AuthShell
      title="Simulacro CUP"
      subtitle="Practicá Inglés, Computación, Matemáticas y Física con preguntas del examen de admisión, y seguí tu progreso."
      showSubjects
    >
      <Card className="p-6 sm:p-8">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
          Empezá a practicar
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Entrá con tu cuenta o probá sin registrarte.
        </p>

        <div className="mt-6 space-y-3">
          {user ? (
            <Button type="button" size="lg" onClick={() => navigate('/dashboard')}>
              <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
              Ir a mi dashboard
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={() => navigate('/login')}>
              <LogIn className="h-5 w-5" aria-hidden="true" />
              Entrar
            </Button>
          )}

          <Button type="button" variant="outline" size="lg" onClick={startAsGuest}>
            <PlayCircle className="h-5 w-5" aria-hidden="true" />
            Probar como invitado
          </Button>
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
          Como invitado tus intentos se guardan solo en este dispositivo.{' '}
          <Link
            to="/login"
            className="font-bold text-primary underline-offset-2 hover:underline"
          >
            Crear una cuenta
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
