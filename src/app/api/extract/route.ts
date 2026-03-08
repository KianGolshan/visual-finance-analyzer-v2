import Anthropic from '@anthropic-ai/sdk';
import { NextRequest } from 'next/server';

const SYSTEM_PROMPT = `You are a document extraction assistant.
You receive a cropped image of a section from a financial document.
Determine if the content is primarily TEXT or a DATA TABLE/CHART.

Respond ONLY with valid JSON. No preamble. No markdown fences.

If TEXT:
{"type":"text","content":"exact extracted text preserving line breaks"}

If TABLE or STRUCTURED DATA:
{"type":"table","caption":"table title if visible or null","headers":["col1","col2"],"rows":[["val1","val2"],["val3","val4"]]}

Rules:
- For tables: extract ALL rows and columns visible. Preserve numeric formatting.
- For text: preserve paragraph structure with \\n. Do not summarize — extract verbatim.
- If the image contains both text and a table, classify by the dominant content type.
- If the image is a chart/graph with no extractable data table, return: {"type":"text","content":"[Chart: description of what the chart shows]"}`;

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { imageBase64 } = await request.json();

    if (!imageBase64) {
      return Response.json({ error: 'imageBase64 required' }, { status: 400 });
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [{
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/png',
            data: imageBase64,
          }
        }, {
          type: 'text',
          text: 'Extract the content from this document region.'
        }]
      }]
    });

    const textContent = response.content.find(c => c.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    let parsed;
    try {
      // Remove markdown fences if present
      let jsonStr = textContent.text.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/^```[a-z]*\n?/, '').replace(/\n?```$/, '');
      }
      parsed = JSON.parse(jsonStr);
    } catch {
      // Fall back to text extraction
      parsed = { type: 'text', content: textContent.text };
    }

    return Response.json({ extraction: parsed });
  } catch (error) {
    console.error('Extraction error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Extraction failed' },
      { status: 500 }
    );
  }
}
