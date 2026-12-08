// Pruebas unitarias de configuración por entorno y modo DEBUG (historia H2.2).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isDebugEnabled, loadConfig } from '../../src/shared/config.ts';
import { logger } from '../../src/shared/logger.ts';

const originalNodeEnv = process.env.NODE_ENV;
const originalDebug = process.env.DEBUG;

afterEach(() => {
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }
  if (originalDebug === undefined) {
    delete process.env.DEBUG;
  } else {
    process.env.DEBUG = originalDebug;
  }
  vi.restoreAllMocks();
});

describe('Configuración por entorno y modo DEBUG', () => {
  it('activa DEBUG solo cuando NODE_ENV !== production y DEBUG=true', () => {
    expect(isDebugEnabled({ NODE_ENV: 'development', DEBUG: 'true' })).toBe(true);
    expect(isDebugEnabled({ DEBUG: 'true' })).toBe(true);
    expect(isDebugEnabled({ NODE_ENV: 'development', DEBUG: 'false' })).toBe(false);
    expect(isDebugEnabled({ NODE_ENV: 'production', DEBUG: 'true' })).toBe(false);
  });

  it('loadConfig fuerza debug=false en producción aunque DEBUG=true', () => {
    const prod = loadConfig({
      PORT: '4000',
      DATABASE_URL: 'postgres://app:app@localhost:5433/app',
      NODE_ENV: 'production',
      DEBUG: 'true',
    });
    expect(prod).toEqual({
      port: 4000,
      databaseUrl: 'postgres://app:app@localhost:5433/app',
      debug: false,
      isProduction: true,
    });

    const dev = loadConfig({
      DATABASE_URL: 'postgres://app:app@localhost:5433/app',
      NODE_ENV: 'development',
      DEBUG: 'true',
    });
    expect(dev.debug).toBe(true);
    expect(dev.isProduction).toBe(false);
  });

  it('logger.debug no registra nada en producción incluso con DEBUG=true', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    process.env.NODE_ENV = 'production';
    process.env.DEBUG = 'true';
    logger.debug('mensaje oculto en producción');
    expect(logSpy).not.toHaveBeenCalled();

    process.env.NODE_ENV = 'development';
    process.env.DEBUG = 'true';
    logger.debug('mensaje visible en desarrollo');
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0]?.[0]).toContain('DEBUG mensaje visible en desarrollo');
  });
});
