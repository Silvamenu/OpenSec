import { describe, expect, it } from 'vitest';
import { readNdjson } from './ndjson';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(chunks: string[]) {
  const events = [];
  for await (const event of readNdjson(streamOf(chunks))) events.push(event);
  return events;
}

const HEARTBEAT = JSON.stringify({ type: 'heartbeat', t: 1 });
const START = JSON.stringify({ type: 'analyzer:start', id: 'tls', labelKey: 'analyzers.tls' });

describe('readNdjson', () => {
  it('le eventos separados por quebra de linha', async () => {
    const events = await collect([`${HEARTBEAT}\n${START}\n`]);
    expect(events).toHaveLength(2);
    expect(events[0]!.type).toBe('heartbeat');
    expect(events[1]!.type).toBe('analyzer:start');
  });

  // O bug que quase todo mundo entrega: um chunk de rede pode terminar no meio
  // de um JSON, e fazer parse do pedaco quebra a stream inteira.
  it('remonta uma linha partida entre chunks', async () => {
    const middle = Math.floor(START.length / 2);
    const events = await collect([START.slice(0, middle), `${START.slice(middle)}\n`]);
    expect(events).toHaveLength(1);
    expect(events[0]!.type).toBe('analyzer:start');
  });

  it('remonta uma linha partida em tres pedacos', async () => {
    const events = await collect([START.slice(0, 10), START.slice(10, 25), `${START.slice(25)}\n`]);
    expect(events).toHaveLength(1);
  });

  it('entrega a ultima linha mesmo sem quebra final', async () => {
    const events = await collect([HEARTBEAT]);
    expect(events).toHaveLength(1);
  });

  it('ignora linhas vazias', async () => {
    const events = await collect([`\n\n${HEARTBEAT}\n\n`]);
    expect(events).toHaveLength(1);
  });

  it('ignora JSON invalido sem interromper a stream', async () => {
    const events = await collect([`nao e json\n${HEARTBEAT}\n`]);
    expect(events).toHaveLength(1);
    expect(events[0]!.type).toBe('heartbeat');
  });

  // E o que permite acrescentar eventos na v0.2 sem quebrar uma aba aberta na v0.1.
  it('ignora eventos de tipo desconhecido', async () => {
    const unknown = JSON.stringify({ type: 'algo:novo', payload: 1 });
    const events = await collect([`${unknown}\n${HEARTBEAT}\n`]);
    expect(events).toHaveLength(1);
    expect(events[0]!.type).toBe('heartbeat');
  });

  it('ignora evento com formato invalido para o tipo declarado', async () => {
    const malformed = JSON.stringify({ type: 'analyzer:start' }); // faltam id e labelKey
    const events = await collect([`${malformed}\n${HEARTBEAT}\n`]);
    expect(events).toHaveLength(1);
  });

  it('lida com stream vazia', async () => {
    expect(await collect([])).toEqual([]);
  });
});
