import { Type } from '@google/genai';
import prisma from '../../lib/prisma';

export const listFilesTool = {
  name: 'listFiles',
  description: 'List all relative file paths currently present in the project workspace.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
  execute: async (_args: any, { projectId }: { projectId: string }) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        return { error: 'Project not found' };
      }

      const files = (project.files as Record<string, { content: string }>) || {};
      const filePaths = Object.keys(files).sort();

      return {
        success: true,
        files: filePaths,
      };
    } catch (error: any) {
      console.error(`[Tool] Error listing files:`, error);
      return { error: error.message };
    }
  },
};
