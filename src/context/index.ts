import { create } from 'zustand';
import { debounce } from 'lodash';

// Helper for API calls
const saveToDb = async (id: string, files: any) => {
  try {
    await fetch(`/api/projects/${id}/files`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ files }),
    });
  } catch (error) {
    console.error('Failed to update files:', error);
  }
};

const debouncedSave = debounce(saveToDb, 2000);

export type Project = {
  id: string;
  name: string;
  userId: string;
  app_type?: string;
  files: any;
  detectedPaths?: string[];
  githubRepo?: string | null;
  updatedAt: string;
  createdAt: string;
  messages?: any[];
};

export type TabType = 'code-editor' | 'web-preview';
export type StreamingStatus = 'idle' | 'streaming' | 'finished';

interface ProjectStore {
  projects: Project[];
  setProjects: (projects: Project[] | ((projects: Project[]) => Project[])) => void;

  // SingleStack State
  messages: any[];
  setMessages: (messages: any[] | ((messages: any[]) => any[])) => void;
  stackDetails: any;
  currentProject: Project | null;
  setCurrentProject: (workspace: Project | null) => void;
  sendMessage: (content: string) => Promise<void>;
  streamingStatus: StreamingStatus;
  setStreamingStatus: (status: StreamingStatus) => void;
  stopStreaming: () => void;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  activeFile: string | null;
  setActiveFile: (path: string | null) => void;
  openFiles: string[];
  setOpenFiles: (files: string[]) => void;
  addOpenFile: (path: string) => void;
  closeFile: (path: string) => void;
  updateFiles: (files: any) => Promise<void>;
  modifiedFiles: Record<string, string>;
  markFileAsDirty: (path: string, originalContent: string) => void;
  saveFile: (path: string) => Promise<void>;
  discardChanges: (path: string) => void;
  selectedContexts: Array<{
    id: string;
    path: string;
    fromLine: number;
    toLine: number;
    content: string;
  }>;
  addSelectedContext: (context: {
    path: string;
    fromLine: number;
    toLine: number;
    content: string;
  }) => void;
  removeSelectedContext: (id: string) => void;
  activePreviewRoute: string;
  setActivePreviewRoute: (route: string) => void;
  pendingPreviewRoute: string | null;
  setPendingPreviewRoute: (route: string | null) => void;
  chatInput: string;
  setChatInput: (input: string) => void;
  showExpoQR: boolean;
  setShowExpoQR: (show: boolean) => void;
  expoQRData: string | null;
  setExpoQRData: (data: string | null) => void;
  syncWithGithub: (changedFile?: any, customMessage?: string) => Promise<void>;
  isSyncing: boolean;
  setIsSyncing: (status: boolean) => void;
  credits: number | null;
  fetchCredits: () => Promise<void>;

  // Terminal Error State
  terminalError: { message: string; exitCode?: number } | null;
  setTerminalError: (error: { message: string; exitCode?: number } | null) => void;

  // UI State
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  isTerminalOpen: boolean;
  setIsTerminalOpen: (isOpen: boolean) => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  setProjects: (projects) =>
    set((state) => ({
      projects: typeof projects === 'function' ? projects(state.projects) : projects,
    })),

  isSidebarOpen: true,
  setIsSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
  isTerminalOpen: true,
  setIsTerminalOpen: (isOpen) => set({ isTerminalOpen: isOpen }),

