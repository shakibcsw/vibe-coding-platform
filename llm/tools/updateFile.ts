import { Type } from '@google/genai';
import prisma from '../../lib/prisma';

export const updateFileTool = {
  name: 'updateFile',
  description:
    'Update an existing file in the project workspace. You can replace the entire file, or modify specific line numbers by providing startLine and endLine.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      filePath: {
        type: Type.STRING,
        description: 'The relative path of the file to update (e.g. "src/App.tsx").',
      },
      content: {
        type: Type.STRING,
        description:
          'The new content to write (either full file content or the lines replacing the specified range).',
      },
      startLine: {
        type: Type.INTEGER,
        description: 'Optional 1-indexed starting line to replace.',
      },
      endLine: {
        type: Type.INTEGER,
        description: 'Optional 1-indexed ending line to replace (inclusive).',
      },
    },
    required: ['filePath', 'content'],
  },
  execute: async (
    {
      filePath,
      content,
      startLine,
      endLine,
    }: { filePath: string; content: string; startLine?: number; endLine?: number },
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
      const file = files[filePath];

      if (!file) {
        return {
          error: `File '${filePath}' does not exist in this workspace. Use 'createFile' to create it first.`,
        };
      }

      let updatedContent = content;

      if (startLine !== undefined || endLine !== undefined) {
        const start = startLine !== undefined ? Math.max(1, startLine) : 1;
        const currentLines = file.content.split('\n');
        const end =
          endLine !== undefined ? Math.min(currentLines.length, endLine) : currentLines.length;

        if (start > currentLines.length || start > end) {
          return {
            error: `Line range (${start}-${end}) is out of bounds (file has ${currentLines.length} lines).`,
          };
        }

        const startIdx = start - 1;
        const deleteCount = end - start + 1;

        const newLines = content.split('\n');
        currentLines.splice(startIdx, deleteCount, ...newLines);
        updatedContent = currentLines.join('\n');
      }

      files[filePath] = { content: updatedContent };

      await prisma.project.update({
        where: { id: projectId },
        data: { files },
      });

      return {
        success: true,
        message:
          startLine !== undefined || endLine !== undefined
            ? `Successfully patched lines ${startLine}-${endLine} of file '${filePath}'.`
            : `Successfully updated file '${filePath}'.`,
      };
    } catch (error: any) {
      console.error(`[Tool] Error updating file:`, error);
      return { error: error.message };
    }
  },
};
