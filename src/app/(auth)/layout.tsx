import React from 'react';
import { Logo } from '@/components/logo';

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen w-full bg-background flex flex-col lg:grid lg:grid-cols-12 overflow-hidden relative">
      {/* Decorative CSS Background Blobs (No Images) */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      {/* Left Column: Rich Typographic & CSS-Only Graphic Panel */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 bg-muted/30 border-r border-border/50 p-12 flex-col justify-between relative overflow-hidden">
        {/* Subtle CSS Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="relative z-10">
          <Logo iconSize={36} textSize="1.5rem" className="text-foreground" />
        </div>

        <div className="relative z-10 flex flex-col gap-6 max-w-lg">
          <h2 className="text-4xl font-extrabold tracking-tight text-foreground leading-[1.1]">
            Code at the speed of thought.
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Welcome to the Vibe Coding Platform. Harness the power of generative AI to design,
            prototype, and ship applications in seconds.
          </p>
        </div>

        <div className="relative z-10 text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Vibe. All rights reserved.
        </div>
      </div>

      {/* Right Column: Centered Card wrapper for Auth Page */}
      <div className="flex-1 lg:col-span-7 xl:col-span-6 flex flex-col p-6 sm:p-12 md:p-16 justify-center items-center relative">
        <div className="lg:hidden absolute top-6 left-6">
          <Logo iconSize={28} textSize="1.2rem" />
        </div>

        <div className="w-full max-w-sm flex flex-col justify-center animate-in fade-in slide-in-from-bottom-4 duration-300">
          {children}
        </div>
      </div>
    </div>
  );
}
