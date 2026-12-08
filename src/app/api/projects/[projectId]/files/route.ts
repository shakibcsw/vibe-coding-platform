import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const body = await request.json();
    const { files } = body;

    if (!files) {
      return NextResponse.json({ error: 'Missing files' }, { status: 400 });
    }

    const project = await prisma.project.update({
      where: {
        id: projectId,
      },
      data: {
        files: files,
      },
    });

    return NextResponse.json({
      ...project,
      workspace: project,
    });
  } catch (error) {
    console.error('[PROJECT_FILES_PATCH]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
