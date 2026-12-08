'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Code, X, Paperclip, Mic, Loader2, Square, CornerDownLeft } from 'lucide-react';
import { useProjectStore } from '@/context';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface AiInputProps {
  onSend: (text: string, files: File[]) => void;
  onStop?: () => void;
}

const AiInput: React.FC<AiInputProps> = ({ onSend, onStop }) => {
  const [chatInput, setChatInput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const { selectedContexts, removeSelectedContext, credits, fetchCredits, streamingStatus } =
    useProjectStore();

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim() && files.length === 0 && selectedContexts.length === 0) return;

    onSend(chatInput, files);
    setChatInput('');
    setFiles([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const startRecording = async () => {
    try {
      chunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());

        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size === 0) return;

        setIsTranscribing(true);
        try {
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');

          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error('Transcription request failed');
          }

          const data = await response.json();
          const transcript = data.transcript || data.transcription;

          if (transcript) {
            setChatInput((prev) => prev + (prev ? ' ' : '') + transcript);
          }
        } catch (error) {
          console.error('[Transcription Error]:', error);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('[Start Recording Error]:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleToggleSpeech = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="pb-2 bg-background w-full">
      <div className="mx-auto w-full max-w-lg">
        {/* Token Counter Badge */}
        <div className="relative h-6.5">
          <div className="bg-muted dark:bg-zinc-900/85 absolute top-0 left-2 flex w-[calc(100%-1rem)] justify-between items-center rounded-t-lg border border-border px-2 py-1 text-xs opacity-100 backdrop-blur transition-opacity duration-350">
            <span className="text-muted-foreground">
              {credits !== null ? `${(credits / 1000).toFixed(1)}K` : '---'} daily tokens remaining.
            </span>
            <button
              className="text-primary font-semibold hover:underline bg-transparent border-none cursor-pointer p-0"
              onClick={(e) => {
                e.preventDefault();
              }}
            >
              Upgrade to Pro
            </button>
          </div>
        </div>

        {/* Selected Context Chips */}
        {selectedContexts.length > 0 && (
          <div className="mb-2 px-2 flex flex-wrap gap-1.5">
            {selectedContexts.map((ctx) => (
              <div
                key={ctx.id}
                className="group flex items-center gap-2 bg-primary/10 border border-primary/20 px-2 py-1 rounded-lg text-xs text-primary hover:bg-primary/15 transition-colors"
                title={`${ctx.path}\nLines ${ctx.fromLine}-${ctx.toLine}`}
              >
                <Code size={11} className="shrink-0" />
                <span className="truncate max-w-28 font-medium">{ctx.path.split('/').pop()}</span>
                <span className="text-primary/60 text-[9px]">
                  L{ctx.fromLine}
                  {ctx.fromLine !== ctx.toLine ? `-${ctx.toLine}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => removeSelectedContext(ctx.id)}
                  className="opacity-0 group-hover:opacity-100 text-primary/60 hover:text-destructive transition-all bg-transparent border-none cursor-pointer"
                >
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* File attachment preview chips */}
        {files.length > 0 && (
          <div className="mb-2 px-2 flex flex-wrap gap-1.5">
            {files.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-2 bg-secondary/80 border border-border/40 px-2.5 py-1 rounded-lg text-xs text-foreground"
              >
                <Paperclip size={11} className="text-muted-foreground shrink-0" />
                <span className="truncate max-w-28 font-medium font-mono text-[10px]">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                  className="text-muted-foreground hover:text-destructive bg-transparent border-none cursor-pointer text-sm font-semibold p-0 leading-none"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="group-focus-within:border-primary/20 relative flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white transition-all duration-500 dark:border-white/10 dark:bg-zinc-900/40 shadow-sm"
        >
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="How can Vibe help you today?"
            rows={1}
            className="hide-scrollbar min-h-20 max-h-48 px-4 pt-3 text-sm font-medium outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none text-foreground"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />

          <div className="flex justify-between items-center px-3 pb-3">
            <div className="flex items-center gap-1.5">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-muted-foreground hover:text-foreground p-1.5 rounded-md hover:bg-muted/50 transition-colors bg-transparent border-none cursor-pointer"
                title="Attach Files"
              >
                <Paperclip className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleSpeech}
                disabled={isTranscribing}
                className={cn(
                  'text-muted-foreground hover:text-foreground p-1.5 rounded-md hover:bg-muted/50 transition-colors bg-transparent border-none cursor-pointer',
                  isRecording &&
                    'bg-destructive text-destructive-foreground hover:bg-destructive/80 animate-pulse',
                )}
                title="Voice Input"
              >
                {isTranscribing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Mic className="size-4" />
                )}
              </button>
            </div>

            <button
              type={streamingStatus === 'streaming' ? 'button' : 'submit'}
              onClick={streamingStatus === 'streaming' ? onStop : undefined}
              disabled={
                streamingStatus !== 'streaming' &&
                !chatInput.trim() &&
                files.length === 0 &&
                selectedContexts.length === 0
              }
              className="bg-primary hover:bg-primary/90 text-primary-foreground flex h-8 w-8 items-center justify-center rounded-full border border-black/5 p-0 shadow-md transition-all disabled:opacity-30 dark:border-white/10 cursor-pointer"
              title={streamingStatus === 'streaming' ? 'Stop' : 'Submit'}
            >
              {streamingStatus === 'streaming' ? (
                <Square className="size-3.5 fill-current" />
              ) : (
                <CornerDownLeft className="size-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AiInput;
