'use client';

import { useEffect, useRef } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import CodeView from './CodeView';
import FileExplorer from './FileExplorer';
import TerminalUI from './TerminalUI';
import { useProjectStore } from '@/context';
import type { ImperativePanelHandle } from 'react-resizable-panels';

export default function CodeEditor() {
  const PanelGroup = ResizablePanelGroup as any;
  const { isTerminalOpen, setIsTerminalOpen } = useProjectStore();
  const terminalPanelRef = useRef<ImperativePanelHandle>(null);

  useEffect(() => {
    const panel = terminalPanelRef.current;
    if (!panel) return;

    if (isTerminalOpen) {
      if (panel.isCollapsed()) {
        panel.expand(20);
      }
    } else {
      if (!panel.isCollapsed()) {
        panel.collapse();
      }
    }
  }, [isTerminalOpen]);

  return (
    <PanelGroup
      autoSaveId="vibe-code-editor-horizontal"
      direction="horizontal"
      className="h-full w-full bg-background"
    >
      <ResizablePanel
        defaultSize={20}
        minSize={15}
        maxSize={40}
        collapsible={true}
        className="h-full"
      >
        <div className="h-full">
          <FileExplorer />
        </div>
      </ResizablePanel>

      <ResizableHandle className="hover:bg-primary/20 transition-colors" />

      <ResizablePanel defaultSize={80} className="h-full">
        <PanelGroup autoSaveId="vibe-code-editor-vertical" direction="vertical" className="h-full">
          <ResizablePanel defaultSize={80} minSize={20}>
            <div className="h-full">
              <CodeView />
            </div>
          </ResizablePanel>

          <ResizableHandle className="hover:bg-primary/20 transition-colors" />

          {/* Terminal at bottom */}
          <ResizablePanel
            ref={terminalPanelRef}
            defaultSize={20}
            minSize={10}
            maxSize={80}
            collapsible={true}
            onCollapse={() => setIsTerminalOpen(false)}
            onExpand={() => setIsTerminalOpen(true)}
          >
            <div className="h-full">
              <TerminalUI />
            </div>
          </ResizablePanel>
        </PanelGroup>
      </ResizablePanel>
    </PanelGroup>
  );
}
