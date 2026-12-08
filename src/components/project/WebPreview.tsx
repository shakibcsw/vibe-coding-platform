'use client';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Package, Rocket, Zap, AlertCircle, RotateCcw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useWebContainerContext } from '@/context/WebContainerContext';
import { useProjectStore } from '@/context';
import { useTheme } from 'next-themes';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ResponsiveMode = 'desktop' | 'tablet' | 'mobile';

interface WebPreviewProps {
  url: string;
  setUrl: (url: string) => void;
  responsiveMode: ResponsiveMode;
  reloadKey: number;
}

export default function WebPreview({ url, setUrl, responsiveMode, reloadKey }: WebPreviewProps) {
  const { currentProject } = useProjectStore();
  const { state, url: webPreviewUrl, error, instance, startDevServer } = useWebContainerContext();
  const { theme, resolvedTheme } = useTheme();

  const getStateIcon = (state: string) => {
    switch (state) {
      case 'booting':
        return <Rocket className="h-12 w-12 text-primary/40 animate-pulse" />;
      case 'mounting':
        return <Rocket className="h-12 w-12 text-blue-400/40" />;
      case 'installing':
        return <Package className="h-12 w-12 text-primary/40 animate-bounce" />;
      case 'starting':
        return <Zap className="h-12 w-12 text-primary/40 animate-pulse" />;
      case 'ready':
        return <CheckCircle className="h-12 w-12 text-green-500/40" />;
      case 'error':
        return <AlertCircle className="h-12 w-12 text-destructive/40" />;
      default:
        return <Rocket className="h-12 w-12 text-primary/40" />;
    }
  };

  const getStateTitle = (state: string) => {
    switch (state) {
      case 'booting':
        return 'Booting System';
      case 'mounting':
        return 'Mounting Files';
      case 'installing':
        return 'Installing Dependencies';
      case 'starting':
        return 'Starting Dev Server';
      case 'ready':
        return 'Preview Ready';
      case 'error':
        return 'System Error';
      default:
        return 'Initializing...';
    }
  };

  const getStateDescription = (state: string) => {
    switch (state) {
      case 'booting':
        return 'Initializing in-browser Node.js environment...';
      case 'mounting':
        return 'Transferring project files...';
      case 'installing':
        return 'Installing project dependencies (npm install)...';
      case 'starting':
        return 'Launching your application server... (this may take a moment)';
      case 'ready':
        return 'Your live preview is active!';
      case 'error':
        return error || 'An unexpected error occurred.';
      default:
        return 'Please wait...';
    }
  };

  const getProgressValue = (state: string) => {
    switch (state) {
      case 'idle':
        return 0;
      case 'booting':
        return 15;
      case 'mounting':
        return 30;
      case 'installing':
        return 60;
      case 'starting':
        return 90;
      case 'ready':
        return 100;
      case 'error':
        return 100;
      default:
        return 0;
    }
  };

  const getIframeStyles = () => {
    switch (responsiveMode) {
      case 'desktop':
        return 'w-full h-full border-none bg-background';
      case 'tablet':
        return 'w-full max-w-[820px] h-full mx-auto border border-border rounded-lg shadow-2xl bg-background transition-all duration-300';
      case 'mobile':
        return 'w-full max-w-[320px] h-full mx-auto border border-border rounded-lg shadow-2xl bg-background transition-all duration-300';
    }
  };

  const getContainerStyles = () => {
    switch (responsiveMode) {
      case 'desktop':
        return 'flex-1 bg-background overflow-hidden';
      case 'tablet':
      case 'mobile':
        return 'flex-1 bg-muted/30 flex items-center justify-center p-4 md:p-8 overflow-auto transition-colors duration-300';
    }
  };

  const getFullUrl = (path: string) => {
    if (!webPreviewUrl) return 'about:blank';
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const baseUrl = webPreviewUrl.endsWith('/') ? webPreviewUrl.slice(0, -1) : webPreviewUrl;

    // Append theme and timestamp to force refresh and sync appearance
    const currentTheme = resolvedTheme || theme || 'dark';
    return `${baseUrl}${cleanPath}?theme=${currentTheme}&t=${reloadKey}`;
  };

  return (
    <div className="h-full w-full flex flex-col bg-background overflow-hidden animate-in fade-in duration-500">
      {state !== 'ready' || !webPreviewUrl ? (
        <div className="flex-1 flex items-center justify-center p-6 md:p-12 relative overflow-hidden bg-muted/10">
          <div className="relative text-center max-w-sm w-full flex flex-col items-center animate-in slide-in-from-bottom-4 duration-700">
            <div
              className={`mb-8 p-6 rounded-3xl ${
                state === 'error' ? 'bg-destructive/5' : 'bg-primary/5'
              } border border-primary/10 shadow-sm`}
            >
              {getStateIcon(state)}
            </div>

            <div className="space-y-4 w-full">
              <div className="space-y-1">
                <h3
                  className={cn(
                    'text-lg font-semibold tracking-tight',
                    state === 'error' ? 'text-destructive' : 'text-foreground',
                  )}
                >
                  {getStateTitle(state)}
                </h3>
                <div className="flex flex-col items-center gap-2">
                  <p className="text-sm text-muted-foreground">{getStateDescription(state)}</p>
                  {state === 'installing' && (
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 animate-pulse">
                      <div className="size-1.5 rounded-full bg-primary" />
                      <span className="text-[10px] font-semibold text-primary">
                        Syncing Environment
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {state !== 'error' && (
                <div className="space-y-3 pt-2">
                  <Progress value={getProgressValue(state)} className="h-1.5 bg-secondary" />
                  <div className="flex justify-between items-center text-[10px] font-medium text-muted-foreground/60">
                    <span>Progress</span>
                    <span>{getProgressValue(state)}%</span>
                  </div>
                </div>
              )}

              {state === 'error' && (
                <div className="pt-4 space-y-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-9 px-6 font-semibold rounded-xl"
                    onClick={() => {
                      if (instance) startDevServer(instance);
                    }}
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Restart Server
                  </Button>
                  <p className="text-[10px] text-muted-foreground">
                    Try restarting the server if the error persists.
                  </p>
                </div>
              )}

              {state === 'starting' && (
                <div className="pt-4 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-1000">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-[10px] text-muted-foreground">
                      Taking longer than expected?
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-[10px] px-4 border border-border/40 hover:bg-muted/60"
                      onClick={() => {
                        if (instance) startDevServer(instance);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                      Restart Server
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className={getContainerStyles()}>
          <iframe
            key={reloadKey}
            src={getFullUrl(url)}
            className={getIframeStyles()}
            title="Project Preview"
            allow="cross-origin-isolated"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
          />
        </div>
      )}
    </div>
  );
}
