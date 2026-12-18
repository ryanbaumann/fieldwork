import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadSampleImageAsDataUrl, ImageValidationError } from '../image';

describe('loadSampleImageAsDataUrl', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches the sample image and converts the blob to a data URL via FileReader', async () => {
    const fakeBlob = new Blob(['fake-jpeg'], { type: 'image/jpeg' });
    mockFetch.mockResolvedValue({
      ok: true,
      blob: async () => fakeBlob,
    } as unknown as Response);

    class MockFileReader {
      result: string | ArrayBuffer | null = null;
      onloadend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.result = 'data:image/jpeg;base64,ZmFrZS1qcGVn';
        this.onloadend?.();
      }
    }

    vi.stubGlobal('FileReader', MockFileReader);

    const dataUrl = await loadSampleImageAsDataUrl('./images/optimized/women/italian-bob.jpg');
    expect(mockFetch).toHaveBeenCalledWith('./images/optimized/women/italian-bob.jpg');
    expect(dataUrl).toBe('data:image/jpeg;base64,ZmFrZS1qcGVn');
  });

  it('throws ImageValidationError when the sample request fails', async () => {
    mockFetch.mockResolvedValue({ ok: false } as unknown as Response);
    await expect(
      loadSampleImageAsDataUrl('./images/optimized/women/italian-bob.jpg')
    ).rejects.toBeInstanceOf(ImageValidationError);
  });
});
