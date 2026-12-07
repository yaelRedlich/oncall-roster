// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, ClientErrorCode, httpClient } from '../../src/api/httpClient';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** The value a rejected request throws. */
function failure(request: Promise<unknown>): Promise<unknown> {
  return request.then(
    () => {
      throw new Error('Expected the request to fail');
    },
    (error: unknown) => error,
  );
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('httpClient', () => {
  it('sends JSON with cookies and returns the parsed body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { data: { id: '1' } }));

    const result = await httpClient('/shifts', {
      method: 'POST',
      body: { memberId: 'm1' },
      query: { page: 2, memberId: undefined },
    });

    expect(result).toEqual({ data: { id: '1' } });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/shifts?page=2',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: 'm1' }),
      }),
    );
  });

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(httpClient('/shifts/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it("turns the server's error shape into an ApiError", async () => {
    const details = [{ path: 'end', message: 'End must be after start' }];
    fetchMock.mockResolvedValue(
      jsonResponse(409, { error: { code: 'SHIFT_OVERLAP', message: 'Overlaps', details } }),
    );

    const error = await failure(httpClient('/shifts'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'SHIFT_OVERLAP',
      message: 'Overlaps',
      details,
    });
  });

  it('uses a generic error when the body is not the error shape', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));
    await expect(failure(httpClient('/shifts'))).resolves.toMatchObject({
      status: 502,
      code: ClientErrorCode.Unknown,
    });
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(failure(httpClient('/shifts'))).resolves.toMatchObject({
      status: 0,
      code: ClientErrorCode.Network,
    });
  });

  it('reports a timeout', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    fetchMock.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'));

    await expect(failure(httpClient('/shifts'))).resolves.toMatchObject({
      status: 0,
      code: ClientErrorCode.Timeout,
    });
  });

  it('rethrows a cancellation by the caller unchanged', async () => {
    const controller = new AbortController();
    controller.abort();
    const abortError = new DOMException('Aborted', 'AbortError');
    fetchMock.mockRejectedValue(abortError);

    await expect(failure(httpClient('/shifts', { signal: controller.signal }))).resolves.toBe(
      abortError,
    );
  });
});
