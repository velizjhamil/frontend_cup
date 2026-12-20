import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { streamTutorChat } from '../api/client';
import type { ChatMessage } from '../types/chat';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { MarkdownRenderer } from './MarkdownRenderer';

type AiTutorChatProps =
  | { mode?: 'question'; questionId: string; selectedKey: string | null; isCorrect: boolean }
  | { mode: 'subject'; subjectName: string };

function buildInitialPrompt(selectedKey: string | null, isCorrect: boolean): string {
  if (isCorrect && selectedKey) {
    return `Marqué correctamente la opción ${selectedKey}. ¿Me podés explicar paso a paso por qué es la respuesta correcta y cómo descartar las demás?`;
  }
  if (selectedKey) {
    return `Elegí la opción ${selectedKey} y me equivoqué. ¿Me explicás paso a paso cómo resolver correctamente esta pregunta?`;
  }
  return 'Dejé esta pregunta en blanco porque no estaba seguro de cómo resolverla. ¿Me guiás paso a paso?';
}

/**
 * Tutor IA con dos modos:
 * - `question` (por defecto): contextualizado a una pregunta puntual en pantallas
 *   de revisión. Dispara automáticamente la primera consulta contra `POST /api/chat`
 *   con `questionId` para que el backend inyecte el contexto oficial.
 * - `subject`: chat general por materia, sin `questionId` (el backend responde
 *   sin contexto de pregunta puntual). El panel queda abierto desde el inicio
 *   y el alumno escribe libremente sus dudas conceptuales.
 */
export function AiTutorChat(props: AiTutorChatProps) {
  const isSubjectMode = props.mode === 'subject';
  const questionId = props.mode === 'subject' ? undefined : props.questionId;

  const [isOpen, setIsOpen] = useState(isSubjectMode);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [wasCached, setWasCached] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const requestTutorTurn = async (conversation: ChatMessage[]) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setMessages(conversation);
    setStreamingContent('');
    setIsStreaming(true);
    setError(null);

    let accumulated = '';

    try {
      const { cached } = await streamTutorChat(
        { messages: conversation, questionId },
        (chunk) => {
          accumulated += chunk;
          setStreamingContent(accumulated);
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;

      if (cached) {
        setWasCached(true);
      }

      if (accumulated.trim().length > 0) {
        setMessages([...conversation, { role: 'assistant', content: accumulated }]);
      }
      setStreamingContent('');
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error ? err.message : 'No se pudo conectar con el tutor IA.';
      setError(message);
      setStreamingContent('');
    } finally {
      if (!controller.signal.aborted) {
        setIsStreaming(false);
      }
    }
  };

  const handleToggleOpen = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen && messages.length === 0 && !isStreaming && props.mode !== 'subject') {
      const firstPrompt = buildInitialPrompt(props.selectedKey, props.isCorrect);
      void requestTutorTurn([{ role: 'user', content: firstPrompt }]);
    }
  };

  const handleFollowUpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isStreaming) return;

    setInputValue('');
    void requestTutorTurn([...messages, { role: 'user', content: trimmed }]);
  };

  const placeholder =
    props.mode === 'subject' ? `Preguntá algo sobre ${props.subjectName}…` : 'Preguntá una duda sobre este paso…';

  return (
    <div className="space-y-3">
      {!isSubjectMode && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleOpen}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-border bg-muted px-4 py-2.5 text-sm font-bold text-primary transition-colors duration-150 hover:border-secondary hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
          >
            {isOpen ? (
              <Bot className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isOpen ? 'Ocultar tutor IA' : 'Explícame esta pregunta con IA'}</span>
          </button>

          {isOpen && wasCached && (
            <Badge tone="info">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Explicación instantánea (caché)
            </Badge>
          )}
        </div>
      )}

      {isOpen && (
        <div className="space-y-3 rounded-2xl border border-border bg-muted/50 p-3 sm:p-4">
          <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {messages.length === 0 && !isStreaming && props.mode === 'subject' && (
              <div className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-3.5 py-3 text-sm text-muted-foreground">
                <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                <p>Escribí tu consulta sobre {props.subjectName} para empezar.</p>
              </div>
            )}

            {messages.map((msg, index) => (
              <div
                key={`${msg.role}-${index}`}
                className={
                  msg.role === 'user'
                    ? 'ml-6 rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm text-primary-foreground'
                    : 'mr-2 rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-card-foreground shadow-sm'
                }
              >
                {msg.role === 'user' ? (
                  <p className="leading-relaxed">{msg.content}</p>
                ) : (
                  <MarkdownRenderer content={msg.content} />
                )}
              </div>
            ))}

            {isStreaming && (
              <div className="mr-2 rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm text-card-foreground shadow-sm">
                {streamingContent ? (
                  <div>
                    <MarkdownRenderer content={streamingContent} />
                    <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-signal align-middle" />
                  </div>
                ) : (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Bot className="h-4 w-4 animate-pulse" aria-hidden="true" />
                    <span className="animate-pulse">Pensando explicación paso a paso…</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <Alert tone="danger" role="alert">
              {error}
            </Alert>
          )}

          <form onSubmit={handleFollowUpSubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={placeholder}
              disabled={isStreaming}
              className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-border bg-background px-4 py-2.5 text-base text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/70 focus:border-signal focus:ring-4 focus:ring-signal/20 disabled:opacity-60 sm:text-sm"
            />
            <button
              type="submit"
              disabled={isStreaming || inputValue.trim().length === 0}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
