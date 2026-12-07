'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  CornerDownLeft,
  List,
  Search,
  Smartphone,
  Monitor,
  X,
  Loader2,
  RotateCcw,
  Layout,
  Menu,
  Paperclip,
  Mic,
  SendHorizontal,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/custom-sidebar';
import { UserMenu } from '@/components/user-menu';
import { ModeToggle } from '@/components/mode-toggle';
import { Logo } from '@/components/logo';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import Image from 'next/image';
import { uploadFileToS3 } from '@/lib/s3-client';
import { toast } from 'sonner';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { getRelativeTime } from '@/lib/utils/time';

// Constants and Helpers stay outside

const PROMPTS = {
  app: [
    'Food delivery App UI home screen with categorized restaurant listings and deals.',
    'Fitness tracker App UI with heart rate graph and daily step goal ring.',
    'Language learning App UI quiz page with a progress bar and multiple choice options.',
    "E-commerce App UI product detail page with image gallery and 'Add to Cart' button.",
    'Social media App UI profile page with post grid, follower count, and bio.',
    'Banking App UI dashboard showing account balance, recent transactions, and quick pay.',
    'Travel booking App UI search results with flight filters and price comparisons.',
    'Music streaming App UI player screen with album art, playback controls, and playlist.',
    'Meditation App UI home screen with calming background, daily session, and mood tracker.',
    'Crypto wallet App UI with asset list, balance chart, and send/receive buttons.',
    'Weather App UI forecast screen with hourly temperature, wind speed, and humidity.',
    'Recipe App UI discovery page with high-quality food photography and difficulty filters.',
    'Task management App UI board view with draggable cards and priority labels.',
    'Real estate App UI map view showing property pins and price cards.',
    "Appointment booking App UI calendar for a hair salon or doctor's office.",
    'Expense tracker App UI with pie chart breakdown and budget progress.',
    'Dating App UI discovery screen with swipe cards and user interest tags.',
    'Smart home control App UI with toggle switches for lights and temperature.',
    'Podcast player App UI screen with episode description and speed controls.',
    'Online course App UI dashboard with lesson progress and certificate preview.',
    'Car rental App UI checkout screen with insurance options and price breakdown.',
    'Event ticket booking App UI with QR code and seat selection.',
    'Job search App UI listing page with salary filters and easy apply button.',
    'Pet adoption App UI profile for a dog including health stats and personality traits.',
    'Personal journal App UI writing screen with mood icons and photo attachments.',
    'Coffee shop loyalty App UI with point balance and reward tiers.',
    'Parking finder App UI map showing available spots and hourly rates.',
    'Inventory management App UI scanner for warehouse workers.',
    'Gamified habit tracker App UI with streak icons and level-up rewards.',
    'Public transport App UI route planner with bus/train arrival times.',
  ],
  web: [
    'Web design for a luxury furniture e-commerce store.',
    'SaaS landing page with feature grid, pricing cards, and customer testimonials.',
    'Modern portfolio website for a freelance developer showcasing project case studies.',
    'Corporate marketing website for a green energy startup with interactive infographics.',
    'Online magazine layout with featured articles, categories, and newsletter signup.',
    'Admin dashboard for an analytics platform with sidebar and data tables.',
    'Non-profit organization homepage with donation goals and upcoming events.',
    'Real estate landing page with large hero image and property search bar.',
    'B2B software pricing page with multi-tier plans and FAQ section.',
    'Luxury travel agency website with curated destination galleries.',
    'Tech blog home page with latest posts, trending topics, and social links.',
    'Online learning platform landing page with course categories and instructor bios.',
    'Health and wellness blog with wellness tips and a shop for organic products.',
    'Law firm website with practice area icons and attorney profiles.',
    'Creative agency showcase with full-screen video background and project grid.',
    'Restaurant website with menu sections and reservation button.',
    'Software documentation site with sidebar navigation and search.',
    'Community forum landing page with category list and active thread previews.',
    'Web app login and signup page with social auth and background illustration.',
    'Cloud storage dashboard with file grid, folder navigation, and upload status.',
    'Digital marketing agency landing page with service icons and client logos.',
    'Event conference website with speaker lineup, schedule, and ticket links.',
    'Photography portfolio with masonry grid and lightbox preview.',
    'E-learning student dashboard with course cards and upcoming assignments.',
    'Finance news portal with stock ticker and top headlines.',
    'Portfolio for a UI/UX designer with process steps and before/after shots.',
    'Modern barber shop website with service price list and booking link.',
    'Gaming news site with game reviews, trailers, and platform filters.',
    'Architect firm portfolio with high-res project photos and blueprints.',
    'Yoga studio website with class schedule and instructor introductions.',
  ],
};

