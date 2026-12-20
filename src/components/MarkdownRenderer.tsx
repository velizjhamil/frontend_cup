import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

type MarkdownRendererProps = {
  /** Texto en Markdown. Si viene vacío no renderiza nada. */
  content: string;
  /**
   * `block` para enunciados (puede tener párrafos, listas, fórmulas en bloque).
   * `inline` para textos cortos como las opciones: evita `<p>`/`<div>` dentro
   * de un `<label>`, que rompe la asociación del radio con su texto.
   */
  variant?: 'block' | 'inline';
  className?: string;
};

/**
 * KaTeX con `throwOnError: false`: una fórmula mal escrita se muestra en rojo
 * en vez de tirar el render del examen entero. Un alumno rindiendo no puede
 * quedarse sin pantalla porque una pregunta trae un `$` de más.
 */
const rehypePlugins: NonNullable<Options['rehypePlugins']> = [
  [rehypeKatex, { throwOnError: false, errorColor: '#b91c1c' }],
];

const remarkPlugins: NonNullable<Options['remarkPlugins']> = [remarkMath];

/**
 * En modo inline se reemplaza el párrafo por un `<span>`: react-markdown
 * siempre envuelve el texto en `<p>`, y un `<p>` adentro de un `<label>` es
 * HTML inválido (el navegador lo reordena y el click deja de marcar el radio).
 */
const inlineComponents: Components = {
  p: 'span',
};

/**
 * Matemática en línea `$...$` (excluye bloques `$$...$$`).
 */
const INLINE_MATH_PATTERN = /(?<!\$)\$(?!\$)([^$\n]+?)\$(?!\$)/g;
const FRACTION_PATTERN = /\\frac\b/;

function withDisplayStyle(expression: string): string {
  const trimmed = expression.trim();
  return /\\displaystyle\b/.test(trimmed) ? trimmed : '\\displaystyle ' + trimmed;
}

/**
 * Enunciados y explicaciones: las ecuaciones principales con fracción
 * (`$...$` con `\\frac` y `=`) se promueven a bloque centrado; cualquier
 * otra fracción en línea se fuerza a `\\displaystyle` para que no se aplaste.
 */
function prepareBlockMath(content: string): string {
  const normalized = content.replace(/^[ \t]*\$\$([^\n$]+?)\$\$[ \t]*$/gm, (_match, expression: string) => {
    return '$$\n' + expression.trim() + '\n$$';
  });

  return normalized
    .split('\n')
    .map((line) => {
      // En listas, citas, tablas o títulos no se rompe la estructura markdown.
      const isStructural = /^\s*(?:[-*+]\s|\d+[.)]\s|#{1,6}\s|\||>)/.test(line);
      return line.replace(INLINE_MATH_PATTERN, (match: string, expression: string) => {
        if (!FRACTION_PATTERN.test(expression)) return match;
        if (!isStructural && expression.includes('=')) {
          return '\n\n$$\n' + expression.trim() + '\n$$\n\n';
        }
        return '$' + withDisplayStyle(expression) + '$';
      });
    })
    .join('\n');
}

/** Opciones de respuesta: no se puede abrir bloque dentro de un <label>. */
function prepareInlineMath(content: string): string {
  return content.replace(INLINE_MATH_PATTERN, (match: string, expression: string) => {
    if (!FRACTION_PATTERN.test(expression)) return match;
    return '$' + withDisplayStyle(expression) + '$';
  });
}


/**
 * Renderiza el contenido de las preguntas: Markdown + matemáticas del CUP.
 *
 * No se habilita `rehype-raw`, así que el HTML embebido en el banco se ignora
 * en vez de ejecutarse. Las fórmulas aceptan `$...$` (en línea) y `$$...$$`.
 */
export function MarkdownRenderer({
  content,
  variant = 'block',
  className = '',
}: MarkdownRendererProps) {
  if (content.trim() === '') return null;

  if (variant === 'inline') {
    const preparedInline = prepareInlineMath(content);
    return (
      <span className={`markdown-inline ${className}`.trim()}>
        <ReactMarkdown
          remarkPlugins={remarkPlugins}
          rehypePlugins={rehypePlugins}
          components={inlineComponents}
          skipHtml
        >
          {preparedInline}
        </ReactMarkdown>
      </span>
    );
  }

  const preparedBlock = prepareBlockMath(content);

  return (
    <div className={`markdown-body ${className}`.trim()}>
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} skipHtml>
        {preparedBlock}
      </ReactMarkdown>
    </div>
  );
}
