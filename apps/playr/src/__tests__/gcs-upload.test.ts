import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  __resetGcsTokenCacheForTests,
  publicObjectUrl,
  uploadPublicObject,
} from '../lib/storage/gcs-upload';

const fetchMock = vi.fn();

describe('GCS personalization upload', () => {
  beforeEach(() => {
    __resetGcsTokenCacheForTests();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds public URLs on the media bucket', () => {
    expect(publicObjectUrl('playr/personalizations/1-a b.png')).toBe(
      'https://storage.googleapis.com/streetplayr-production-media/playr/personalizations/1-a%20b.png',
    );
  });

  it('returns null without GCP credentials so callers can fall back locally', async () => {
    fetchMock.mockRejectedValueOnce(new Error('getaddrinfo ENOTFOUND metadata.google.internal'));
    await expect(uploadPublicObject('playr/personalizations/x.png', Buffer.from('x'), 'image/png')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uploads with the metadata-server token and returns the public URL', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 })))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    const url = await uploadPublicObject('playr/personalizations/x.png', Buffer.from('png'), 'image/png');

    expect(url).toBe('https://storage.googleapis.com/streetplayr-production-media/playr/personalizations/x.png');
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(String(tokenUrl)).toContain('metadata.google.internal');
    expect(tokenInit.headers['Metadata-Flavor']).toBe('Google');
    const [uploadUrl, uploadInit] = fetchMock.mock.calls[1];
    expect(String(uploadUrl)).toBe(
      'https://storage.googleapis.com/upload/storage/v1/b/streetplayr-production-media/o?uploadType=media&name=playr%2Fpersonalizations%2Fx.png',
    );
    expect(uploadInit.method).toBe('POST');
    expect(uploadInit.headers.Authorization).toBe('Bearer tok');
    expect(uploadInit.headers['Content-Type']).toBe('image/png');
  });

  it('reuses the cached token across uploads', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 })))
      .mockResolvedValue(new Response('{}', { status: 200 }));

    await uploadPublicObject('a.png', Buffer.from('a'), 'image/png');
    await uploadPublicObject('b.png', Buffer.from('b'), 'image/png');

    const metadataCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('metadata.google.internal'));
    expect(metadataCalls).toHaveLength(1);
  });

  it('throws on a failed upload instead of returning a dead URL', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 })))
      .mockResolvedValueOnce(new Response('forbidden', { status: 403 }));

    await expect(uploadPublicObject('x.png', Buffer.from('x'), 'image/png')).rejects.toThrow('GCS upload failed (403)');
  });
});
