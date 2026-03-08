import { TextExtraction, TableExtraction, BoundingBox } from '@/types';

export async function extractRegion(
  imageBase64: string,
  boundingBox: BoundingBox,
  pageIndex: number
): Promise<TextExtraction | TableExtraction> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64 }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Extraction failed');
  }

  const { extraction } = await response.json();
  const id = crypto.randomUUID();
  const createdAt = new Date();

  if (extraction.type === 'table') {
    return {
      id,
      type: 'table',
      boundingBox,
      headers: extraction.headers || [],
      rows: extraction.rows || [],
      rawCaption: extraction.caption || undefined,
      createdAt,
    };
  } else {
    return {
      id,
      type: 'text',
      boundingBox,
      content: extraction.content || '',
      createdAt,
    };
  }
}
