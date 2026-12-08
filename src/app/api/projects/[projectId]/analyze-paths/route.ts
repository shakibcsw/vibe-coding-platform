import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { analyzeProjectPaths } from '@/llm/path-analysis';
import { headers } from 'next/headers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId } = await params;

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project || project.userId !== session.user.id) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Perform analysis
    const paths = await analyzeProjectPaths(project.files as Record<string, any>);

    // Save to database
    const updatedProject = await prisma.project.update({
      where: { id: projectId },
      data: {
        detectedPaths: paths,
      },
    });

    return NextResponse.json({ paths: updatedProject.detectedPaths });
  } catch (error) {
    console.error('Failed to analyze project paths:', error);
    return NextResponse.json({ error: 'Failed to analyze project paths' }, { status: 500 });
  }
}
