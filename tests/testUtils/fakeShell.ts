import contract from '../../android/bridge.contract.json';

type Handler = (args: Record<string, unknown>) => unknown;
export interface FakeShell {
  calls: { cap: string; args: Record<string, unknown> }[];
  /** The "v" of each request, in call order. */
  versions: unknown[];
}

/** Installs window.FluxShell speaking the contract transport. A handler that throws a string
 * answers with that error code. Capabilities without a handler answer with the contract example. */
export function installFakeShell(handlers: Record<string, Handler> = {}): FakeShell {
  const shell: FakeShell = { calls: [], versions: [] };
  const bridge = {
    onmessage: null as ((event: { data: string }) => void) | null,
    postMessage(raw: string) {
      const { v, id, cap, args } = JSON.parse(raw);
      shell.calls.push({ cap, args });
      shell.versions.push(v);
      let reply: Record<string, unknown>;
      try {
        const example = (contract.capabilities as Record<string, { example: unknown }>)[cap]?.example;
        const handler = handlers[cap];
        reply = { v, id, ok: true, result: handler ? handler(args) : example };
      } catch (error) {
        reply = { v, id, ok: false, error };
      }
      queueMicrotask(() => bridge.onmessage?.({ data: JSON.stringify(reply) }));
    },
  };
  (window as unknown as Record<string, unknown>)[contract.bridgeObject] = bridge;
  return shell;
}

export function removeFakeShell(): void {
  delete (window as unknown as Record<string, unknown>)[contract.bridgeObject];
}
