import { Type } from '@google/genai';
import prisma from '../../lib/prisma';

export const readFileTool = {
  name: 'readFile',
  description:
    'Read the contents of a file in the project workspace. For large files, you can specify line numbers to read only a specific range.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      filePath: {
        type: Type.STRING,
        description: 'The relative path of the file to read (e.g. "src/App.tsx").',
      },
      startLine: {
        type: Type.INTEGER,
        description: 'Optional 1-indexed starting line number.',
      },
      endLine: {
        type: Type.INTEGER,
        description: 'Optional 1-indexed ending line number (inclusive).',
      },
    },
    required: ['filePath'],
  },
  execute: async (
    { filePath, startLine, endLine }: { filePath: string; startLine?: number; endLine?: number },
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
        return { error: `File '${filePath}' does not exist in this workspace.` };
      }

      const lines = file.content.split('\n');

      if (startLine !== undefined || endLine !== undefined) {
        const start = startLine !== undefined ? Math.max(1, startLine) : 1;
        const end = endLine !== undefined ? Math.min(lines.length, endLine) : lines.length;

        if (start > lines.length || start > end) {
          return {
            filePath,
            totalLines: lines.length,
            message: `Requested line range (${start}-${end}) is out of bounds (total lines: ${lines.length}).`,
            content: '',
          };
        }

        const slicedLines = lines.slice(start - 1, end);
        const numberedContent = slicedLines
          .map((line, idx) => `${start + idx}: ${line}`)
          .join('\n');

        return {
          filePath,
          startLine: start,
          endLine: end,
          totalLines: lines.length,
          content: numberedContent,
        };
      }

      return {
        filePath,
        totalLines: lines.length,
        content: file.content,
      };
    } catch (error: any) {
      console.error(`[Tool] Error reading file:`, error);
      return { error: error.message };
    }
  },
};
