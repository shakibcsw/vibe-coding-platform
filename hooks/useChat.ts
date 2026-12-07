'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useProjectStore } from '@/context';

export interface MessagePart {
  type: 'text' | 'thought' | 'tool_calls' | 'tool_results' | 'image';
  text?: string;
  url?: string;
  toolCalls?: any[];
  toolResults?: any[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  parts?: MessagePart[];
  createdAt?: string | Date;
}

export interface UseChatOptions {
  id?: string;
  messages?: Message[];
  initialMessages?: Message[];
  onFinish?: (message: Message) => Promise<void> | void;
  onError?: (error: Error) => void;
}

export interface UseChatHelpers {
  id: string;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  sendMessage: (
    message: { text: string; files?: any[] },
    options?: { body?: any },
  ) => Promise<void>;
  status: 'idle' | 'submitted' | 'streaming';
  stop: () => void;
  error: Error | undefined;
}

export function useChat(options: UseChatOptions = {}): UseChatHelpers {
  const { id = '', onFinish, onError } = options;
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<'idle' | 'submitted' | 'streaming'>('idle');
  const [error, setError] = useState<Error | undefined>(undefined);

  const abortControllerRef = useRef<AbortController | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const messagesRef = useRef<Message[]>([]);

  // Keep messagesRef updated whenever messages state changes
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Clean up connection on component unmount to prevent leaks
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  const prevIdRef = useRef<string>('');
  const lastMessagesLenRef = useRef<number>(0);

  // Sync messages from options when project ID changes or when database messages load
  useEffect(() => {
    const initialMsgs = options.messages || options.initialMessages || [];
    const idChanged = id !== prevIdRef.current;
    const lenChanged = initialMsgs.length !== lastMessagesLenRef.current;

    if (idChanged || (lenChanged && status === 'idle')) {
      setMessages(initialMsgs);
      lastMessagesLenRef.current = initialMsgs.length;
    }
    prevIdRef.current = id;
  }, [id, options.messages, options.initialMessages, status]);

  const stop = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('idle');
  }, []);

  const sendMessage = useCallback(
    async (message: { text: string; files?: any[] }, sendOptions?: { body?: any }) => {
      stop(); // Stop any active streams

      setError(undefined);
      setStatus('submitted');

      // 1. Format user message parts
      const parts: MessagePart[] = [{ type: 'text', text: message.text }];
      if (message.files && message.files.length > 0) {
        message.files.forEach((file) => {
          parts.push({
            type: 'image',
            url: `data:${file.mediaType};base64,${file.data}`,
          });
        });
      }

      const userMsg: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'user',
        content: message.text,
        parts,
        createdAt: new Date().toISOString(),
      };

      // 2. Add user message and assistant placeholder message to local state
      const assistantMsgId = Math.random().toString(36).substring(7);
      const assistantPlaceholder: Message = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        parts: [],
        createdAt: new Date().toISOString(),
      };

      const currentMessages = [...messagesRef.current, userMsg];
      setMessages([...currentMessages, assistantPlaceholder]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const projectId = sendOptions?.body?.projectId || id;

        // 3. Post to custom chat route to save user message and consume credits
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            projectId,
            messages: currentMessages,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `Failed to submit chat: ${response.status}`);
        }

        setStatus('streaming');

        // 4. Open native SSE EventSource connection on GET endpoint
        const sseUrl = `/api/chat?projectId=${encodeURIComponent(projectId)}`;
        const eventSource = new EventSource(sseUrl);
        eventSourceRef.current = eventSource;

        let accumulatedText = '';
        let accumulatedReasoning = '';
        let accumulatedToolCalls: any[] = [];
        let messageParts: MessagePart[] = [];

        eventSource.onopen = () => {
          console.log('[useChat] SSE Connection opened');
        };

        eventSource.onmessage = async (event) => {
          // Check for final termination signal
          if (event.data === '[DONE]') {
            eventSource.close();
            eventSourceRef.current = null;
            setStatus('idle');
            abortControllerRef.current = null;

            if (onFinish) {
              onFinish({
                id: assistantMsgId,
                role: 'assistant',
                content: accumulatedText,
                parts: messageParts,
                createdAt: new Date().toISOString(),
              });
            }
            return;
          }

          try {
            const parsed = JSON.parse(event.data);

            if (parsed.type === 'text' && typeof parsed.content === 'string') {
              accumulatedText += parsed.content;
              if (
                messageParts.length > 0 &&
                messageParts[messageParts.length - 1].type === 'text'
              ) {
                const last = messageParts[messageParts.length - 1];
                messageParts[messageParts.length - 1] = {
                  ...last,
                  text: (last.text || '') + parsed.content,
                };
              } else {
                messageParts.push({ type: 'text', text: parsed.content });
              }
            } else if (parsed.type === 'reasoning' && typeof parsed.content === 'string') {
              accumulatedReasoning += parsed.content;
              if (
                messageParts.length > 0 &&
                messageParts[messageParts.length - 1].type === 'thought'
              ) {
                const last = messageParts[messageParts.length - 1];
                messageParts[messageParts.length - 1] = {
                  ...last,
                  text: (last.text || '') + parsed.content,
                };
              } else {
                messageParts.push({ type: 'thought', text: parsed.content });
              }
            } else if (parsed.type === 'tool_call') {
              accumulatedToolCalls.push({
                id: parsed.id,
                name: parsed.name,
                args: parsed.args,
                status: 'PROCESSING',
              });
              messageParts.push({
                type: 'tool_calls',
                toolCalls: [
                  {
                    id: parsed.id,
                    name: parsed.name,
                    args: parsed.args,
                    status: 'PROCESSING',
                  },
                ],
              });
            } else if (parsed.type === 'tool_result') {
              accumulatedToolCalls = accumulatedToolCalls.map((tc) => {
                if (tc.id === parsed.id) {
                  return {
                    ...tc,
                    result: parsed.result,
                    status: 'COMPLETED',
                  };
                }
                return tc;
              });

              messageParts = messageParts.map((part) => {
                if (part.type === 'tool_calls' && part.toolCalls) {
                  const updatedCalls = part.toolCalls.map((tc) => {
                    if (tc.id === parsed.id) {
                      return {
                        ...tc,
                        result: parsed.result,
                        error: parsed.error,
                        status: 'COMPLETED',
                      };
                    }
                    return tc;
                  });
                  return { ...part, toolCalls: updatedCalls };
                }
                return part;
              });

              const modifyingTools = [
                'loadStarterTemplate',
                'createFile',
                'updateFile',
                'deleteFile',
              ];
              if (modifyingTools.includes(parsed.name)) {
                // Fetch the latest project files immediately to sync the workspace files
                const projectId = sendOptions?.body?.projectId || id;
                if (projectId) {
                  try {
                    const res = await fetch(`/api/projects/${projectId}`);
                    if (res.ok) {
                      const data = await res.json();
                      if (data.workspace?.files) {
                        const current = useProjectStore.getState().currentProject;
                        if (current) {
                          useProjectStore.setState({
                            currentProject: {
                              ...current,
                              files: data.workspace.files,
                            },
                          });
                        }
                      }
                    }
                  } catch (err) {
                    console.error('[useChat] Failed to sync workspace files:', err);
                  }
                }
              }
            }

            // Update assistant message state
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === assistantMsgId) {
                  return {
                    ...m,
                    content: accumulatedText,
                    parts: [...messageParts],
                  };
                }
                return m;
              }),
            );
          } catch (err) {
            console.error('[useChat] Failed to parse SSE event JSON:', err, event.data);
          }
        };

        eventSource.onerror = (err) => {
          console.error('[useChat] SSE Connection error:', err);
          eventSource.close();
          eventSourceRef.current = null;
          setStatus('idle');
          abortControllerRef.current = null;

          const sseError = new Error('Streaming connection lost or failed.');
          setError(sseError);
          if (onError) {
            onError(sseError);
          }
        };
      } catch (err: any) {
        if (err.name === 'AbortError') {
          return;
        }
        console.error('[useChat] stream error:', err);
        setError(err);
        setStatus('idle');
        abortControllerRef.current = null;
        if (onError) {
          onError(err);
        }
      }
    },
    [id, stop, onFinish, onError],
  );

  return {
    id,
    messages,
    setMessages,
    sendMessage,
    status,
    stop,
    error,
  };
}
