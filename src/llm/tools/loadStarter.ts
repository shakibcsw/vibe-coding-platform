import { Type } from '@google/genai';
import { getInitialFiles } from '../../lib/starters';
import prisma from '../../lib/prisma';

export const loadStarterTool = {
  name: 'loadStarterTemplate',
  description: 'Load all default starter template files into the project workspace.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      templateName: {
        type: Type.STRING,
        description:
          'The name of the template starter folder to load (e.g. expo-app, express-ts, next-ts, next-ts-with-shadcn, vite-react, vite-shadcn).',
      },
    },
    required: ['templateName'],
  },
  execute: async (
    { templateName }: { templateName: string },
    { projectId }: { projectId: string },
  ) => {
    try {
      const files = getInitialFiles(templateName);

      // Update the database project record with the files
      await prisma.project.update({
        where: { id: projectId },
        data: { files },
      });

      return {
        success: true,
        message: `Successfully loaded starter template '${templateName}' with ${Object.keys(files).length} files.`,
        files: Object.keys(files),
      };
    } catch (error: any) {
      console.error(`[Tool] Error loading starter template:`, error);
      return { error: error.message };
    }
  },
};
