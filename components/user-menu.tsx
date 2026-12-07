'use client';

import { authClient } from '@/lib/auth-client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { LogOut, User, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSignedUrls } from '@/hooks/use-signed-urls';

export function UserMenu() {
  const { data: session } = authClient.useSession();
  const router = useRouter();
  const user = session?.user;

  const { urlMap } = useSignedUrls(user?.image ? [user.image] : []);
  const resolvedAvatarUrl = user?.image
    ? user.image.startsWith('http')
      ? user.image
      : urlMap[user.image]
    : null;

  if (!session || !user) {
    return (
      <Button variant="outline" size="sm" onClick={() => router.push('/sign-in')}>
        Login
      </Button>
    );
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 outline-none">
          <Avatar className="h-8 w-8 border">
            {resolvedAvatarUrl ? (
              <img
                src={resolvedAvatarUrl}
                alt={user.name || 'User'}
                className="aspect-square h-full w-full rounded-full object-cover"
              />
            ) : (
              <AvatarFallback>{initials}</AvatarFallback>
            )}
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="bg-popover/95 border border-border/80 text-foreground z-[100] w-56 rounded-xl p-1.5 shadow-lg ring-0 backdrop-blur-md"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm leading-none font-medium">{user.name}</p>
            <p className="text-muted-foreground text-xs leading-none">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/')}>
          <Home className="mr-2 h-4 w-4" />
          <span>Home</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/account')}>
          <User className="mr-2 h-4 w-4" />
          <span>Account Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() =>
            authClient.signOut({
              fetchOptions: {
                onSuccess: () => {
                  router.push('/sign-in');
                },
              },
            })
          }
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
