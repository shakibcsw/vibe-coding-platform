import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const userHeader = request.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(userHeader);
    const userId = sessionUser.id;

    // Load original project with messages
    const originalProject = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!originalProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (originalProject.userId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Create the duplicate project
    const duplicateProject = await prisma.project.create({
      data: {
        name: `${originalProject.name} (Copy)`,
        userId: originalProject.userId,
        files: originalProject.files || {},
        detectedPaths: originalProject.detectedPaths || undefined,
        githubRepo: originalProject.githubRepo,
      },
    });

    // Copy messages
    if (originalProject.messages.length > 0) {
      await prisma.message.createMany({
        data: originalProject.messages.map((msg) => ({
          projectId: duplicateProject.id,
          role: msg.role,
          parts: msg.parts as any,
          createdAt: msg.createdAt,
        })),
      });
    }

    const projectWithTitle = {
      ...duplicateProject,
      title: duplicateProject.name,
      workspace: {
        ...duplicateProject,
        title: duplicateProject.name,
      },
    };

    return NextResponse.json(projectWithTitle);
  } catch (error) {
    console.error('[PROJECT_DUPLICATE]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
