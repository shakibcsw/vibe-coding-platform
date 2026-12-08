import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;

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

    const projectWithTitle = {
      ...project,
      title: project.name,
      workspace: {
        ...project,
        title: project.name,
      },
    };

    return NextResponse.json(projectWithTitle);
  } catch (error) {
    console.error('[PROJECT_GET]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const body = await request.json();
    const { name, title } = body;
    const projectName = name || title;

    if (!projectName) {
      return NextResponse.json({ error: 'Name or title is required' }, { status: 400 });
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: { name: projectName },
    });

    const projectWithTitle = {
      ...project,
      title: project.name,
      workspace: {
        ...project,
        title: project.name,
      },
    };

    return NextResponse.json(projectWithTitle);
  } catch (error) {
    console.error('[PROJECT_PATCH]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;

    await prisma.project.delete({
      where: { id: projectId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[PROJECT_DELETE]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