// Helper to group projects by date
const groupProjectsByDate = (projects: any[]) => {
  const sections: { title: string; items: any[] }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayItems = projects.filter((p) => new Date(p.updatedAt) >= today);
  const yesterdayItems = projects.filter((p) => {
    const d = new Date(p.updatedAt);
    return d >= yesterday && d < today;
  });
  const olderItems = projects.filter((p) => new Date(p.updatedAt) < yesterday);

  if (todayItems.length > 0) sections.push({ title: 'Today', items: todayItems });
  if (yesterdayItems.length > 0) sections.push({ title: 'Yesterday', items: yesterdayItems });
  if (olderItems.length > 0) sections.push({ title: 'Previous', items: olderItems });

  return sections;
};

const ProjectSkeleton = () => (
  <div className="space-y-4">
    <div className="bg-secondary ml-2 h-3 w-20 animate-pulse rounded" />
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <div className="bg-secondary h-12 w-12 shrink-0 animate-pulse rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="bg-secondary h-4 w-full animate-pulse rounded" />
            <div className="bg-secondary h-3 w-1/3 animate-pulse rounded" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default function Home() {
  return <HomeContent />;
}

// Attachment interface for legacy reference if needed, though PromptInput handles its own
interface Attachment {
  url: string; // The preview URL (blob or signed)
  path?: string; // The S3 path
  isUploading: boolean;
  file?: File;
  type?: string;
}

function HomeContent() {
  const [promptInput, setPromptInput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [isMounted, setIsMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [projects, setProjects] = useState<any[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 400);
  const router = useRouter();

  const fetchProjects = React.useCallback(
    async (isLoadMore = false) => {
      // Use internal state rather than constants from closure to keep dependency stable
      const currentProjects = projects;
      const skip = isLoadMore ? currentProjects.length : 0;

      if (isLoadMore && (isLoadingMore || !hasMore)) return;

      if (isLoadMore) setIsLoadingMore(true);
      else setLoadingProjects(true);

      try {
        const res = await fetch(
          `/api/projects?limit=20&skip=${skip}${debouncedSearchQuery ? `&search=${encodeURIComponent(debouncedSearchQuery)}` : ''}`,
        );
        if (res.ok) {
          const data = await res.json();

          if (data.length < 20) {
            setHasMore(false);
          } else {
            setHasMore(true);
          }

          if (isLoadMore) {
            setProjects((prev) => [...prev, ...data]);
          } else {
            setProjects(data);
          }
        }
      } catch (error) {
        console.error('Failed to fetch projects:', error);
      } finally {
        if (isLoadMore) setIsLoadingMore(false);
        else setLoadingProjects(false);
      }
    },
    [debouncedSearchQuery, hasMore, isLoadingMore, projects],
  );

  const [shuffledPrompts, setShuffledPrompts] = useState<string[]>([]);

  const refreshPrompts = React.useCallback(() => {
    const allPrompts = [...PROMPTS.app, ...PROMPTS.web];
    const shuffled = allPrompts.sort(() => Math.random() - 0.5).slice(0, 3);
    setShuffledPrompts(shuffled);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isMounted) {
      refreshPrompts();
    }
  }, [isMounted, refreshPrompts]);

  useEffect(() => {
    if (isMounted) {
      axios.get('/api/user/credits').then((res) => {
        if (res.data && typeof res.data.credits === 'number') {
          setCredits(res.data.credits);
        }
      });
      fetchProjects();
    }
  }, [debouncedSearchQuery, isMounted]);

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
            setPromptInput((prev) => prev + (prev ? ' ' : '') + transcript);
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

  const handleFormSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!promptInput.trim() && files.length === 0) return;

    setIsSubmitting(true);
    try {
      // 1. Upload files to S3
      const uploadedAttachments = await Promise.all(
        files.map(async (file) => {
          const result = await uploadFileToS3(file);
          return result.path;
        }),
      );

      // 2. Create project
      const response = await fetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: promptInput.slice(0, 30) || 'Untitled Design',
          title: promptInput.slice(0, 30) || 'Untitled Design',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create project');
      }

      const project = await response.json();

      // 3. Store initial prompt for the project page
      sessionStorage.setItem(
        `pending_prompt_${project.id}`,
        JSON.stringify({
          content: promptInput,
          attachments: uploadedAttachments,
        }),
      );

      router.push(`/project/${project.id}`);
    } catch (error) {
      console.error('Submission error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sections = groupProjectsByDate(projects);

  if (!isMounted) return null;

  return (
    <div className="bg-background text-foreground flex h-screen w-full flex-col overflow-hidden font-sans transition-colors duration-500">
      {/* Full-Width Top Header */}
      <header className="bg-background/50 z-40 flex w-full items-center justify-between px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Logo />
        </div>

        <div className="flex items-center gap-4">
          {credits !== null && isMounted && (
            <span className="mr-2 hidden text-xs font-medium text-zinc-500 sm:block">
              {(credits / 1000).toFixed(1)}K daily tokens remaining
            </span>
          )}
          <ModeToggle />
          <UserMenu />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar in a custom Card-like container */}
        <div className="hidden h-full w-[380px] shrink-0 p-4 lg:block">
          <Sidebar
            sections={sections}
            loading={loadingProjects}
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            loadMore={() => fetchProjects(true)}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            className="border-border bg-transparent h-full w-full rounded-2xl border shadow-none dark:bg-transparent"
            onRefresh={fetchProjects}
            onDeleteProject={(id) => setProjects((prev) => prev.filter((p) => p.id !== id))}
          />
        </div>

        {/* Main Content Area */}
        <main className="relative flex flex-1 flex-col overflow-hidden">
          {/* Main Content Area */}
          <div className="flex flex-1 overflow-hidden">
            {/* Center Workspace */}
            <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 pb-20">
              <div className="mb-12 w-full max-w-2xl space-y-12 pt-10">
                {/* Main Title Row */}
                <div className="flex flex-col items-center space-y-4 text-center">
                  <h1 className="text-foreground text-4xl leading-tight font-black tracking-tight md:text-5xl">
                    Welcome to Vibe...
                  </h1>
                </div>

                {/* Premium Chat Input */}
                <div className="group relative w-full">
                  <form
                    onSubmit={handleFormSubmit}
                    className="group-focus-within:border-primary/20 relative flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm transition-all duration-500 dark:border-border dark:bg-[#1c1c1c]"
                  >
                    {/* File attachment preview chips */}
                    {files.length > 0 && (
                      <div className="flex w-full flex-wrap items-center gap-2 p-3 border-b border-border/10">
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

                    <textarea
                      value={promptInput}
                      onChange={(e) => setPromptInput(e.target.value)}
                      placeholder="Describe your design vision..."
                      className="hide-scrollbar min-h-24 px-6 pt-4 text-sm font-medium outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 resize-none text-foreground"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleFormSubmit();
                        }
                      }}
                    />

                    <div className="flex justify-between items-center px-4 pb-4">
                      <div className="flex items-center gap-2">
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
                        <p className="hidden text-[10px] font-bold text-zinc-400 sm:block dark:text-zinc-600">
                          Press Enter to Generate
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting || (!promptInput.trim() && files.length === 0)}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground flex h-10 w-10 items-center justify-center rounded-full border border-black/5 p-0 shadow-xl transition-all disabled:opacity-30 dark:border-white/10 cursor-pointer"
                        title="Submit"
                      >
                        {isSubmitting ? (
                          <Loader2 className="size-4 animate-spin text-primary-foreground" />
                        ) : (
                          <CornerDownLeft className="size-5" />
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Prompt Suggestions */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="dark:text-muted-foreground text-sm font-medium text-zinc-500 capitalize">
                      Try these prompts
                    </h3>
                    <button
                      onClick={refreshPrompts}
                      className="rounded-full p-2 text-zinc-400 transition-colors hover:bg-black/5 hover:text-zinc-600 dark:text-zinc-500 dark:hover:bg-white/5 dark:hover:text-zinc-300"
                      title="Refresh prompts"
                    >
                      <RotateCcw className="size-4" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {shuffledPrompts.map((prompt: string, i: number) => (
                      <button
                        key={i}
                        onClick={() => {
                          setPromptInput(prompt);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="dark:hover:border-primary/30 group rounded-xl border border-zinc-200 dark:border-border bg-white p-4 text-left text-xs leading-relaxed font-medium text-zinc-500 shadow-sm transition-all hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98] dark:bg-[#1c1c1c] dark:text-zinc-400 dark:hover:bg-zinc-800/50"
                      >
                        <span className="transition-colors group-hover:text-zinc-900 dark:group-hover:text-zinc-200">
                          {prompt}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Floating Bottom-Left Drawer-Pull Mobile Sidebar Trigger */}
      <div className="lg:hidden">
        <button
          onClick={() => setIsMobileSidebarOpen(true)}
          className="border-border/40 bg-secondary/85 hover:text-foreground fixed bottom-6 left-0 z-40 flex h-11 w-11 items-center justify-center rounded-r-2xl border border-l-0 text-zinc-500 shadow-lg backdrop-blur-md transition-all outline-none active:scale-95 dark:bg-zinc-900/85"
          title="Open history"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Animated Slide-in Sidebar */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileSidebarOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            {/* Slide-in Sidebar Container */}
            <motion.div
              initial={{ x: '-110%' }}
              animate={{ x: 0 }}
              exit={{ x: '-110%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="border-border bg-transparent fixed top-[84px] bottom-4 left-4 z-50 flex w-[calc(100%-32px)] max-w-[340px] flex-col overflow-hidden rounded-2xl border shadow-none backdrop-blur-xl sm:max-w-[360px] lg:hidden dark:bg-transparent"
            >
              <Sidebar
                sections={sections}
                loading={loadingProjects}
                isLoadingMore={isLoadingMore}
                hasMore={hasMore}
                loadMore={() => fetchProjects(true)}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                className="h-full w-full border-none bg-transparent shadow-none"
                onRefresh={fetchProjects}
                onDeleteProject={(id) => setProjects((prev) => prev.filter((p) => p.id !== id))}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

interface MobileMenuProps {
  sections: any[];
  loading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

function MobileMenu({
  sections,
  loading,
  isLoadingMore,
  hasMore,
  loadMore,
  searchQuery,
  setSearchQuery,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!isMobile && open) {
    setOpen(false);
  }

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
  }, [hasMore, isLoadingMore, loadMore, searchQuery, open]);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button className="text-muted-foreground hover:text-foreground flex h-9 w-9 items-center justify-center p-0 transition-colors outline-none lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
      </DrawerTrigger>
      <DrawerContent className="bg-background border-border text-foreground max-h-[96vh]">
        {/* Search Bar matching Sidebar style */}
        <div className="px-6 py-4">
          <div className="group relative">
            <Search className="text-muted-foreground group-focus-within:text-foreground absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search history"
              className="bg-secondary/40 border-border text-foreground placeholder:text-muted-foreground focus:border-border w-full rounded-full border py-2.5 pr-4 pl-10 text-xs font-medium transition-all outline-none"
            />
          </div>
        </div>

        <div ref={scrollRef} className="min-h-[300px] space-y-8 overflow-y-auto px-4 py-8">
          {loading ? (
            <div className="space-y-8">
              <ProjectSkeleton />
              <ProjectSkeleton />
            </div>
          ) : sections.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-20 text-center">
              <div className="bg-secondary flex h-12 w-12 items-center justify-center rounded-full">
                <Search className="text-muted-foreground h-6 w-6" />
              </div>
              <p className="text-muted-foreground text-sm font-medium">No projects found</p>
            </div>
          ) : (
            <>
              {sections.map((section) => (
                <div key={section.title} className="space-y-4">
                  <h4 className="text-muted-foreground px-2 text-[11px] font-bold">
                    {section.title}
                  </h4>
                  <div className="space-y-2">
                    {section.items.map((item: any) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setOpen(false);
                          router.push(`/project/${item.id}`);
                        }}
                        className="hover:bg-secondary group hover:border-border flex w-full items-center gap-4 rounded-2xl border border-transparent p-4 text-left transition-all"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-foreground block truncate text-base font-bold">
                            {item.name || item.title}
                          </span>
                          <span className="text-muted-foreground block text-xs font-medium">
                            {getRelativeTime(item.updatedAt)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {isLoadingMore && (
                <div className="flex justify-center p-4">
                  <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
                </div>
              )}
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
