'use client';

import React from 'react';
import { AlertCircle, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TerminalErrorCardProps {
  error: {
    message: string;
    exitCode?: number;
  };
  onFix: () => void;
  onDismiss: () => void;
}

const TerminalErrorCard: React.FC<TerminalErrorCardProps> = ({ error, onFix, onDismiss }) => {
  return (
    <div className="border border-destructive/20 bg-destructive/5 rounded-lg p-3 text-xs flex gap-3 items-start relative mb-4">
      <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0 pr-6">
        <div className="font-semibold text-destructive mb-1.5 flex items-center gap-1.5">
          <span>Terminal Error Detected</span>
          {error.exitCode !== undefined && (
            <span className="text-[10px] bg-destructive/10 px-1.5 py-0.2 rounded font-mono">
              exit code: {error.exitCode}
            </span>
          )}
        </div>

        {error.message && (
          <pre className="font-mono text-[10px] text-muted-foreground bg-background/50 border border-border/40 rounded-md p-2 overflow-x-auto max-h-32 mb-2 whitespace-pre-wrap leading-relaxed select-all">
            {error.message}
          </pre>
        )}

        <div className="flex gap-2 items-center">
          <Button
            onClick={onFix}
            variant="destructive"
            size="xs"
            className="h-7 text-[11px] px-2.5 font-medium gap-1"
          >
            <Sparkles className="w-3 h-3" />
            Explain & Fix
          </Button>
          <Button
            onClick={onDismiss}
            variant="ghost"
            size="xs"
            className="h-7 text-[11px] px-2 text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </Button>
        </div>
      </div>
      <button
        onClick={onDismiss}
        className="text-muted-foreground/60 hover:text-foreground p-1 rounded-md transition-colors absolute top-2.5 right-2.5"
        title="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default TerminalErrorCard;
