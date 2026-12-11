import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const recoveryLink = useRef(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!reset) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') recoveryLink.current = true;
      if (session && recoveryLink.current) setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && recoveryLink.current) setReady(true);
    });
    return () => subscription.unsubscribe();
  }, [reset]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (reset && (!ready || password.length < 6 || password !== confirm)) {
      setError(!ready ? 'Open a valid password reset link from your email.' : password.length < 6 ? 'Password must be at least 6 characters.' : 'Passwords must match.');
      return;
    }
    setBusy(true);
    try {
      const result = reset
        ? await supabase.auth.updateUser({ password })
        : await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (result.error) throw result.error;
      if (reset) await supabase.auth.signOut();
      setDone(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to complete the request. Please try again.'); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen hero-gradient flex items-center justify-center p-4">
    <Card className="w-full max-w-md shadow-xl">
      <CardHeader><CardTitle>{reset ? 'Reset password' : 'Forgot password'}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        {done ? <p role="status">{reset ? 'Your password has been changed. Sign in with your new password.' : 'If an account exists for this email, a password reset link will be sent. Check your inbox and spam folder.'}</p> : <form onSubmit={submit} className="space-y-4">
          {reset ? <>
            {!ready && <p role="status">Open the password reset link from your email. Expired or already-used links require a new request.</p>}
            <div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} disabled={!ready || busy} /></div>
            <div className="space-y-2"><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} disabled={!ready || busy} /></div>
          </> : <div className="space-y-2"><Label htmlFor="recovery-email">Email</Label><Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} disabled={busy} /></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy || (reset && !ready)}>{busy ? 'Please wait...' : reset ? 'Save new password' : 'Send reset link'}</Button>
        </form>}
        {reset && !done && <Link to="/forgot-password" className="block text-sm text-primary hover:underline">Request a new reset link</Link>}
        <Link to="/auth" className="block text-sm text-primary hover:underline">Back to sign in</Link>
      </CardContent>
    </Card>
  </main>;
}
