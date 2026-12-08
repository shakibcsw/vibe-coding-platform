import { ai } from './client';
import { CHAT_MODEL_ID } from './constants';
import { processMessages, GeminiContent } from './utils';
import { executeTool, functionDeclarations } from './tools/registry';
import { SYSTEM_PROMPT } from './prompts';

export interface StreamTextOptions {
  context?: {
    userId: string;
    projectId: string;
  };
  onFinish?: (result: { content: string; parts: any[] }) => Promise<void>;
  abortSignal?: AbortSignal;
}

/**
 * SSE Text Streaming with Tool Calling using Multi-Turn Chat Sessions
 */
export async function streamText(messages: any[], options?: StreamTextOptions) {
  const { context, onFinish, abortSignal } = options || {};

  // Preprocess input messages to match the Google GenAI SDK schema
  const processed = await processMessages(messages);

  // Extract system instruction if present in the messages
  let systemInstruction: string | undefined;
  const filteredContents = processed.filter((msg) => {
    if (msg.role === 'system') {
      systemInstruction = msg.parts[0]?.text;
      return false;
    }
    return true;
  });

  if (!systemInstruction) {
    systemInstruction = SYSTEM_PROMPT;
  }

  const queue: Uint8Array[] = [];
  let isDone = false;
  let streamError: any = null;
  let pendingPullResolver: (() => void) | null = null;
  const encoder = new TextEncoder();

  const pushEvent = (data: any) => {
    queue.push(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
    if (pendingPullResolver) {
      pendingPullResolver();
      pendingPullResolver = null;
    }
  };

  const pushTerminal = (data: string) => {
    queue.push(encoder.encode(`data: ${data}\n\n`));
    if (pendingPullResolver) {
      pendingPullResolver();
      pendingPullResolver = null;
    }
  };

  const closeStream = () => {
    isDone = true;
    if (pendingPullResolver) {
      pendingPullResolver();
      pendingPullResolver = null;
    }
  };

  const failStream = (err: any) => {
    streamError = err;
    if (pendingPullResolver) {
      pendingPullResolver();
      pendingPullResolver = null;
    }
  };

  // Start generation asynchronously
  (async () => {
    const finalParts: any[] = [];
    try {
      const history = filteredContents.slice(0, -1);
      const lastMessage = filteredContents[filteredContents.length - 1];

      if (!lastMessage) {
        throw new Error('No messages provided for chat session.');
      }

      // Initialize stateful multi-turn conversation session
      const chat = ai.chats.create({
        model: CHAT_MODEL_ID,
        history: history,
        config: {
          tools: [{ functionDeclarations }],
          ...(systemInstruction && { systemInstruction }),
        },
      });

      let nextMessage: any = lastMessage.parts;
      let toolCallsAttempt = 0;

      while (toolCallsAttempt < 20) {
        if (abortSignal?.aborted) break;

        // Stream the next message/response within the stateful conversation
        const responseStream = await chat.sendMessageStream({
          message: nextMessage,
        });

        let assistantContent = '';
        let toolCalls: any[] = [];

        for await (const chunk of responseStream) {
          if (abortSignal?.aborted) break;

          // Stream standard text content
          if (chunk.text) {
            assistantContent += chunk.text;

            if (finalParts.length > 0 && finalParts[finalParts.length - 1].type === 'text') {
              finalParts[finalParts.length - 1].text += chunk.text;
            } else {
              finalParts.push({ type: 'text', text: chunk.text });
            }

            pushEvent({ type: 'text', content: chunk.text });
          }

          // Stream reasoning/thought block if supported
          const candidates = chunk.candidates || [];
          for (const candidate of candidates) {
            const parts = candidate.content?.parts || [];
            for (const part of parts) {
              if (part.thought) {
                if (
                  finalParts.length > 0 &&
                  finalParts[finalParts.length - 1].type === 'thought'
                ) {
                  finalParts[finalParts.length - 1].text += part.thought;
                } else {
                  finalParts.push({ type: 'thought', text: part.thought });
                }

                pushEvent({ type: 'reasoning', content: part.thought });
              }
            }
          }

          // Collect function/tool calls suggested by the model
          const calls = chunk.functionCalls;
          if (calls && calls.length > 0) {
            toolCalls.push(...calls);
          }
        }

        // If the model suggested one or more function calls, execute them and continue the loop
        if (toolCalls.length > 0 && context) {
          toolCallsAttempt++;

          const currentToolInvocations: any[] = [];

          // Execute each tool, stream progress, and construct the responseParts
          const responseParts = [];
          for (const tc of toolCalls) {
            const toolName = tc.name;
            const args = tc.args || {};
            const id = tc.id;

            pushEvent({ type: 'tool_call', id, name: toolName, args });

            try {
              const result = await executeTool(toolName, args, context, (progressEvent: any) => {
                pushEvent(progressEvent);
              });
              pushEvent({
                type: 'tool_result',
                id,
                name: toolName,
                result,
                args,
              });

              currentToolInvocations.push({
                id,
                toolCallId: id,
                name: toolName,
                toolName,
                args,
                result,
                status: 'COMPLETED',
              });
              responseParts.push({
                functionResponse: {
                  name: toolName,
                  response: typeof result === 'string' ? { result } : result,
                  id,
                },
              });
            } catch (err: any) {
              const msg = err instanceof Error ? err.message : String(err);
              pushEvent({
                type: 'tool_result',
                id,
                name: toolName,
                error: msg,
                args,
              });

              currentToolInvocations.push({
                id,
                toolCallId: id,
                name: toolName,
                toolName,
                args,
                result: `Error: ${msg}`,
                error: msg,
                status: 'COMPLETED',
              });
              responseParts.push({
                functionResponse: {
                  name: toolName,
                  response: { error: msg },
                  id,
                },
              });
            }
          }

          finalParts.push({ type: 'tool_calls', toolCalls: currentToolInvocations });

          // Feed the function responses back in the next turn as the next message
          nextMessage = responseParts;
        } else {
          // No tool calls were returned, generation is complete
          break;
        }
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        console.error('[streamText] Stream error:', err);
        pushEvent({ type: 'error', message: 'Internal server error' });
        failStream(err);
        return;
      }
    } finally {
      try {
        if (onFinish && finalParts.length > 0) {
          await onFinish({
            content: finalParts
              .filter((p) => p.type === 'text')
              .map((p) => p.text)
              .join(''),
            parts: finalParts,
          });
        }
      } catch (finishErr) {
        console.error('[streamText] error in onFinish handler:', finishErr);
      }
      pushTerminal('[DONE]');
      closeStream();
    }
  })();

  return new ReadableStream({
    async pull(controller) {
      while (queue.length === 0 && !isDone && !streamError) {
        await new Promise<void>((resolve) => {
          pendingPullResolver = resolve;
        });
      }

      if (streamError) {
        controller.error(streamError);
        return;
      }

      if (queue.length > 0) {
        const chunk = queue.shift();
        if (chunk) {
          controller.enqueue(chunk);
        }
      } else if (isDone) {
        controller.close();
      }
    },
    cancel() {
      isDone = true;
      if (pendingPullResolver) {
        pendingPullResolver();
        pendingPullResolver = null;
      }
    },
  });
}
export default streamText;
