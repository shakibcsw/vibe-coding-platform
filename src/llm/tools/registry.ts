import { loadStarterTool } from './loadStarter';
import { readFileTool } from './readFile';
import { createFileTool } from './createFile';
import { updateFileTool } from './updateFile';
import { deleteFileTool } from './deleteFile';
import { listFilesTool } from './listFiles';

export const toolsList = [
  loadStarterTool,
  readFileTool,
  createFileTool,
  updateFileTool,
  deleteFileTool,
  listFilesTool,
];

export const functionDeclarations = toolsList.map((t) => ({
  name: t.name,
  description: t.description,
  parameters: t.parameters,
}));

export const executeTool = async (
  name: string,
  args: any,
  context: { userId: string; projectId: string },
  onProgress?: (event: any) => void,
) => {
  const tool = toolsList.find((t) => t.name === name);
  if (!tool) {
    throw new Error(`Tool ${name} not found`);
  }
  return await (tool.execute as any)(args, { ...context, onProgress });
};
