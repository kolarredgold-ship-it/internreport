import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, 
  LogOut, 
  Plus, 
  History, 
  User,
  Zap,
  AlertCircle,
  Shield,
  Wallet,
  Gift,
  ShoppingBag,
  Sparkles
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ReferButton from '@/components/ReferButton';
import RazorpayReportPayment from '@/components/RazorpayReportPayment';
import { paymentRequest } from '@/lib/razorpayCheckout';
import { generationAllowance } from '@/lib/generationAllowance';

interface Profile {
  generations_used: number;
  full_name: string | null;
  email: string | null;
}

interface AccountStatus {
  isActive: boolean;
  label: string;
}

interface WalletData {
  total_balance: number;
}

const Dashboard = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const account = useQuery({
    queryKey: ['dashboard-account', user?.id],
    enabled: !!user,
    queryFn: async () => {
      await paymentRequest({ action: 'reconcile' }).catch(error => console.error('Payment reconciliation:', error));
      const [profileResult, roleResult, paymentResult] = await Promise.all([
        supabase.from('profiles').select('generations_used, full_name, email').eq('user_id', user!.id).maybeSingle(),
        supabase.rpc('has_role', { _user_id: user!.id, _role: 'admin' }),
        supabase.from('payments').select('id, status, payment_type, checkout_provider').eq('user_id', user!.id).order('created_at', { ascending: false }),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (roleResult.error) throw roleResult.error;
      if (paymentResult.error) throw paymentResult.error;
      return { profile: profileResult.data as Profile | null, isAdmin: !!roleResult.data, payments: paymentResult.data || [] };
    },
    refetchOnWindowFocus: 'always',
    refetchInterval: query => query.state.data?.payments.some(p => p.status === 'pending' && p.checkout_provider === 'razorpay') ? 15000 : false,
  });
  const profile = account.data?.profile;
  const isAdmin = account.data?.isAdmin || false;
  const payments = account.data?.payments || [];
  const verifiedPayments = payments.filter(p => p.status === 'verified');
  const verifiedTopups = verifiedPayments.filter(p => p.payment_type === 'topup').length;
  const pendingTopup = payments.find(p => p.status === 'pending' && p.payment_type === 'topup');
  const pendingTopupProvider = pendingTopup ? (pendingTopup.checkout_provider === 'razorpay' ? 'razorpay' : 'manual') : null;
  const accountStatus: AccountStatus = isAdmin || verifiedPayments.length > 0
    ? { isActive: true, label: 'Active' }
    : { isActive: false, label: pendingTopup ? (pendingTopupProvider === 'razorpay' ? 'Payment Confirmation Pending' : 'Payment Under Review') : 'Inactive - Free Trial (Till Chapter 3)' };
  const hasPendingTopup = pendingTopupProvider !== null;
  const hasPendingRazorpayTopup = pendingTopupProvider === 'razorpay';


  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchWallet();
    }
  }, [user]);

  const fetchWallet = async () => {
    try {
      const { data } = await supabase
        .from('wallets')
        .select('total_balance')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (data) {
        setWallet(data);
        return;
      }

      // Wallet doesn't exist — create it server-side with enforced defaults
      const { data: created } = await supabase.rpc('ensure_wallet');
      const row = Array.isArray(created) ? created[0] : created;
      if (row) setWallet({ total_balance: row.total_balance });
    } catch (error) {
      console.error('Error fetching wallet:', error);
    }
  };


  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const credits = generationAllowance(verifiedTopups, profile?.generations_used || 0);
  const remainingGenerations = isAdmin ? Infinity : credits.remaining;
  const needsTopUp = !isAdmin && remainingGenerations <= 0;


  if (authLoading || (user && account.isPending)) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-gradient">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-border/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl">InternReport.in</span>
          </Link>
          <div className="flex items-center gap-4">
            {/* Wallet Balance */}
            <Link 
              to="/refer" 
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors text-sm font-medium"
            >
              <Wallet className="w-4 h-4" />
              <span>₹{wallet?.total_balance ?? 0}</span>
            </Link>
            {isAdmin && (
              <Link to="/admin">
                <Button variant="outline" size="sm" className="gap-2">
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Button>
              </Link>
            )}
            <span className="text-sm text-muted-foreground hidden sm:block">
              {user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Create and manage your internship reports</p>
          <Button variant="outline" size="sm" className="mt-3" disabled={account.isFetching} onClick={() => void account.refetch()}>
            {account.isFetching ? 'Refreshing balance…' : 'Refresh report balance'}
          </Button>
          {account.isError && <p role="alert" className="mt-2 text-destructive">Unable to load your report balance. Please refresh before generating a report.</p>}
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold">{isAdmin ? '∞' : remainingGenerations}</p>
                  <p className="text-sm text-muted-foreground">{isAdmin ? 'Unlimited' : 'Generations Left'}</p>
                  {!isAdmin && <p className="text-xs text-muted-foreground mt-1">1 free + {credits.purchased} purchased − {credits.used} used</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold">{profile?.generations_used || 0}</p>
                  <p className="text-sm text-muted-foreground">Generation Credits Used</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${accountStatus.isActive ? 'bg-success/10' : 'bg-warning/10'}`}>
                  <User className={`w-6 h-6 ${accountStatus.isActive ? 'text-success' : 'text-warning'}`} />
                </div>
                <div>
                  <p className={`text-lg font-display font-bold ${accountStatus.isActive ? 'text-success' : 'text-warning'}`}>
                    {accountStatus.label}
                  </p>
                  <p className="text-sm text-muted-foreground">Account Status</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Up Section - always visible for non-admins */}
        {!isAdmin && (
          <Card className={`mb-8 ${needsTopUp ? 'border-warning/50 bg-warning/5' : 'border-primary/30 bg-primary/5'}`}>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  {needsTopUp ? (
                    <AlertCircle className="w-6 h-6 text-warning flex-shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-6 h-6 text-primary flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className="font-display font-semibold mb-1">
                      {needsTopUp ? 'Generation Limit Reached' : 'Need More Reports?'}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {hasPendingRazorpayTopup
                        ? 'Your Razorpay payment is not confirmed yet. Check its status; 3 more reports unlock automatically after verification.'
                        : hasPendingTopup
                        ? 'Your manual top-up payment is under review. Once approved, you can generate 3 more reports.'
                        : needsTopUp
                        ? "You've used all your generations. Top up ₹499 to get 3 more reports."
                        : `You have ${remainingGenerations} generation${remainingGenerations === 1 ? '' : 's'} left. Top up ₹499 anytime to get 3 more.`}
                    </p>
                    {verifiedTopups > 0 && <p className="text-sm mt-2" data-testid="topup-summary">{verifiedTopups} verified top-up{verifiedTopups === 1 ? '' : 's'} · {credits.purchased} generations added · {credits.remaining} remaining after {credits.used} used.</p>}
                  </div>
                </div>
                <Button
                  variant="gradient"
                  onClick={() => setShowTopupModal(true)}
                  disabled={hasPendingTopup && !hasPendingRazorpayTopup}
                  className="w-full sm:w-auto whitespace-nowrap"
                >
                  {hasPendingRazorpayTopup ? 'Check Payment Status' : hasPendingTopup ? 'Awaiting Approval' : 'Top Up ₹499'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}


        {/* Action Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="border-0 shadow-soft hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to="/create-report">
              <CardHeader>
                <div className="w-14 h-14 rounded-xl gradient-bg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-glow">
                  <Plus className="w-7 h-7 text-primary-foreground" />
                </div>
                <CardTitle className="font-display">Create New Report</CardTitle>
                <CardDescription>
                  Generate a new internship project report using AI
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="gradient" className="w-full" disabled={needsTopUp}>
                  {needsTopUp ? 'Top Up Required' : 'Start Creating'}
                </Button>
              </CardContent>
            </Link>
          </Card>

          <Card className="border-0 shadow-soft hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to="/my-reports">
              <CardHeader>
                <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <History className="w-7 h-7 text-accent" />
                </div>
                <CardTitle className="font-display">My Reports</CardTitle>
                <CardDescription>
                  View and download your previously generated reports
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  View Reports
                </Button>
              </CardContent>
            </Link>
          </Card>

          <Card className="border-0 shadow-soft hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to="/my-purchases">
              <CardHeader>
                <div className="w-14 h-14 rounded-xl bg-green-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <ShoppingBag className="w-7 h-7 text-green-600" />
                </div>
                <CardTitle className="font-display">My Purchases</CardTitle>
                <CardDescription>
                  View and download your purchased digital products
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  View Purchases
                </Button>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Refer & Earn Button */}
        <div className="mt-8">
          <ReferButton />
        </div>
        {/* Refer & Earn Button */}
        <div className="mt-8">
          <ReferButton />
        </div>
      </main>

      {user && (
        <RazorpayReportPayment
          isOpen={showTopupModal}
          onClose={() => setShowTopupModal(false)}
          reportId={null}
          onSuccess={() => {
            setShowTopupModal(false);
            toast({
              title: 'Payment verified!',
              description: 'Your top-up is saved. Three report generations are now available.',
            });
            void account.refetch();
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;
