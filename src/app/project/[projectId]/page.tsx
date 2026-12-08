'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import LeftSideView from '@/components/project/LeftSideView';
import RightSideView from '@/components/project/RightSideView';
import { useProjectStore } from '@/context';
import { WebContainerProvider } from '@/context/WebContainerContext';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';

import { ExpoQRDialog } from '@/components/project/ExpoQRDialog';

export default function ProjectPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const projectId = params.projectId as string;
  const { currentProject, setCurrentProject, setMessages, isSidebarOpen, setIsSidebarOpen } =
    useProjectStore();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const panelRef = useRef<any>(null);

  useEffect(() => {
    setMounted(true);
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch workspace');
        }
        const data = await response.json();
        if (data.workspace) {
          setCurrentProject(data.workspace);
          if (data.workspace.messages) {
            setMessages(data.workspace.messages);
          }
        }
      } catch (err: any) {
        console.error('Failed to fetch workspace:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [projectId, setCurrentProject, setMessages]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    if (isSidebarOpen) {
      if (panel.isCollapsed()) {
        panel.expand();
      }
    } else {
      if (!panel.isCollapsed()) {
        panel.collapse();
      }
    }
  }, [isSidebarOpen]);

  if (!mounted || loading) return null;

  if (error) {
    return (
      <div className="w-full h-screen flex items-center justify-center text-foreground bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Error</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  const PanelGroup = ResizablePanelGroup as any;

  return (
    <WebContainerProvider key={projectId}>
      <div className="w-full h-screen relative flex text-foreground overflow-hidden">
        <PanelGroup direction="horizontal" className="h-full w-full">
          {/* Left Side: Chat & File Tree */}
          <ResizablePanel
            ref={panelRef}
            collapsible={true}
            defaultSize={25}
            minSize={15}
            maxSize={50}
            onCollapse={() => setIsSidebarOpen(false)}
            onExpand={() => setIsSidebarOpen(true)}
            className="h-full"
          >
            <div className="h-full w-full overflow-hidden">
              <LeftSideView />
            </div>
          </ResizablePanel>

          {isSidebarOpen && <ResizableHandle className="hover:bg-primary/20 transition-colors" />}

          {/* Right Side: Preview/Editor */}
          <ResizablePanel defaultSize={75} className="h-full">
            <div className="h-full w-full overflow-hidden">
              <RightSideView />
            </div>
          </ResizablePanel>
        </PanelGroup>
      </div>
      <ExpoQRDialog />
    </WebContainerProvider>
  );
}
