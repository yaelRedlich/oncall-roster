import { notifications } from '@mantine/notifications';
import { ApiError, type ErrorDetail } from '../api/httpClient';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

/** A readable explanation of a failed request, including field-level validation messages. */
export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return FALLBACK_MESSAGE;

  const details = Array.isArray(error.details) ? error.details.filter(isErrorDetail) : [];
  if (details.length === 0) return error.message;
  return details.map(({ path, message }) => (path ? `${path}: ${message}` : message)).join(' • ');
}

export function showError(error: unknown, title = 'Something went wrong'): void {
  notifications.show({ color: 'red', title, message: getErrorMessage(error) });
}

export function showSuccess(message: string): void {
  notifications.show({ color: 'green', message });
}

function isErrorDetail(value: unknown): value is ErrorDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string' &&
    'path' in value &&
    typeof value.path === 'string'
  );
}
