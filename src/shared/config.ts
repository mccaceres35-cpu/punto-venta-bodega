// Configuración por entorno (Unidad 1 · historia H2.2).
// Equivale a la "compilación condicional" (#ifdef DEBUG) de C: el mismo código se comporta
// distinto según las variables de entorno, y en producción DEBUG queda desactivado siempre.

export interface Config {
  port: number;
  databaseUrl: string;
  debug: boolean;
  isProduction: boolean;
}

function required(name: string, env: NodeJS.ProcessEnv): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.`);
  }
  return value;
}

/** El modo DEBUG solo puede activarse fuera de producción (NODE_ENV !== 'production'). */
export function isDebugEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== 'production' && env.DEBUG === 'true';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const isProduction = env.NODE_ENV === 'production';
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: required('DATABASE_URL', env),
    debug: isDebugEnabled(env),
    isProduction,
  };
}
