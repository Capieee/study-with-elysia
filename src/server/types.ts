import type { Env } from './env';
import type { AuthVariables } from './middleware/auth';

export type AppEnv = {
  Bindings: Env;
  Variables: AuthVariables;
};
