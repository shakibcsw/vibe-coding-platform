'use client';

import { useEffect, useState, useRef } from 'react';
import { authClient } from '@/lib/auth-client';
import { uploadFileToS3 } from '@/lib/s3-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Image from 'next/image';
import { Laptop, Smartphone, LogOut, Loader2, CheckCircle2, ChevronLeft } from 'lucide-react';
import { Icon } from '@iconify/react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { UserMenu } from '@/components/user-menu';
import { ModeToggle } from '@/components/mode-toggle';
import { Logo } from '@/components/logo';
import Link from 'next/link';
import { useSignedUrls } from '@/hooks/use-signed-urls';

export default function AccountPage() {
  const {
    data: session,
    isPending: isSessionPending,
    refetch: refetchSession,
  } = authClient.useSession();
  const router = useRouter();

  // Local state for fetched data
  const [sessions, setSessions] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Profile data states
  const [name, setName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [showNameCheck, setShowNameCheck] = useState(false);

  // Security password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showPasswordCheck, setShowPasswordCheck] = useState(false);

  // Avatar upload states
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const user = session?.user;

  // Resolve relative S3 image path dynamically to a secure signed URL
  const { urlMap } = useSignedUrls(user?.image ? [user.image] : []);
  const resolvedAvatarUrl = user?.image
    ? user.image.startsWith('http')
      ? user.image
      : urlMap[user.image] || ''
    : '';

  // Fetch session devices
  const fetchSessions = async () => {
    setIsSessionsLoading(true);
    try {
      const res = await (authClient as any).listSessions();
      if (res.data) {
        setSessions(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    } finally {
      setIsSessionsLoading(false);
    }
  };

  // Fetch connected accounts
  const fetchAccounts = async () => {
    setIsAccountsLoading(true);
    try {
      const res = await (authClient as any).listAccounts();
      if (res.data) {
        setAccounts(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    } finally {
      setIsAccountsLoading(false);
    }
  };

  // Sync session details when loaded
  useEffect(() => {
    if (session?.user) {
      Promise.resolve().then(() => {
        setName(session.user.name || '');
        fetchSessions();
        fetchAccounts();
      });
    }
  }, [session]);

  if (isSessionPending) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-zinc-950">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (!session || !user) {
    router.replace('/sign-in');
    return null;
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'U';

  // Handle Display Name modification
  const handleUpdateName = async () => {
    if (!name.trim()) return;
    setIsUpdatingName(true);
    try {
      await authClient.updateUser({
        name: name.trim(),
      });
      toast.success('Display name updated successfully');
      refetchSession();
    } catch (err) {
      toast.error('Failed to update profile name');
    } finally {
      setIsUpdatingName(false);
      setShowNameCheck(true);
      setTimeout(() => setShowNameCheck(false), 2000);
    }
  };

  // Handle Password Modification
  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || newPassword !== confirmPassword) {
      toast.error('Please fill all fields and confirm passwords match');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) throw error;
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setIsUpdatingPassword(false);
      setShowPasswordCheck(true);
      setTimeout(() => setShowPasswordCheck(false), 2000);
    }
  };

  // Revoke device session
  const handleRevokeSession = async (id: string) => {
    setRevokingId(id);
    try {
      await (authClient as any).revokeSession({
        id,
      });
      toast.success('Active session revoked successfully');
      fetchSessions();
    } catch (err) {
      toast.error('Failed to revoke session');
    } finally {
      setRevokingId(null);
    }
  };

  // Link OAuth provider
  const handleLinkAccount = async (provider: 'google' | 'github') => {
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: '/account',
      });
    } catch (err) {
      toast.error(`Failed to connect ${provider} account`);
    }
  };

  // Unlink OAuth provider
  const handleUnlinkAccount = async (id: string) => {
    try {
      await (authClient as any).unlinkAccount({
        accountRecordId: id,
      });
      toast.success('Social account unlinked successfully');
      fetchAccounts();
    } catch (err) {
      toast.error('Failed to disconnect social account');
    }
  };

  // Check if provider is active on the account
  const isProviderLinked = (provider: string) => {
    if ((user as any).provider === provider) return true;
    return accounts?.some((acc: any) => acc.providerId === provider);
  };

  // Avatar upload flow
  const processAvatarUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB');
      return;
    }

    setIsUploadingAvatar(true);
    const toastId = toast.loading('Uploading avatar...');
    try {
      // Step 1: Upload directly via presigned-url
      const { path } = await uploadFileToS3(file, 'avatars');

      // Step 2: Update profile image relative path
      await authClient.updateUser({
        image: path,
      });

      toast.success('Avatar updated successfully!', { id: toastId });
      refetchSession();
    } catch (err) {
      console.error('Avatar upload error:', err);
      toast.error('Avatar upload failed. Please try again.', { id: toastId });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      processAvatarUpload(files[0]);
    }
  };

  return (
    <div className="bg-background text-foreground min-h-screen font-sans antialiased transition-colors duration-300">
      {/* Navigation Header */}
      <header className="bg-background/50 border-border/40 sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Logo />
        </div>
        <div className="flex items-center gap-4">
          <ModeToggle />
          <UserMenu />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10 md:py-16">
        {/* Settings Header */}
        <div className="mb-10">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-2 text-sm transition-colors"
          >
            <ChevronLeft className="size-4" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Account Settings</h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Manage your profile details, password, connected accounts, and active sessions.
          </p>
        </div>

        <div className="space-y-12">
          {/* Profile Section */}
          <section className="space-y-6">
            <div className="border-b border-border/40 pb-2">
              <h2 className="text-lg font-semibold tracking-tight">Profile Details</h2>
              <p className="text-muted-foreground text-xs">Update your photo and display name.</p>
            </div>

            {/* Avatar Upload */}
            <div className="flex items-center gap-4">
              <Avatar className="size-20 border border-border">
                {resolvedAvatarUrl ? (
                  <img
                    src={resolvedAvatarUrl}
                    alt={user.name || ''}
                    className="object-cover rounded-full h-full w-full"
                  />
                ) : (
                  <AvatarFallback className="bg-secondary text-muted-foreground text-xl font-bold">
                    {initials}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex flex-col gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="h-9 text-xs font-medium rounded-lg"
                >
                  {isUploadingAvatar ? (
                    <>
                      <Loader2 className="mr-2 size-3.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Change photo'
                  )}
                </Button>
                <p className="text-muted-foreground text-[10px]">JPG, PNG or WebP. Max 5MB.</p>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
                disabled={isUploadingAvatar}
              />
            </div>

            <div className="grid gap-4 max-w-md">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-muted-foreground">
                  Full Name
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="bg-transparent border-border/60 focus-visible:ring-primary/40 focus-visible:border-primary h-10 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-muted-foreground">
                  Email Address
                </Label>
                <Input
                  id="email"
                  value={user.email}
                  disabled
                  className="bg-muted/40 border-border/40 text-muted-foreground h-10 rounded-lg text-sm cursor-not-allowed"
                />
              </div>
            </div>

            <Button
              onClick={handleUpdateName}
              disabled={isUpdatingName || name.trim() === user.name || showNameCheck}
              className="h-9 rounded-lg px-4 text-xs font-semibold"
            >
              {isUpdatingName ? (
                <Loader2 className="mr-2 size-3.5 animate-spin" />
              ) : showNameCheck ? (
                <CheckCircle2 className="mr-2 size-3.5 text-emerald-500" />
              ) : null}
              Save Profile
            </Button>
          </section>

          {/* Security Section */}
          <section className="space-y-6 pt-4">
            <div className="border-b border-border/40 pb-2">
              <h2 className="text-lg font-semibold tracking-tight">Security</h2>
              <p className="text-muted-foreground text-xs">Change your account password.</p>
            </div>

            <div className="grid gap-4 max-w-md">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  Current Password
                </Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-transparent border-border/60 h-10 rounded-lg text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">New Password</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-transparent border-border/60 h-10 rounded-lg text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  Confirm New Password
                </Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-transparent border-border/60 h-10 rounded-lg text-sm"
                />
              </div>
            </div>

            <Button
              onClick={handleUpdatePassword}
              disabled={
                isUpdatingPassword ||
                !currentPassword ||
                !newPassword ||
                newPassword !== confirmPassword ||
                showPasswordCheck
              }
              className="h-9 rounded-lg px-4 text-xs font-semibold"
            >
              {isUpdatingPassword ? (
                <Loader2 className="mr-2 size-3.5 animate-spin" />
              ) : showPasswordCheck ? (
                <CheckCircle2 className="mr-2 size-3.5 text-emerald-500" />
              ) : null}
              Update Password
            </Button>
          </section>

          {/* Connected Accounts Section */}
          <section className="space-y-6 pt-4">
            <div className="border-b border-border/40 pb-2">
              <h2 className="text-lg font-semibold tracking-tight">Connected Accounts</h2>
              <p className="text-muted-foreground text-xs">
                Manage your social login integrations.
              </p>
            </div>

            {isAccountsLoading ? (
              <div className="flex py-4">
                <Loader2 className="text-muted-foreground size-5 animate-spin" />
              </div>
            ) : (
              <div className="grid gap-3 max-w-md">
                {/* Google */}
                <div className="flex items-center justify-between border border-border/40 rounded-xl p-3.5 bg-background/20">
                  <div className="flex items-center gap-3">
                    <Image
                      src="https://www.svgrepo.com/show/475656/google-color.svg"
                      alt="Google"
                      width={20}
                      height={20}
                    />
                    <span className="text-sm font-medium">Google</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isProviderLinked('google') ? (
                      <>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase">
                          Connected
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 h-8 rounded-lg px-2.5 text-xs font-semibold"
                          onClick={() => {
                            const acc = accounts.find((a) => a.providerId === 'google');
                            if (acc) handleUnlinkAccount(acc.id);
                          }}
                        >
                          Disconnect
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg px-3 text-xs font-semibold"
                        onClick={() => handleLinkAccount('google')}
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                </div>

                {/* GitHub */}
                <div className="flex items-center justify-between border border-border/40 rounded-xl p-3.5 bg-background/20">
                  <div className="flex items-center gap-3">
                    <Icon icon="lucide:github" className="text-foreground size-5" />
                    <span className="text-sm font-medium">GitHub</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isProviderLinked('github') ? (
                      <>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase">
                          Connected
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 h-8 rounded-lg px-2.5 text-xs font-semibold"
                          onClick={() => {
                            const acc = accounts.find((a) => a.providerId === 'github');
                            if (acc) handleUnlinkAccount(acc.id);
                          }}
                        >
                          Disconnect
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg px-3 text-xs font-semibold"
                        onClick={() => handleLinkAccount('github')}
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Active Sessions Section */}
          <section className="space-y-6 pt-4">
            <div className="border-b border-border/40 pb-2">
              <h2 className="text-lg font-semibold tracking-tight">Active Devices</h2>
              <p className="text-muted-foreground text-xs">Manage active browser sessions.</p>
            </div>

            {isSessionsLoading ? (
              <div className="flex py-4">
                <Loader2 className="text-muted-foreground size-5 animate-spin" />
              </div>
            ) : (
              <div className="space-y-3 max-w-md">
                {sessions.map((sess) => {
                  const isMobile =
                    sess.userAgent?.toLowerCase().includes('mobile') ||
                    sess.userAgent?.includes('Mobi');
                  return (
                    <div
                      key={sess.id}
                      className="flex items-center justify-between gap-4 border border-border/40 rounded-xl p-3.5 bg-background/20"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="bg-muted shrink-0 rounded-lg p-2">
                          {isMobile ? (
                            <Smartphone className="text-muted-foreground size-4.5" />
                          ) : (
                            <Laptop className="text-muted-foreground size-4.5" />
                          )}
                        </div>
                        <div className="min-w-0 truncate">
                          <p className="flex items-center gap-2 truncate text-sm font-semibold">
                            {sess.userAgent?.split(')')[0]?.split('(')[1] || 'Secure Browser'}
                            {sess.id === session.session.id && (
                              <span className="bg-primary/10 text-primary border-primary/20 shrink-0 rounded-full border px-1.5 py-0.5 text-[8px] font-bold uppercase">
                                Current
                              </span>
                            )}
                          </p>
                          <p className="text-muted-foreground mt-0.5 text-[10px]">
                            {sess.ipAddress || 'Unidentified IP'}
                          </p>
                        </div>
                      </div>

                      {sess.id !== session.session.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 h-8 shrink-0 gap-1.5 rounded-lg px-2.5 font-semibold text-xs"
                          onClick={() => handleRevokeSession(sess.id)}
                          disabled={revokingId === sess.id}
                        >
                          {revokingId === sess.id ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <>
                              <LogOut className="size-3" />
                              Revoke
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
