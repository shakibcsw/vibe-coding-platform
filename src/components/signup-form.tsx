'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { Loader2 } from 'lucide-react';
import { Icon } from '@iconify/react';

interface SignUpFormProps extends React.ComponentProps<'div'> {}

export function SignUpForm({ className, ...props }: SignUpFormProps) {
  const [error, setError] = useState('');
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  const handleSocialSignUp = async (provider: 'google' | 'github') => {
    setError('');
    setSocialLoading(provider);
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: '/',
      });
    } catch (err: any) {
      setError(`Failed to sign up with ${provider}`);
      setSocialLoading(null);
    }
  };

  return (
    <div className={cn('flex flex-col gap-6 w-full', className)} {...props}>
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground bg-gradient-to-r from-primary to-primary-foreground bg-clip-text">
          Create Account
        </h1>
        <p className="text-muted-foreground text-sm">
          Join Vibe using your Google or GitHub account
        </p>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive text-xs p-3 rounded-xl text-center font-medium animate-pulse">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Button
          variant="outline"
          type="button"
          size="lg"
          className="relative h-12 w-full justify-start pl-12 font-medium transition-all hover:bg-accent/50 active:scale-[0.98] border-border/80"
          disabled={socialLoading !== null}
          onClick={() => handleSocialSignUp('google')}
        >
          {socialLoading === 'google' ? (
            <Loader2 className="absolute left-4 size-5 animate-spin text-muted-foreground" />
          ) : (
            <Icon icon="logos:google-icon" className="absolute left-4 size-5" />
          )}
          Sign up with Google
        </Button>

        <Button
          variant="outline"
          type="button"
          size="lg"
          className="relative h-12 w-full justify-start pl-12 font-medium transition-all hover:bg-accent/50 active:scale-[0.98] border-border/80"
          disabled={socialLoading !== null}
          onClick={() => handleSocialSignUp('github')}
        >
          {socialLoading === 'github' ? (
            <Loader2 className="absolute left-4 size-5 animate-spin text-muted-foreground" />
          ) : (
            <Icon icon="lucide:github" className="absolute left-4 size-5 text-foreground" />
          )}
          Sign up with GitHub
        </Button>
      </div>

      <div className="text-center text-xs text-muted-foreground">
        Already have an account?{' '}
        <Link
          href="/sign-in"
          className="underline underline-offset-4 font-semibold text-foreground hover:text-primary transition-colors"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
