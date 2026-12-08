import { NextRequest, NextResponse } from 'next/server';
import { ai } from '@/llm/client';
import { CHAT_MODEL_ID } from '@/llm/constants';
import { consumeCredits } from '@/lib/credits';

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const userHeader = req.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(userHeader);
    const userId = sessionUser.id;

    // Consume credits before generating response
    try {
      await consumeCredits(userId, 500);
    } catch (e: any) {
      return NextResponse.json({ error: e.message || 'Insufficient credits' }, { status: 403 });
    }

    const { instructions, selectedText, fileName, fullContent, fromLine, toLine } =
      await req.json();

    const prompt = `
    You are an expert code editor. Your task is to perform a "Quick Edit" on a specific selection of code.
    
    FILE: ${fileName}
    SELECTION (Line ${fromLine} to ${toLine}):
    \`\`\`
    ${selectedText}
    \`\`\`
    
    INSTRUCTIONS: ${instructions}
    
    FULL CONTEXT:
    \`\`\`
    ${fullContent}
    \`\`\`
    
    RESPONSE RULES:
    1. Respond ONLY with the NEW code for the selected area.
    2. Do NOT include any explanations, markdown code blocks, or file headers.
    3. Maintain the same indentation as the surrounding code.
    4. If the instruction implies adding code after or before, include the original selection plus the new code as needed to match the selection replacement logic.
  `;

    const responseStream = await ai.models.generateContentStream({
      model: CHAT_MODEL_ID,
      contents: prompt,
    });

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of responseStream) {
            if (chunk.text) {
              controller.enqueue(encoder.encode(chunk.text));
            }
          }
        } catch (e) {
          controller.error(e);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Quick Edit error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
