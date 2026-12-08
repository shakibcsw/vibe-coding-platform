import { ai } from './client';
import { CHAT_MODEL_ID } from './constants';

export async function generateCommitMessage(files: any, changedFile?: any) {
  const fileNames = Object.keys(files).join(', ');

  let promptText = `
    You are an expert developer. I am about to commit changes to a GitHub repository.
    The following files are in the project:
    ${fileNames}
  `;

  if (changedFile) {
    const changes = Array.isArray(changedFile) ? changedFile : [changedFile];

    promptText += `
    The following specific changes were made:
    ${changes
      .map(
        (c) => `
    FILE: "${c.path}"
    PREVIOUS CONTENT:
    ---
    ${(c.oldContent || '').substring(0, 2000)}
    ---
    NEW CONTENT:
    ---
    ${(c.newContent || '').substring(0, 2000)}
    ---
    `,
      )
      .join('\n')}
    
    Please generate a concise, professional, and HIGHLY SPECIFIC commit message based on these specific code changes.
    Explain WHAT was changed and WHY if possible from the code.
    Example format: "feat: add user authentication" or "fix: resolve layout issue in header".
    `;
  } else {
    promptText += `
    Please generate a generic but professional commit message summarizing a project update.
    `;
  }

  promptText += `
    Return ONLY the commit message text. No quotes, no markdown, no explanation.
  `;

  try {
    const response = await ai.models.generateContent({
      model: CHAT_MODEL_ID,
      contents: promptText,
    });
    return response.text?.trim() || 'update: project files';
  } catch (error) {
    console.error('AI commit message generation failed:', error);
    return 'update: project files';
  }
}