  isSyncing: false,
  setIsSyncing: (status) => set({ isSyncing: status }),
  syncWithGithub: async (changedFile?: any, customMessage?: string) => {
    const { currentProject, isSyncing, setIsSyncing } = useProjectStore.getState();
    if (!currentProject?.githubRepo || isSyncing) return;

    try {
      setIsSyncing(true);
      const res = await fetch(`/api/projects/${currentProject.id}/github/commit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commitMessage: customMessage || '',
          changedFile,
        }),
      });

      if (!res.ok) {
        console.error('Auto-sync failed');
      }
    } catch (err) {
      console.error('GitHub Sync Error:', err);
    } finally {
      setIsSyncing(false);
    }
  },
  credits: null,
  fetchCredits: async () => {
    try {
      const res = await fetch('/api/user/credits');
      if (res.ok) {
        const data = await res.json();
        set({ credits: data.credits });
      }
    } catch (err) {
      console.error('Failed to fetch credits:', err);
    }
  },
  terminalError: null,
  setTerminalError: (error) => set({ terminalError: error }),

  // SingleStack Implementation
  messages: [],
  setMessages: (messages) =>
    set((state) => ({
      messages: typeof messages === 'function' ? messages(state.messages) : messages,
    })),
  stackDetails: { stack: { name: 'Mock Project' } },
  currentProject: null,
  setCurrentProject: (workspace) => set({ currentProject: workspace }),
  streamingStatus: 'idle',
  setStreamingStatus: (status) => set({ streamingStatus: status }),
  stopStreaming: () => set({ streamingStatus: 'idle' }),
  activeTab: 'code-editor',
  setActiveTab: (tab) => set({ activeTab: tab }),
  activeFile: null,
  setActiveFile: (path: string | null) => set({ activeFile: path }),
  openFiles: [],
  setOpenFiles: (files) => set({ openFiles: files }),
  addOpenFile: (path: string) =>
    set((state) => {
      // If already open, just switch focus
      if (state.openFiles.includes(path)) {
        return { activeFile: path };
      }

      // Add new file and keep only the last 5 (FIFO)
      const newOpenFiles = [...state.openFiles, path].slice(-5);

      return {
        openFiles: newOpenFiles,
        activeFile: path,
      };
    }),
  closeFile: (path: string) =>
    set((state) => {
      const newOpenFiles = state.openFiles.filter((f) => f !== path);
      let newActiveFile = state.activeFile;

      // If we closed the active file, switch to the last remaining tab or null
      if (state.activeFile === path) {
        newActiveFile = newOpenFiles.length > 0 ? newOpenFiles[newOpenFiles.length - 1] : null;
      }

      return {
        openFiles: newOpenFiles,
        activeFile: newActiveFile,
      };
    }),
  updateFiles: async (files: any) => {
    const { currentProject, activeFile, modifiedFiles } = useProjectStore.getState();
    if (!currentProject) return;

    // Store original content if not already dirty and active file exists in the update
    if (activeFile && files[activeFile]) {
      if (!modifiedFiles[activeFile]) {
        const originalContent = currentProject.files[activeFile]?.content || '';
        set((state) => ({
          modifiedFiles: {
            ...state.modifiedFiles,
            [activeFile]: originalContent,
          },
        }));
      }
    }

    // Persist to DB using debounced save for better performance
    debouncedSave(currentProject.id, files);

    // Update local state
    set((state) => ({
      currentProject: state.currentProject ? { ...state.currentProject, files } : null,
    }));
  },
  modifiedFiles: {},
  markFileAsDirty: (path, originalContent) =>
    set((state) => ({
      modifiedFiles: {
        ...state.modifiedFiles,
        [path]: originalContent,
      },
    })),
  saveFile: async (path) => {
    const state = useProjectStore.getState();
    const currentProject = state.currentProject;
    if (!currentProject) return;

    const oldContent = state.modifiedFiles[path];
    const newContent = currentProject.files[path]?.content || '';

    await saveToDb(currentProject.id, currentProject.files);

    set((state) => {
      const newModifiedFiles = { ...state.modifiedFiles };
      delete newModifiedFiles[path];
      return { modifiedFiles: newModifiedFiles };
    });

    // Trigger Github Sync if linked
    if (currentProject.githubRepo) {
      setTimeout(() => {
        useProjectStore.getState().syncWithGithub({
          path,
          oldContent,
          newContent,
        });
      }, 500);
    }
  },
  discardChanges: (path) => {
    set((state) => {
      if (!state.currentProject || !state.modifiedFiles[path]) return state;

      const originalContent = state.modifiedFiles[path];
      const newFiles = { ...state.currentProject.files };
      newFiles[path] = { ...newFiles[path], content: originalContent };

      const newModifiedFiles = { ...state.modifiedFiles };
      delete newModifiedFiles[path];

      return {
        currentProject: { ...state.currentProject, files: newFiles },
        modifiedFiles: newModifiedFiles,
      };
    });
  },
  selectedContexts: [],
  addSelectedContext: (context) =>
    set((state) => ({
      selectedContexts: [
        ...state.selectedContexts,
        { ...context, id: Math.random().toString(36).substr(2, 9) },
      ],
    })),
  removeSelectedContext: (id) =>
    set((state) => ({
      selectedContexts: state.selectedContexts.filter((c) => c.id !== id),
    })),
  activePreviewRoute: '/',
  setActivePreviewRoute: (route: string) => set({ activePreviewRoute: route }),
  pendingPreviewRoute: null,
  setPendingPreviewRoute: (route: string | null) => set({ pendingPreviewRoute: route }),
  chatInput: '',
  setChatInput: (input: string) => set({ chatInput: input }),
  showExpoQR: false,
  setShowExpoQR: (show) => set({ showExpoQR: show }),
  expoQRData: null,
  setExpoQRData: (data) => set({ expoQRData: data }),
  sendMessage: async (content) => {
    // Add user message
    const newUserMessage = {
      role: 'user',
      parts: [{ type: 'text', text: content }],
    };
    set((state) => ({
      messages: [...state.messages, newUserMessage],
      streamingStatus: 'streaming',
    }));

    // Mock response
    setTimeout(() => {
      set((state) => ({
        messages: [
          ...state.messages,
          {
            role: 'assistant',
            parts: [
              {
                type: 'text',
                text: 'This is a mock response to your message: ' + content,
              },
            ],
          },
        ],
        streamingStatus: 'idle',
      }));
    }, 1500);
  },
}));
