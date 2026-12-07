import React from 'react';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import { Brain, ChevronDown, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface AssistantMessageProps {
  content: string;
  isStreaming?: boolean;
  parts?: any[];
}

const AssistantMessage: React.FC<AssistantMessageProps> = ({
  content,
  isStreaming = false,
  parts,
}) => {
  return (
    <div className="flex justify-start mb-6 animate-in fade-in slide-in-from-left-4 duration-500 min-w-0 w-full">
      <Message from="assistant" className="max-w-[85%]">
        {isStreaming && (!parts || parts.length === 0) && content === '' && (
          <div className="flex gap-1.5 p-1">
            <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-1.5 h-1.5 bg-foreground/30 rounded-full animate-bounce"></div>
          </div>
        )}

        {parts && parts.length > 0 ? (
          parts.map((part, index) => {
            if (part.type === 'thought' && part.text) {
              return (
                <details
                  key={`thought-${index}`}
                  className="group border border-border/40 rounded-xl bg-muted/20 p-3 mb-2 text-xs"
                >
                  <summary className="flex items-center gap-2 font-medium text-muted-foreground cursor-pointer select-none">
                    <Brain className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                    <span>Thinking Process</span>
                    <span className="ml-auto transition-transform group-open:rotate-180 shrink-0">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </summary>
                  <div className="mt-2 text-muted-foreground/80 leading-relaxed whitespace-pre-wrap font-mono max-h-48 overflow-y-auto scrollbar-thin">
                    {part.text}
                  </div>
                </details>
              );
            }

            if (part.type === 'tool_calls' && part.toolCalls && part.toolCalls.length > 0) {
              return (
                <div key={`tools-${index}`} className="flex flex-col gap-1.5 mb-2">
                  {part.toolCalls.map((tc: any, tcIdx: number) => {
                    const toolName = tc.name || tc.toolName;
                    const toolStatus = tc.status || 'COMPLETED';
                    const hasError =
                      !!tc.error ||
                      (typeof tc.result === 'string' && tc.result.startsWith('Error:'));
                    const toolError =
                      tc.error ||
                      (typeof tc.result === 'string' && tc.result.startsWith('Error:')
                        ? tc.result.slice(7)
                        : undefined);

                    const isProcessing = toolStatus === 'PROCESSING';
                    const isCompleted = toolStatus === 'COMPLETED';

                    let label = '';
                    if (isProcessing) {
                      switch (toolName) {
                        case 'loadStarterTemplate':
                          label = 'Setting up the codebase...';
                          break;
                        case 'readFile':
                          label = `Reading file: ${tc.args?.filePath}`;
                          break;
                        case 'createFile':
                          label = `Creating file: ${tc.args?.filePath}`;
                          break;
                        case 'updateFile':
                          label = `Updating file: ${tc.args?.filePath}`;
                          break;
                        case 'deleteFile':
                          label = `Deleting file: ${tc.args?.filePath}`;
                          break;
                        case 'listFiles':
                          label = `Listing workspace files`;
                          break;
                        default:
                          label = `Calling tool: ${toolName}`;
                      }
                    } else {
                      switch (toolName) {
                        case 'loadStarterTemplate':
                          label = 'Codebase set up successfully';
                          break;
                        case 'readFile':
                          label = `Read file: ${tc.args?.filePath}`;
                          break;
                        case 'createFile':
                          label = `Created file: ${tc.args?.filePath}`;
                          break;
                        case 'updateFile':
                          label = `Updated file: ${tc.args?.filePath}`;
                          break;
                        case 'deleteFile':
                          label = `Deleted file: ${tc.args?.filePath}`;
                          break;
                        case 'listFiles':
                          label = `Listed workspace files`;
                          break;
                        default:
                          label = `Called tool: ${toolName}`;
                      }
                    }

                    return (
                      <div
                        key={`tc-${tcIdx}`}
                        className="flex items-center gap-2 py-1 text-[11px] font-mono w-fit max-w-full animate-in fade-in duration-300"
                      >
                        {isProcessing && (
                          <Loader2 className="w-3 h-3 text-muted-foreground/60 animate-spin shrink-0" />
                        )}
                        {isCompleted && !hasError && (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                        )}
                        {hasError && <AlertCircle className="w-3 h-3 text-destructive shrink-0" />}
                        <span className="text-muted-foreground truncate">
                          {label}
                          {hasError && (
                            <span className="text-destructive ml-1.5">(Error: {toolError})</span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            }

            if (part.type === 'text' && part.text) {
              return (
                <MessageContent key={`text-${index}`} className="text-sm leading-relaxed">
                  <MessageResponse>{part.text}</MessageResponse>
                </MessageContent>
              );
            }

            return null;
          })
        ) : (
          <MessageContent className="text-sm leading-relaxed">
            <MessageResponse>{content}</MessageResponse>
          </MessageContent>
        )}
      </Message>
    </div>
  );
};

export default AssistantMessage;
