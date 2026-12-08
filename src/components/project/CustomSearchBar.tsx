'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ExternalLink,
  RotateCcw,
  Globe,
  ChevronRight,
  Sparkles,
  Loader2,
  RefreshCw,
  Search,
  Rocket,
} from 'lucide-react';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useWebContainerContext } from '@/context/WebContainerContext';
import { AnimatePresence, motion } from 'motion/react';
import { useProjectStore } from '@/context';
import { toast } from 'sonner';

interface CustomSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onRefresh?: () => void;
  onExternalLink?: () => void;
  onToggleResponsive?: () => void;
  responsiveIcon?: React.ReactNode;
  placeholder?: string;
  port?: number;
  onPortChange?: (port: number) => void;
  onRestartServer?: () => void;
  onStopServer?: () => void;
  onStartServer?: () => void;
  disabled?: boolean;
  files?: any;
}

export const CustomSearchBar: React.FC<CustomSearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  onRefresh,
  onExternalLink,
  onToggleResponsive,
  responsiveIcon,
  placeholder = 'Search or enter path...',
  port = 3000,
  onPortChange,
  onRestartServer,
  onStopServer,
  onStartServer,
  disabled,
  files,
}) => {
  const { currentProject, setCurrentProject } = useProjectStore();
  const { state: wcState } = useWebContainerContext();
  const [isFocused, setIsFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const [localPort, setLocalPort] = useState(port.toString());
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFocused) {
      setLocalValue(value);
    }
  }, [value, isFocused]);

  useEffect(() => {
    setLocalPort(port.toString());
  }, [port]);

  const detectedPaths = currentProject?.detectedPaths || [];

  const groupedSuggestions = useMemo(() => {
    const filter = localValue.toLowerCase().trim();
    const activePaths = detectedPaths.length > 0 ? detectedPaths : ['/'];

    // Filter paths based on search input
    const filtered = activePaths.filter((p) => !filter || p.toLowerCase().includes(filter));

    const groups: Record<string, string[]> = {};

    filtered.forEach((path) => {
      if (path === '/') {
        if (!groups['Application Root']) groups['Application Root'] = [];
        groups['Application Root'].push(path);
        return;
      }

      const parts = path.split('/').filter(Boolean);
      const groupName = parts.length > 0 ? `/${parts[0]}` : 'Application Root';

      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(path);
    });

    // Sort groups: "Application Root" first, then alphabetical
    const sortedGroupNames = Object.keys(groups).sort((a, b) => {
      if (a === 'Application Root') return -1;
      if (b === 'Application Root') return 1;
      return a.localeCompare(b);
    });

    return sortedGroupNames.map((name) => ({
      name,
      paths: groups[name].sort((a, b) => a.length - b.length || a.localeCompare(b)),
    }));
  }, [detectedPaths, localValue]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onSubmit(localValue);
      onChange(localValue);
      setShowSuggestions(false);
      (e.target as HTMLInputElement).blur();
    }
    if (e.key === 'Escape') {
      setShowSuggestions(false);
      (e.target as HTMLInputElement).blur();
    }
  };

  const handlePortSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newPort = parseInt(localPort);
    if (!isNaN(newPort) && newPort > 0 && newPort <= 65535 && onPortChange) {
      onPortChange(newPort);
    }
    setIsPopoverOpen(false);
  };

  const handleSelectPath = (path: string) => {
    setLocalValue(path);
    onChange(path);
    onSubmit(path);
    setShowSuggestions(false);
  };

  const handleAnalyzePaths = async () => {
    if (!currentProject) return;

    setIsAnalyzing(true);
    try {
      const res = await fetch(`/api/projects/${currentProject.id}/analyze-paths`, {
        method: 'POST',
      });

      if (!res.ok) throw new Error('Failed to analyze paths');

      const data = await res.json();
      setCurrentProject({
        ...currentProject,
        detectedPaths: data.paths,
      });
      toast.success(`${data.paths.length} routes discovered`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to analyze project structure');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle click outside for suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex items-center w-full max-w-4xl h-9 rounded-md border bg-background transition-all duration-150',
        isFocused ? 'border-primary' : 'border-border hover:border-muted-foreground/30',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
    >
      {/* Left Area: Port Indicator */}
      <div className="flex items-center shrink-0 h-full pl-2 pr-1.5 border-r border-border/40">
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <button
                  disabled={disabled}
                  className="flex items-center gap-2 px-1.5 py-1 rounded-md transition-all hover:bg-muted/60 active:bg-muted group/port cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  <div className="flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground transition-colors group-hover/port:text-foreground">
                    {port}
                  </span>
                </button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Change Port</p>
            </TooltipContent>
          </Tooltip>
          <PopoverContent
            className="w-64 p-3 shadow-md rounded-lg border-border bg-popover"
            align="start"
            sideOffset={8}
          >
            <form onSubmit={handlePortSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label
                  htmlFor="port-input"
                  className="text-xs font-semibold text-muted-foreground/80"
                >
                  Development Port
                </Label>
                <p className="text-[10px] text-muted-foreground leading-none">
                  Manual entry (1-65535)
                </p>
              </div>
              <div className="flex gap-2">
                <Input
                  id="port-input"
                  type="number"
                  min="1"
                  max="65535"
                  value={localPort}
                  onChange={(e) => setLocalPort(e.target.value)}
                  className="h-8 text-sm rounded-md border-border bg-muted/10 focus:bg-background"
                  autoFocus
                  placeholder="3000"
                />
                <Button type="submit" size="sm" className="h-8 px-3 text-xs font-medium rounded-md">
                  Apply
                </Button>
              </div>

              <div className="pt-1.5">
                <p className="text-[10px] font-semibold text-muted-foreground/60 mb-2 ml-0.5">
                  Suggested Ports
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[3000, 8000, 4000, 8080, 5173].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setLocalPort(p.toString());
                        if (onPortChange) onPortChange(p);
                        setIsPopoverOpen(false);
                      }}
                      className={cn(
                        'flex items-center justify-center h-7 px-2 rounded-md text-xs font-medium border transition-all',
                        port === p
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'border-border hover:bg-muted text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 mt-1.5 border-t border-border/40">
                <p className="text-[10px] font-semibold text-muted-foreground/60 mb-2 ml-0.5">
                  Server Controls
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {wcState === 'stopped' || wcState === 'idle' || wcState === 'error' ? (
                    <Button
                      size="sm"
                      variant="default"
                      className="h-8 w-full rounded-md font-medium text-[11px]"
                      onClick={() => {
                        if (onStartServer) onStartServer();
                        setIsPopoverOpen(false);
                      }}
                    >
                      <Rocket className="w-3.5 h-3.5 mr-2" />
                      Start Server
                    </Button>
                  ) : (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 flex-1 rounded-md font-medium text-[11px] border-border hover:bg-muted"
                        onClick={() => {
                          if (onStopServer) onStopServer();
                          setIsPopoverOpen(false);
                        }}
                      >
                        <div className="size-1.5 rounded-full bg-destructive mr-1.5" />
                        Stop
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 flex-1 rounded-md font-medium text-[11px]"
                        onClick={() => {
                          if (onRestartServer) onRestartServer();
                          setIsPopoverOpen(false);
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                        Restart
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </form>
          </PopoverContent>
        </Popover>
      </div>

      {/* Center Area: Editable Path */}
      <div className="flex-1 flex items-center h-full px-3 overflow-hidden relative">
        <div className="flex items-center gap-2 w-full max-w-2xl mx-auto">
          <Globe
            className={cn(
              'h-3.5 w-3.5 shrink-0 transition-colors text-muted-foreground/60',
              isFocused && 'text-primary/70',
            )}
          />
          <input
            value={localValue}
            onChange={(e) => {
              let val = e.target.value;
              if (!val.startsWith('/')) {
                val = '/' + val;
              }
              setLocalValue(val);
              setShowSuggestions(true);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              setIsFocused(true);
              setShowSuggestions(true);
            }}
            onBlur={(e) => {
              setIsFocused(false);
            }}
            disabled={disabled}
            className={cn(
              'flex-1 h-full text-xs bg-transparent border-none focus:outline-none transition-all font-normal',
              isFocused
                ? 'text-foreground placeholder:text-muted-foreground/45'
                : 'text-muted-foreground/80 placeholder:text-muted-foreground/35',
              'disabled:cursor-not-allowed',
            )}
            spellCheck={false}
            autoComplete="off"
            placeholder={placeholder}
          />
        </div>
      </div>

      {/* Popover / Suggestions Dropdown */}
      <AnimatePresence>
        {showSuggestions && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.99 }}
            className="absolute top-full left-0 right-0 mt-1.5 py-2.5 bg-background border border-border rounded-md shadow-md z-[100] overflow-hidden"
          >
            <div className="px-4 pb-2 mb-1.5 border-b border-border/40 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-muted-foreground/60">
                Route Navigator
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAnalyzePaths();
                }}
                disabled={isAnalyzing}
                className={cn(
                  'flex items-center justify-center p-1.5 transition-all text-primary hover:opacity-80 active:scale-90',
                  'bg-transparent border-none shadow-none outline-none focus:ring-0',
                  isAnalyzing && 'opacity-50 cursor-not-allowed',
                )}
                title={detectedPaths.length > 0 ? 'Re-analyze Routes' : 'Analyze Routes'}
              >
                {isAnalyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : detectedPaths.length > 0 ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="max-h-[260px] overflow-y-auto overflow-x-hidden custom-scrollbar">
              {detectedPaths.length === 0 && !isAnalyzing ? (
                <div className="py-6 px-6 text-center animate-in fade-in zoom-in-95 duration-350">
                  <p className="text-xs text-muted-foreground mb-4">
                    Live map of application routes has not been generated yet.
                  </p>
                  <Button
                    className="w-full h-8 rounded-md font-medium text-xs bg-primary hover:opacity-90 active:scale-95 transition-all"
                    onClick={handleAnalyzePaths}
                  >
                    Discover Routes
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedSuggestions.length > 0 ? (
                    groupedSuggestions.map((group) => (
                      <div key={group.name} className="space-y-0.5">
                        <div className="px-4 py-1 flex items-center gap-2 sticky top-0 bg-background z-10 border-y border-border/5">
                          <span className="text-[10px] font-semibold text-primary/70">
                            {group.name}
                          </span>
                        </div>

                        <div className="space-y-0.5">
                          {group.paths.map((path) => (
                            <button
                              key={path}
                              onClick={() => handleSelectPath(path)}
                              className="w-full flex items-center gap-2.5 px-4 py-1.5 text-xs text-left hover:bg-muted transition-all group"
                            >
                              <Globe className="w-3.5 h-3.5 text-muted-foreground/60 group-hover:text-primary transition-colors" />
                              <div className="flex flex-col min-w-0">
                                <span className="font-normal truncate text-foreground/80 group-hover:text-foreground">
                                  {path}
                                </span>
                              </div>
                              <ChevronRight className="ml-auto w-3 h-3 text-muted-foreground/20 group-hover:text-primary/60 transition-colors" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 px-4 text-center">
                      <p className="text-xs text-muted-foreground">No matching paths</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right Area: Action Buttons */}
      <div className="flex items-center gap-1 pr-2 shrink-0 h-full border-l border-border/40 pl-2">
        {onRefresh && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onRefresh}
                disabled={disabled}
                className="h-8 w-8 text-muted-foreground/60 hover:text-foreground hover:bg-muted/60 transition-all rounded-md"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>Refresh Preview</p>
            </TooltipContent>
          </Tooltip>
        )}

        {onExternalLink && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onExternalLink}
                disabled={disabled}
                className="h-8 w-8 text-muted-foreground/60 hover:text-foreground hover:bg-muted/60 transition-all rounded-md"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>Open in New Tab</p>
            </TooltipContent>
          </Tooltip>
        )}

        {onToggleResponsive && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleResponsive}
                disabled={disabled}
                className="h-8 w-8 text-muted-foreground/60 hover:text-foreground hover:bg-muted/60 transition-all rounded-md"
              >
                {responsiveIcon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>Responsive Mode</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
};
