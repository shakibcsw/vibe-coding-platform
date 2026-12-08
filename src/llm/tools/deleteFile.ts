import { Type } from '@google/genai';
import prisma from '../../lib/prisma';

export const deleteFileTool = {
  name: 'deleteFile',
  description: 'Delete a file from the project workspace.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      filePath: {
        type: Type.STRING,
        description: 'The relative path of the file to delete (e.g. "src/Temp.tsx").',
      },
    },
    required: ['filePath'],
  },
  execute: async ({ filePath }: { filePath: string }, { projectId }: { projectId: string }) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        return { error: 'Project not found' };
      }

      const files = (project.files as Record<string, { content: string }>) || {};

      if (!files[filePath]) {
        return { error: `File '${filePath}' does not exist in this workspace.` };
      }

      delete files[filePath];

      await prisma.project.update({
        where: { id: projectId },
        data: { files },
      });

      return {
        success: true,
        message: `Successfully deleted file '${filePath}'.`,
      };
    } catch (error: any) {
      console.error(`[Tool] Error deleting file:`, error);
      return { error: error.message };
    }
  },
};
