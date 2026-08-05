import { scanEventSchema, type ScanEvent } from '@/schemas/scan-event';

/**
 * Leitor de NDJSON.
 *
 * O buffer que segura a linha parcial entre chunks e o detalhe que quase todo
 * mundo erra: um chunk de rede pode terminar no meio de um JSON, e fazer
 * JSON.parse direto no pedaco quebra a stream inteira.
 *
 * Linhas que nao validam sao IGNORADAS, nao lancam. E o que permite acrescentar
 * eventos novos numa versao futura sem quebrar uma aba aberta na v0.1.
 */
export async function* readNdjson(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ScanEvent, void, void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (!line) continue;

        const event = tryParse(line);
        if (event) yield event;
      }
    }

    // Ultima linha sem quebra final.
    const tail = buffer.trim();
    if (tail) {
      const event = tryParse(tail);
      if (event) yield event;
    }
  } finally {
    reader.releaseLock();
  }
}

function tryParse(line: string): ScanEvent | null {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return null;
  }
  const parsed = scanEventSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
