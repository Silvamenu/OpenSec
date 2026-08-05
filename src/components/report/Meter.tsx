import { cn } from '@/lib/cn';

/**
 * Barras do relatorio.
 *
 * A primeira versao desenhava a barra com blocos Unicode ("████░░"). Parecia
 * boa ideia — a mesma funcao servia terminal, imagem OG e tela — mas no
 * navegador esses glifos caem em fontes de fallback e renderizam como blocos
 * hachurados, com altura irregular e emenda visivel entre eles. Barra de
 * progresso e geometria, nao tipografia.
 *
 * Aqui a barra e feita de elementos reais: o segmentado usa flex (cada segmento
 * e uma div), o continuo usa largura percentual. Ambos herdam a cor do estado
 * via CSS custom property, entao a mesma peca serve nota geral e categoria.
 */

export type MeterTone = 'ok' | 'warn' | 'fail' | 'muted';

const TONE_VAR: Record<MeterTone, string> = {
  ok: 'var(--color-ok)',
  warn: 'var(--color-warn)',
  fail: 'var(--color-fail)',
  muted: 'var(--color-fg-subtle)',
};

export function toneForScore(score: number | null): MeterTone {
  if (score === null) return 'muted';
  if (score >= 80) return 'ok';
  if (score >= 55) return 'warn';
  return 'fail';
}

/**
 * Barra segmentada. Cada segmento vale 100/segments pontos; o ultimo segmento
 * parcialmente preenchido recebe opacidade proporcional, para que 47 e 50 nao
 * apareçam identicos.
 */
export function SegmentedMeter(props: {
  score: number | null;
  segments?: number;
  tone?: MeterTone;
  className?: string;
  'aria-hidden'?: boolean;
}) {
  const segments = props.segments ?? 20;
  const tone = props.tone ?? toneForScore(props.score);
  const color = TONE_VAR[tone];
  const value = Math.max(0, Math.min(100, props.score ?? 0));
  const exact = (value / 100) * segments;
  const full = Math.floor(exact);
  const partial = exact - full;

  return (
    <div
      className={cn('flex h-2 w-full items-stretch gap-[2px]', props.className)}
      role={props['aria-hidden'] ? undefined : 'meter'}
      aria-hidden={props['aria-hidden']}
      aria-valuenow={props.score ?? undefined}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: segments }, (_, index) => {
        const fill = index < full ? 1 : index === full ? partial : 0;
        return (
          <span
            key={index}
            className="flex-1 rounded-[2px] transition-[background-color,opacity] duration-500"
            style={{
              backgroundColor: fill > 0 ? color : 'var(--color-border)',
              opacity: fill > 0 ? Math.max(0.35, fill) : 1,
              boxShadow: fill === 1 ? `0 0 8px -2px ${color}` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

/** Barra continua, com brilho sutil na ponta. Usada no cabecalho do relatorio. */
export function ProgressMeter(props: {
  score: number | null;
  tone?: MeterTone;
  className?: string;
  showTicks?: boolean;
}) {
  const tone = props.tone ?? toneForScore(props.score);
  const color = TONE_VAR[tone];
  const value = Math.max(0, Math.min(100, props.score ?? 0));

  return (
    <div className={cn('relative w-full', props.className)}>
      <div className="bg-border/70 relative h-2.5 w-full overflow-hidden rounded-full">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${value}%`,
            background: `linear-gradient(90deg,
              color-mix(in oklch, ${color} 55%, transparent) 0%,
              ${color} 78%,
              color-mix(in oklch, ${color} 82%, white) 100%)`,
            boxShadow: `0 0 14px -3px ${color}`,
          }}
        />
      </div>

      {/* Marcas nas fronteiras das faixas de nota (55, 70, 80, 90): dao escala
          ao numero, senao "73" nao diz se esta perto de subir de faixa. */}
      {props.showTicks && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-2.5" aria-hidden>
          {[55, 70, 80, 90].map((tick) => (
            <span
              key={tick}
              className="absolute top-0 h-full w-px bg-[var(--color-bg)]/70"
              style={{ left: `${tick}%` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
