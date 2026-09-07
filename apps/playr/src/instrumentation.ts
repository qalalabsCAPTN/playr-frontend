import { validateEnvironment } from './lib/env/validate';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      validateEnvironment();
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
}
