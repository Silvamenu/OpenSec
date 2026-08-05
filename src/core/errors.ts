/** Taxonomia de erros do scan. O codigo e estavel e vai para o evento NDJSON. */

export class ScanError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ScanError';
  }
}

export class RequestBudgetExceededError extends ScanError {
  constructor(limit: number) {
    super('REQUEST_BUDGET_EXCEEDED', `Limite de ${limit} requisicoes por scan atingido.`);
  }
}

export class DnsBudgetExceededError extends ScanError {
  constructor(limit: number) {
    super('DNS_BUDGET_EXCEEDED', `Limite de ${limit} consultas DNS por scan atingido.`);
  }
}

export class ScanTimeoutError extends ScanError {
  constructor() {
    super('SCAN_TIMEOUT', 'O tempo limite do scan foi atingido.');
  }
}

export class TargetUnreachableError extends ScanError {
  constructor(detail: string) {
    super('TARGET_UNREACHABLE', `Nao foi possivel alcancar o alvo: ${detail}`);
  }
}

export function errorCodeOf(err: unknown): string {
  if (err instanceof ScanError) return err.code;
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  return 'INTERNAL_ERROR';
}

export function errorMessageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
