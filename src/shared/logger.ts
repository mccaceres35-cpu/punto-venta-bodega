// Registro mínimo. `debug` solo escribe cuando NODE_ENV !== 'production' y DEBUG=true (H2.2).
// En producción no debe aparecer ningún mensaje de depuración, incluso si DEBUG=true.
import { isDebugEnabled } from './config.ts';

function stamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string): void {
    console.log(`${stamp()} INFO  ${message}`);
  },
  error(message: string, error?: unknown): void {
    console.error(`${stamp()} ERROR ${message}`, error ?? '');
  },
  debug(message: string): void {
    if (isDebugEnabled()) {
      console.log(`${stamp()} DEBUG ${message}`);
    }
  },
};
