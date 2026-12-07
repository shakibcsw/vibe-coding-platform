import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AppType, getTemplateByType } from '@/lib/workspace-registry';
import { getInitialFiles } from '@/lib/starters';

export async function GET(request: NextRequest) {
  try {
    const userHeader = request.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = JSON.parse(userHeader);
    const userId = user.id;

    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 401 });
    }

    const limit = parseInt(request.nextUrl.searchParams.get('limit') || '20');
    const skip = parseInt(request.nextUrl.searchParams.get('skip') || '0');
    const search = request.nextUrl.searchParams.get('search') || '';

    const projects = await prisma.project.findMany({
      where: {
        userId: userId,
        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      },
      take: limit,
      skip: skip,
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const projectsWithTitle = projects.map((project) => ({
      ...project,
      title: project.name,
    }));

    return NextResponse.json(projectsWithTitle);
  } catch (error) {
    console.error('[PROJECTS_GET]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const userHeader = request.headers.get('x-user');
    if (!userHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = JSON.parse(userHeader);
    const userId = user.id;

    if (!userId) {
      return NextResponse.json({ error: 'User ID not found' }, { status: 401 });
    }

    const body = await request.json();
    const { name, title, app_type, files } = body;
    const projectName = name || title;

    if (!projectName) {
      return NextResponse.json({ error: 'Missing name or title' }, { status: 400 });
    }

    const type = (app_type || AppType.VITE_APP) as AppType;
    const template = getTemplateByType(type);
    if (!template) {
      return NextResponse.json({ error: 'Invalid app type' }, { status: 400 });
    }

    let initialFiles = files;
    if (!initialFiles) {
      initialFiles = {};
    }

    const project = await prisma.project.create({
      data: {
        name: projectName,
        userId,
        files: initialFiles,
      },
    });

    const projectWithTitle = {
      ...project,
      title: project.name,
      workspace: {
        ...project,
        title: project.name,
      },
    };

    // Return project directly AND wrapped under 'workspace' to satisfy all consumers
    return NextResponse.json(projectWithTitle);
  } catch (error) {
    console.error('[PROJECTS_POST]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
