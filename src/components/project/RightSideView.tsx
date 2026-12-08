'use client';

import { authClient } from '@/lib/auth-client';
import { UserMenu } from '@/components/user-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useProjectStore } from '@/context';
import {
  Download,
  ExternalLink,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal,
} from 'lucide-react';
import { Icon } from '@iconify/react';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import { uniqueNamesGenerator, adjectives, animals } from 'unique-names-generator';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'motion/react';
import React, { useState } from 'react';
import CodeEditor from '../editor/CodeEditor';
import { CustomSearchBar } from './CustomSearchBar';
import CustomTabs from './CustomTabs';
import WebPreview from './WebPreview';
import { useWebContainerContext } from '@/context/WebContainerContext';
import { downloadProjectAsZip } from '@/lib/download';
import { cn } from '@/lib/utils';

type ResponsiveMode = 'desktop' | 'tablet' | 'mobile';

const RightSideView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentProject,
    activePreviewRoute,
    pendingPreviewRoute,
    setPendingPreviewRoute,
    isSyncing,
    syncWithGithub,
    isSidebarOpen,
    setIsSidebarOpen,
    isTerminalOpen,
    setIsTerminalOpen,
  } = useProjectStore();
  const {
    url: previewUrl,
    port,
    setPort,
    instance,
    startDevServer,
    stopDevServer,
  } = useWebContainerContext();

  const [repos, setRepos] = useState<any[]>([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [isGithubConnected, setIsGithubConnected] = useState(true);

  // GitHub Popover State
  const [isGithubPopoverOpen, setIsGithubPopoverOpen] = useState(false);
  const [isCreatingRepo, setIsCreatingRepo] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeletingRepo, setIsDeletingRepo] = useState(false);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [repoName, setRepoName] = useState('');
  const [repoDescription, setRepoDescription] = useState('');
  const [repoPrivate, setRepoPrivate] = useState(true);

  const fetchRepos = async () => {
    try {
      setIsLoadingRepos(true);
      const res = await fetch('/api/github/repos');
      const data = await res.json();

      if (data.error === 'GitHub not connected') {
        setIsGithubConnected(false);
        return;
      }

      if (data.repos) {
        setRepos(data.repos);
        setIsGithubConnected(true);
      }
    } catch (err) {
      console.error('Failed to fetch repos', err);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const handleConnectGithub = async () => {
    await authClient.signIn.social({
      provider: 'github',
      callbackURL: window.location.href,
    });
  };

  const handlePopoverOpenChange = (open: boolean) => {
    setIsGithubPopoverOpen(open);
    if (open) {
      if (!currentProject?.githubRepo) {
        setIsCreatingRepo(true); // Default to creation form as requested
        fetchRepos();
      }
    }
  };

  const handleGenerateRepoName = () => {
    const randomName = uniqueNamesGenerator({
      dictionaries: [adjectives, animals],
      length: 2,
      separator: '-',
      style: 'lowerCase',
    });
    setRepoName(randomName);
  };

  const handleCreateRepo = async () => {
    if (!repoName.trim() || !currentProject) return;
    try {
      setIsSubmitting(true);
      const res = await fetch('/api/github/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: repoName.trim(),
          description: repoDescription,
          isPrivate: repoPrivate,
          projectId: currentProject.id,
        }),
      });
      const data = await res.json();
      if (data.repo) {
        useProjectStore.getState().setCurrentProject({
          ...currentProject,
          githubRepo: data.repo.full_name,
        });

        // Trigger initial sync for the newly created repo
        syncWithGithub(undefined, 'Initial commit: project setup');

        setIsGithubPopoverOpen(false);
        setRepoName('');
        setRepoDescription('');
        toast.success('Repository created and sync initiated!');
      } else {
        toast.error(data.error || 'Failed to create repository');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLinkRepo = async (full_name: string) => {
    if (!currentProject) return;
    try {
      if (full_name === '') setIsUnlinking(true);
      const res = await fetch('/api/github/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name, projectId: currentProject.id }),
      });
      const data = await res.json();
      if (data.workspace) {
        useProjectStore.getState().setCurrentProject(data.workspace);
        if (full_name === '') {
          setIsGithubPopoverOpen(false);
          toast.success('GitHub repository unlinked');
        } else {
          // New connection, trigger initial sync with a descriptive message
          syncWithGithub(undefined, 'Initial commit: project setup');
          toast.success('GitHub repository linked successfully');
        }
      } else if (data.error) {
        toast.error(data.error);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to link repository');
    } finally {
      setIsUnlinking(false);
    }
  };

  const handleDeleteRepo = async () => {
    if (!currentProject) return;
    try {
      setIsDeletingRepo(true);
      const res = await fetch('/api/github/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: currentProject.id }),
      });
      const data = await res.json();
      if (res.status === 403) {
        toast.error('Permission denied', {
          description: "Please sign out and sign back in to grant 'delete_repo' permission.",
        });
        return;
      }

      if (data.workspace) {
        useProjectStore.getState().setCurrentProject(data.workspace);
        setIsGithubPopoverOpen(false);
        toast.success('Repository deleted and unlinked successfully');
      } else if (data.error) {
        toast.error(data.error);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete repository');
    } finally {
      setIsDeletingRepo(false);
    }
  };

  const [url, setUrl] = useState('/');

  React.useEffect(() => {
    if (activePreviewRoute) {
      setUrl(activePreviewRoute);
    }
  }, [activePreviewRoute]);
  const [responsiveMode, setResponsiveMode] = useState<ResponsiveMode>('desktop');
  const [reloadKey, setReloadKey] = useState(0);

  const { state } = useWebContainerContext();
  const hasAutoSwitchedRef = React.useRef(false);

  React.useEffect(() => {
    if (state === 'ready') {
      if (!hasAutoSwitchedRef.current) {
        setActiveTab('web-preview');
        hasAutoSwitchedRef.current = true;
      }

      // Apply pending route after mount/install is finished
      if (pendingPreviewRoute) {
        setUrl(pendingPreviewRoute);
        setPendingPreviewRoute(null);
      }
    } else {
      hasAutoSwitchedRef.current = false;
    }
  }, [state, setActiveTab, pendingPreviewRoute, setPendingPreviewRoute]);

  const handleRefresh = () => {
    setReloadKey((prev) => prev + 1);
  };

  const handleResponsiveModeToggle = () => {
    const modes: ResponsiveMode[] = ['desktop', 'tablet', 'mobile'];
    const currentIndex = modes.indexOf(responsiveMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    setResponsiveMode(modes[nextIndex]);
  };

  const getResponsiveIcon = () => {
    switch (responsiveMode) {
      case 'desktop':
        return <Monitor className="h-3 w-3" />;
      case 'tablet':
        return <Tablet className="h-3 w-3" />;
      case 'mobile':
        return <Smartphone className="h-3 w-3" />;
    }
  };

  const handleExternalLink = () => {
    if (previewUrl) {
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      window.open(`${previewUrl}${cleanPath}`, '_blank');
    }
  };

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-full h-full rounded-xl flex flex-col overflow-hidden">
        <header className="sticky top-0 z-20 h-14 flex items-center justify-between shrink-0 gap-4 px-4 bg-background/50 backdrop-blur-md border-b border-border/5 transition-all">
          <div className="flex items-center gap-4 flex-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              title={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
            >
              {isSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </Button>
            <CustomTabs activeTab={activeTab} onTabChange={setActiveTab} />

            {activeTab === 'code-editor' && (
              <Button
                variant={isTerminalOpen ? 'secondary' : 'ghost'}
                size="icon"
                className={cn(
                  'h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 transition-colors',
                  isTerminalOpen && 'bg-accent text-foreground',
                )}
                onClick={() => setIsTerminalOpen(!isTerminalOpen)}
                title={isTerminalOpen ? 'Collapse Terminal' : 'Expand Terminal'}
              >
                <Terminal className="w-4 h-4" />
              </Button>
            )}

            <AnimatePresence>
              {activeTab === 'web-preview' && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex-1 max-w-3xl w-full"
                >
                  <CustomSearchBar
                    value={url}
                    onChange={setUrl}
                    onSubmit={() => {}}
                    onRefresh={handleRefresh}
                    onExternalLink={previewUrl ? handleExternalLink : undefined}
                    onToggleResponsive={handleResponsiveModeToggle}
                    responsiveIcon={getResponsiveIcon()}
                    placeholder="Search or enter path..."
                    port={port || 3000}
                    onPortChange={(newPort) => {
                      setPort(newPort);
                    }}
                    onRestartServer={() => instance && startDevServer(instance)}
                    onStopServer={() => stopDevServer()}
                    onStartServer={() => instance && startDevServer(instance)}
                    files={currentProject?.files}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center space-x-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-popover border-border text-popover-foreground">
                <AlertDialogHeader>
                  <AlertDialogTitle>Download Project Files</AlertDialogTitle>
                  <AlertDialogDescription className="text-muted-foreground">
                    This will download all your project files and folders as a ZIP file.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="bg-transparent border-border text-foreground hover:bg-accent">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() => {
                      if (currentProject?.files) {
                        downloadProjectAsZip(
                          currentProject.name || 'project',
                          currentProject.files as Record<string, { content: string }>,
                        );
                      }
                    }}
                  >
                    Download ZIP
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Popover open={isGithubPopoverOpen} onOpenChange={handlePopoverOpenChange}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent',
                    currentProject?.githubRepo && 'text-primary hover:text-primary',
                  )}
                >
                  <Icon icon="lucide:github" className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-64 p-3 bg-popover border border-border text-popover-foreground shadow-sm rounded-md"
                align="end"
                sideOffset={12}
              >
                {currentProject?.githubRepo ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">GitHub Link</span>
                      <span
                        className={cn(
                          'text-[10px] font-medium',
                          isSyncing ? 'text-primary animate-pulse' : 'text-emerald-500',
                        )}
                      >
                        {isSyncing ? 'syncing...' : 'active'}
                      </span>
                    </div>
                    <div className="text-muted-foreground font-mono text-[11px] truncate">
                      {currentProject.githubRepo}
                    </div>
                    <div className="flex gap-2 pt-1 border-t border-border/40 mt-1">
                      <button
                        className="text-primary hover:underline text-xs bg-transparent border-none cursor-pointer p-0"
                        onClick={() =>
                          window.open(`https://github.com/${currentProject.githubRepo}`, '_blank')
                        }
                      >
                        Open repo
                      </button>
                      <span className="text-muted-foreground/35 select-none">•</span>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button className="text-destructive hover:underline text-xs bg-transparent border-none cursor-pointer p-0">
                            Disconnect
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-background border-border text-foreground max-w-xs rounded-md p-4">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-sm font-bold">
                              Disconnect GitHub
                            </AlertDialogTitle>
                            <AlertDialogDescription className="text-xs text-muted-foreground">
                              This unlinks the repository from your project workspace.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter className="flex gap-2 mt-4">
                            <AlertDialogCancel className="h-8 text-xs rounded-md">
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={(e) => {
                                e.preventDefault();
                                handleLinkRepo('');
                              }}
                              className="h-8 text-xs bg-secondary hover:bg-secondary/80 text-foreground rounded-md"
                            >
                              Unlink
                            </AlertDialogAction>
                            <AlertDialogAction
                              onClick={(e) => {
                                e.preventDefault();
                                handleDeleteRepo();
                              }}
                              className="h-8 text-xs bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-md"
                            >
                              Delete Repo
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {!isGithubConnected ? (
                      <div className="space-y-2 py-1 text-center">
                        <p className="text-xs text-muted-foreground leading-normal">
                          Connect your GitHub account to sync project files.
                        </p>
                        <Button
                          size="sm"
                          className="w-full text-xs h-8 rounded-md"
                          onClick={handleConnectGithub}
                        >
                          Connect GitHub
                        </Button>
                      </div>
                    ) : isCreatingRepo ? (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">New Repository</span>
                          <button
                            onClick={() => setIsCreatingRepo(false)}
                            className="text-xs text-primary hover:underline bg-transparent border-none cursor-pointer p-0"
                          >
                            Link Existing
                          </button>
                        </div>
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <Label className="text-[10px] text-muted-foreground">Name</Label>
                              <button
                                onClick={handleGenerateRepoName}
                                className="text-primary hover:text-primary/80 p-0 bg-transparent border-none cursor-pointer"
                                title="Generate Name"
                              >
                                <Sparkles className="size-3" />
                              </button>
                            </div>
                            <Input
                              placeholder="repo-name"
                              value={repoName}
                              onChange={(e) => setRepoName(e.target.value)}
                              className="h-8 rounded-md bg-muted/20 border-border text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px] text-muted-foreground">Description</Label>
                            <Input
                              placeholder="Optional description"
                              value={repoDescription}
                              onChange={(e) => setRepoDescription(e.target.value)}
                              className="h-8 rounded-md bg-muted/20 border-border text-xs"
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground">
                              Private Repository
                            </span>
                            <Switch
                              checked={repoPrivate}
                              onCheckedChange={setRepoPrivate}
                              className="scale-75 origin-right"
                            />
                          </div>
                        </div>

                        <Button
                          className="w-full h-8 text-xs rounded-md"
                          onClick={handleCreateRepo}
                          disabled={!repoName.trim() || isSubmitting}
                        >
                          {isSubmitting ? 'Creating...' : 'Create & Link'}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">Link Repository</span>
                          <button
                            onClick={() => setIsCreatingRepo(true)}
                            className="text-xs text-primary hover:underline bg-transparent border-none cursor-pointer p-0"
                          >
                            Create New
                          </button>
                        </div>
                        <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
                          {isLoadingRepos ? (
                            <div className="py-4 text-center">
                              <RefreshCw className="size-4 animate-spin mx-auto text-muted-foreground/30" />
                            </div>
                          ) : repos.length > 0 ? (
                            repos.map((repo) => (
                              <button
                                key={repo.id}
                                onClick={() => handleLinkRepo(repo.full_name)}
                                className="w-full text-left py-1.5 px-2 rounded-md hover:bg-muted text-xs truncate block cursor-pointer transition-colors border-none bg-transparent"
                              >
                                {repo.name}
                              </button>
                            ))
                          ) : (
                            <p className="text-[11px] text-muted-foreground text-center py-4">
                              No repositories found
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </PopoverContent>
            </Popover>

            <div className="pl-2 border-l border-border h-8 flex items-center">
              <UserMenu />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-hidden relative border-t border-border">
          <motion.div
            initial={false}
            animate={{
              opacity: activeTab === 'code-editor' ? 1 : 0,
              x: activeTab === 'code-editor' ? 0 : -20,
              pointerEvents: activeTab === 'code-editor' ? 'auto' : 'none',
            }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute inset-0 h-full w-full"
          >
            <CodeEditor />
          </motion.div>

          <motion.div
            initial={false}
            animate={{
              opacity: activeTab === 'web-preview' ? 1 : 0,
              x: activeTab === 'web-preview' ? 0 : 20,
              pointerEvents: activeTab === 'web-preview' ? 'auto' : 'none',
            }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute inset-0 h-full w-full"
          >
            <WebPreview
              url={url}
              setUrl={setUrl}
              responsiveMode={responsiveMode}
              reloadKey={reloadKey}
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default RightSideView;
