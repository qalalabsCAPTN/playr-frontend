/**
 * Structured logging for Unicommerce — uses PlayR logEvent when available.
 */

import { logEvent } from '@/lib/logger';

export class UnicommerceLogger {
  private static context = 'unicommerce-integration';

  static async info(
    action: string,
    message: string,
    resourceId = 'system',
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    logEvent('info', `unicommerce.${action}`, {
      context: this.context,
      resourceId,
      message,
      ...metadata,
    });
  }

  static async warn(
    action: string,
    message: string,
    resourceId = 'system',
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    logEvent('warn', `unicommerce.${action}`, {
      context: this.context,
      resourceId,
      message,
      ...metadata,
    });
  }

  static async error(
    action: string,
    message: string,
    error: unknown,
    resourceId = 'system',
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    logEvent('error', `unicommerce.${action}.error`, {
      context: this.context,
      resourceId,
      message,
      error: errorMsg,
      stack: errorStack,
      ...metadata,
    });
  }
}
