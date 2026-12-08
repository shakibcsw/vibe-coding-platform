import { streamText } from '@/llm/streamText';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { consumeCredits } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const userHeader = req.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(userHeader);
    const userId = sessionUser.id;

    const { messages, projectId } = await req.json();

    // Consume credits before saving and starting response
    try {
      await consumeCredits(userId, 1000);
    } catch (e: any) {
      return NextResponse.json({ error: e.message || 'Insufficient credits' }, { status: 403 });
    }

    // Save user message if projectId is provided and verified
    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });
      if (!project || project.userId !== userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const lastMessage = messages[messages.length - 1];
      if (lastMessage && lastMessage.role.toLowerCase() === 'user') {
        await prisma.message.create({
          data: {
            projectId,
            role: 'user',
            parts: lastMessage.parts || [
              { type: 'text', text: lastMessage.content || getMessageText(lastMessage) },
            ],
          },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Chat POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const userHeader = req.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(userHeader);
    const userId = sessionUser.id;

    const projectId = req.nextUrl.searchParams.get('projectId');
    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Fetch the project and verify it exists and belongs to this user
    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (project.userId !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const responseStream = await streamText(project.messages, {
      context: {
        userId,
        projectId,
      },
      onFinish: async ({ content, parts }) => {
        if (projectId) {
          await prisma.message.create({
            data: {
              projectId,
              role: 'assistant',
              parts: parts || [{ type: 'text', text: content }],
            },
          });
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        // Required SSE Content-Type
        'Content-Type': 'text/event-stream; charset=utf-8',
        // Prevent browser-side caching
        'Cache-Control': 'no-cache, no-transform',
        // Persistent Connection
        Connection: 'keep-alive',
        // Bypass buffering on reverse proxies (e.g. Nginx, Cloudflare)
        'X-Accel-Buffering': 'no',
        // Stop the browser from sniffing the MIME type (which causes buffering)
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: any) {
    console.error('Chat GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Helper to extract text from messages
function getMessageText(m: any) {
  if (m.content) return m.content;
  if (m.parts && Array.isArray(m.parts)) {
    return m.parts
      .filter((p: any) => p.type === 'text')
      .map((p: any) => p.text)
      .join('');
  }
  return '';
}
