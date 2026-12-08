import { Type } from '@google/genai';
import prisma from '../../lib/prisma';

export const createFileTool = {
  name: 'createFile',
  description: 'Create a new file in the project workspace with the specified content.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      filePath: {
        type: Type.STRING,
        description: 'The relative path of the file to create (e.g. "src/components/Button.tsx").',
      },
      content: {
        type: Type.STRING,
        description: 'The initial content of the file.',
      },
    },
    required: ['filePath', 'content'],
  },
  execute: async (
    { filePath, content }: { filePath: string; content: string },
    { projectId }: { projectId: string },
  ) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        return { error: 'Project not found' };
      }

      const files = (project.files as Record<string, { content: string }>) || {};

      if (files[filePath]) {
        return { error: `File '${filePath}' already exists. Use 'updateFile' to modify it.` };
      }

      files[filePath] = { content };

      await prisma.project.update({
        where: { id: projectId },
        data: { files },
      });

      return {
        success: true,
        message: `Successfully created file '${filePath}'.`,
      };
    } catch (error: any) {
      console.error(`[Tool] Error creating file:`, error);
      return { error: error.message };
    }
  },
};
