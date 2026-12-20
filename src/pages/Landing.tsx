import { Link, useNavigate } from 'react-router-dom';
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
      <Card className="p-6 sm:p-7">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Empezá a practicar
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Entrá con tu cuenta o probá sin registrarte.
        </p>

        <div className="mt-6 space-y-3">
          {user ? (
            <Button type="button" size="lg" onClick={() => navigate('/dashboard')}>
              Ir al inicio
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={() => navigate('/login')}>
              Entrar
            </Button>
          )}

          <Button type="button" variant="outline" size="lg" onClick={startAsGuest}>
            Probar como invitado
          </Button>
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
          Como invitado tus intentos se guardan solo en este dispositivo.{' '}
          <Link
            to="/login"
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Crear una cuenta
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
