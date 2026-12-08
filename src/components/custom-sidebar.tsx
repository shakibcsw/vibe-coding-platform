'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Monitor,
  Smartphone,
  Layout,
  Loader2,
  MoreVertical,
  FolderOpen,
  Edit,
  Copy,
  Trash2,
  Link,
} from 'lucide-react';

import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const ProjectSkeleton = () => (
  <div className="space-y-4">
    <div className="bg-secondary ml-2 h-3 w-20 animate-pulse rounded" />
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-3">
          <div className="space-y-2">
            <div className="bg-secondary h-3 w-full animate-pulse rounded" />
            <div className="bg-secondary h-2 w-1/3 animate-pulse rounded" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

interface SidebarProps {
  sections: any[];
  loading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  className?: string; // Added className prop
  onRefresh?: () => void; // Added onRefresh callback
  onDeleteProject?: (id: string) => void; // Added onDeleteProject callback
}

export function Sidebar({
  sections,
  loading,
  isLoadingMore,
  hasMore,
  loadMore,
  searchQuery,
  setSearchQuery,
  className, // De-structured className
  onRefresh, // De-structured onRefresh
  onDeleteProject, // De-structured onDeleteProject
}: SidebarProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [projectToRename, setProjectToRename] = useState<any | null>(null);
  const [newName, setNewName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  const [projectToDelete, setProjectToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isDuplicatingId, setIsDuplicatingId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  useEffect(() => {
    if (deletedIds.length === 0) return;
    const allItemIds = new Set(
      sections?.flatMap((s) => s.items?.map((item: any) => item.id) || []) || [],
    );
    const stillPresent = deletedIds.filter((id) => allItemIds.has(id));
    if (stillPresent.length !== deletedIds.length) {
      setDeletedIds(stillPresent);
    }
  }, [sections, deletedIds]);

  const handleRename = async () => {
    if (!newName.trim() || !projectToRename) return;
    setIsRenaming(true);
    try {
      const res = await fetch(`/api/projects/${projectToRename.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (res.ok) {
        toast.success('Project renamed successfully');
        setProjectToRename(null);
        setNewName('');
        if (onRefresh) onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Failed to rename project');
      }
    } catch (e) {
      console.error('Rename error:', e);
      toast.error('An error occurred while renaming the project');
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDuplicate = async (projectId: string) => {
    setIsDuplicatingId(projectId);
    try {
      const res = await fetch(`/api/projects/${projectId}/duplicate`, {
        method: 'POST',
      });
      if (res.ok) {
        toast.success('Project duplicated successfully');
        if (onRefresh) onRefresh();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Failed to duplicate project');
      }
    } catch (e) {
      console.error('Duplication error:', e);
      toast.error('An error occurred while duplicating the project');
    } finally {
      setIsDuplicatingId(null);
    }
  };

  const handleCopyLink = (projectId: string) => {
    try {
      const url = `${window.location.origin}/project/${projectId}`;
      navigator.clipboard.writeText(url);
      toast.success('Project link copied to clipboard');
    } catch (e) {
      console.error('Copy link error:', e);
      toast.error('Failed to copy link');
    }
  };

  const handleDelete = async () => {
    if (!projectToDelete) return;
    const idToDelete = projectToDelete.id;
    // Optimistically hide the project immediately in the UI
    setDeletedIds((prev) => [...prev, idToDelete]);
    if (onDeleteProject) {
      onDeleteProject(idToDelete);
    }
    setProjectToDelete(null); // Close dialog
    setIsDeleting(false); // Reset isDeleting just in case

    try {
      const res = await fetch(`/api/projects/${idToDelete}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success('Project deleted successfully');
      } else {
        // Rollback on failure
        if (onRefresh) onRefresh();
        setDeletedIds((prev) => prev.filter((id) => id !== idToDelete));
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Failed to delete project');
      }
    } catch (e) {
      console.error('Delete error:', e);
      // Rollback on failure
      if (onRefresh) onRefresh();
      setDeletedIds((prev) => prev.filter((id) => id !== idToDelete));
      toast.error('An error occurred while deleting the project');
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = () => {
      if (!hasMore || isLoadingMore || searchQuery) return;

      const { scrollTop, scrollHeight, clientHeight } = el;
      if (scrollTop + clientHeight >= scrollHeight - 50) {
        loadMore();
      }
    };

    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, [hasMore, isLoadingMore, loadMore, searchQuery]);

  const filteredSections = (sections || [])
    .map((section) => ({
      ...section,
      items: (section.items || []).filter((item: any) => !deletedIds.includes(item.id)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <aside
      className={cn(
        'bg-sidebar border-sidebar-border h-screen w-[340px] flex-col border-r transition-colors duration-300',
        className ? cn('flex', className) : 'hidden lg:flex',
      )}
    >
      {/* Search Header */}
      <div className="p-4 pt-6">
        <div className="group relative">
          <Search className="text-muted-foreground group-focus-within:text-foreground absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects"
            className="bg-secondary/50 border-border text-foreground placeholder:text-muted-foreground focus:border-border w-full rounded-full border py-2.5 pr-4 pl-11 text-sm font-medium transition-all outline-none"
          />
        </div>
      </div>

      {/* Navigation */}
      <div
        ref={scrollRef}
        className="scrollbar-hide mt-4 flex-1 space-y-8 overflow-y-auto px-4 pb-8"
      >
        {loading ? (
          <div className="space-y-8">
            <ProjectSkeleton />
            <ProjectSkeleton />
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center space-y-2 py-20 text-center">
            <div className="bg-secondary flex h-10 w-10 items-center justify-center rounded-full">
              <Search className="text-muted-foreground h-5 w-5" />
            </div>
            <p className="text-muted-foreground px-4 text-xs font-medium">No projects found</p>
          </div>
        ) : (
          <>
            {filteredSections.map((section) => (
              <div key={section.title} className="space-y-4">
                <h3 className="text-muted-foreground px-2 text-[11px] font-bold">
                  {section.title}
                </h3>
                <div className="space-y-1">
                  {section.items.map((item: any) => (
                    <div
                      key={item.id}
                      className="hover:bg-secondary group flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left transition-all relative"
                    >
                      <div
                        onClick={() => router.push(`/project/${item.id}`)}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <span className="text-foreground block truncate text-sm font-semibold transition-colors">
                          {item.name || item.title}
                        </span>
                        <span className="text-muted-foreground block text-[10px] font-medium">
                          {getRelativeTime(item.updatedAt)}
                        </span>
                      </div>

                      <div className="flex items-center shrink-0">
                        {isDuplicatingId === item.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 hover:bg-muted/80 rounded-lg transition-all"
                              >
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem
                                onClick={() => router.push(`/project/${item.id}`)}
                                className="cursor-pointer"
                              >
                                <FolderOpen className="mr-2 h-4 w-4" />
                                <span>Open</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setProjectToRename(item);
                                  setNewName(item.name || item.title || '');
                                }}
                                className="cursor-pointer"
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                <span>Rename</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDuplicate(item.id)}
                                className="cursor-pointer"
                              >
                                <Copy className="mr-2 h-4 w-4" />
                                <span>Duplicate</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleCopyLink(item.id)}
                                className="cursor-pointer"
                              >
                                <Link className="mr-2 h-4 w-4" />
                                <span>Copy Link</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setProjectToDelete(item)}
                                variant="destructive"
                                className="cursor-pointer"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {isLoadingMore && (
              <div className="flex justify-center p-4">
                <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" />
              </div>
            )}
          </>
        )}
      </div>

      {/* Rename Dialog */}
      <Dialog
        open={!!projectToRename}
        onOpenChange={(open) => {
          if (!open) {
            setProjectToRename(null);
            setNewName('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Project</DialogTitle>
            <DialogDescription>Enter a new name for your project.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Project name"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename();
              }}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setProjectToRename(null);
                setNewName('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleRename} disabled={isRenaming}>
              {isRenaming ? 'Renaming...' : 'Rename'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={!!projectToDelete}
        onOpenChange={(open) => {
          if (!open) setProjectToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the project and all its
              files and chat messages.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}

// Helper function to get relative time
function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'just now';
  if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  }
  const years = Math.floor(diffDays / 365);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}
