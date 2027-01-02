const VERCEL_CONTEXT = Symbol.for('@vercel/request-context');

interface VercelGlobal {
  [VERCEL_CONTEXT]?: {
    get?: () => { waitUntil?: (task: Promise<unknown>) => void } | undefined;
  };
}

/**
 * Segura a função da Vercel até a tarefa terminar, sem atrasar a resposta. Sem
 * isso, ela pode ser congelada logo depois de responder. Fora da Vercel, não faz nada.
 */
export function waitUntil(task: Promise<unknown>): void {
  (globalThis as VercelGlobal)[VERCEL_CONTEXT]?.get?.()?.waitUntil?.(task);
}
