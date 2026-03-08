import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractRegion } from './claude';
import { BoundingBox } from '@/types';

const mockBoundingBox: BoundingBox = {
  x: 0, y: 0, width: 100, height: 50, pageIndex: 0
};

global.fetch = vi.fn();

// Mock crypto.randomUUID
vi.stubGlobal('crypto', {
  ...globalThis.crypto,
  randomUUID: () => 'test-uuid-123',
});

describe('extractRegion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns TextExtraction when response has type: text', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        extraction: { type: 'text', content: 'Hello world' }
      }),
    });

    const result = await extractRegion('base64data', mockBoundingBox, 0);
    expect(result.type).toBe('text');
    if (result.type === 'text') {
      expect(result.content).toBe('Hello world');
    }
  });

  it('returns TableExtraction when response has type: table', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        extraction: {
          type: 'table',
          headers: ['Q1', 'Q2'],
          rows: [['100', '200']],
          caption: 'Revenue'
        }
      }),
    });

    const result = await extractRegion('base64data', mockBoundingBox, 0);
    expect(result.type).toBe('table');
    if (result.type === 'table') {
      expect(result.headers).toEqual(['Q1', 'Q2']);
      expect(result.rows).toEqual([['100', '200']]);
    }
  });

  it('throws error when API returns non-200', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'API key invalid' }),
    });

    await expect(extractRegion('base64data', mockBoundingBox, 0)).rejects.toThrow('API key invalid');
  });
});
