import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { AttemptReviewView } from '../components/AttemptReviewView';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { useSimulationStore, type CompletedSimulationResult } from '../store/useSimulationStore';

function isCompletedResult(value: unknown): value is CompletedSimulationResult {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<CompletedSimulationResult>;
  return (
    typeof candidate.evaluation === 'object' &&
    candidate.evaluation !== null &&
    Array.isArray(candidate.evaluation.results) &&
    Array.isArray(candidate.questions)
  );
}

/**
 * Pantalla 6/7 de docs/PRODUCT.md: resultados oficiales del simulacro y
 * revisión pregunta por pregunta con solución, explicación y KaTeX.
 */
export default function Results() {
  const location = useLocation();
  const navigate = useNavigate();
  const storedResult = useSimulationStore((state) => state.lastResult);

  const routeResult = isCompletedResult(location.state) ? location.state : null;
  const activeResult = routeResult ?? storedResult;

  if (!activeResult) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4 py-10">
        <EmptyState
          icon={ClipboardList}
          title="Todavía no hay resultados"
          description="Finalizá un simulacro para ver tu puntaje oficial y la revisión detallada."
          action={
            <Button type="button" onClick={() => navigate('/simulation')}>
              Ir a simulacro
            </Button>
          }
          footer={
            <Link
              to="/dashboard"
              className="text-sm font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              Volver al inicio
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <AttemptReviewView
      evaluation={activeResult.evaluation}
      questions={activeResult.questions}
    />
  );
}
