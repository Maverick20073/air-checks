import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Wind, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { toast } from '@/hooks/use-toast';
import BackButton from '@/components/BackButton';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRecaptcha } from '@/hooks/useRecaptcha';
import { verifyRecaptchaToken } from '@/lib/recaptcha';
import { supabase } from '@/integrations/supabase/client';

// Validation schemas
const emailSchema = z.string().trim().email({ message: "Invalid email address" }).max(255);
const passwordSchema = z.string().min(6, { message: "Password must be at least 6 characters" }).max(100);
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);

export default function Auth() {
  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get('next');
  // Only accept same-origin relative paths.
  const safeNext = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : null;
  const [loading, setLoading] = useState(false);
  const [recaptchaErrorMsg, setRecaptchaErrorMsg] = useState<string | null>(null);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);

  // If already authenticated, send the user to `next` or the dashboard.
  useEffect(() => {
    if (!authLoading && user) {
      navigate(safeNext ?? '/home', { replace: true });
    }
  }, [authLoading, user, navigate, safeNext]);

  // Initialize reCAPTCHA hook
  const { executeRecaptcha, isLoaded, isEnabled, error: recaptchaError } = useRecaptcha();

  const [signInData, setSignInData] = useState({
    email: '',
    password: '',
  });

  const [signUpData, setSignUpData] = useState({
    email: '',
    password: '',
    fullName: '',
  });

  /**
   * Verify reCAPTCHA token before form submission
   * Returns true if verification passes, false otherwise
   */
  const verifyRecaptcha = async (action: string): Promise<boolean> => {
    setRecaptchaErrorMsg(null);

    // Skip if reCAPTCHA not enabled
    if (!isEnabled) return true;

    if (!isLoaded) {
      setRecaptchaErrorMsg("Security verification loading. Please wait and try again.");
      return false;
    }

    try {
      const token = await executeRecaptcha(action);
      const verification = await verifyRecaptchaToken(token, action);

      if (!verification.success) {
        setRecaptchaErrorMsg(verification.error || "Security verification failed. Please try again.");
        return false;
      }

      return true;
    } catch (err) {
      if (err instanceof Error && err.message === 'RECAPTCHA_MISCONFIGURED') {
        return true;
      }

      setRecaptchaErrorMsg(err instanceof Error ? err.message : "Verification failed");
      return false;
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setRecaptchaErrorMsg(null);

    try {
      // Validate inputs
      emailSchema.parse(signInData.email);
      passwordSchema.parse(signInData.password);

      // Verify reCAPTCHA for sign-in (protects against credential stuffing)
      const captchaValid = await verifyRecaptcha("signin");
      if (!captchaValid) {
        setLoading(false);
        return;
      }

      const { error } = await signIn(signInData.email, signInData.password);
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.issues[0].message,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const parsed = emailSchema.safeParse(signInData.email);
    if (!parsed.success) {
      toast({ title: "Enter your email", description: "Type your email above, then tap Forgot password.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    toast(error
      ? { title: "Error", description: error.message, variant: "destructive" }
      : { title: "Check your email", description: "We sent you a link to set a new password." });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setRecaptchaErrorMsg(null);

    try {
      // Validate inputs
      emailSchema.parse(signUpData.email);
      passwordSchema.parse(signUpData.password);
      nameSchema.parse(signUpData.fullName);

      // Verify reCAPTCHA for sign-up (protects against spam registrations)
      const captchaValid = await verifyRecaptcha("signup");
      if (!captchaValid) {
        setLoading(false);
        return;
      }

      const { error } = await signUp(signUpData.email, signUpData.password, signUpData.fullName);
      
      if (error) {
        if (error.message.includes('already registered')) {
          toast({
            title: "Account exists",
            description: "This email already has an account. Sign in, or use Forgot password on the Sign In tab.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.issues[0].message,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/20 p-4">
      <div className="absolute top-4 left-4">
        <BackButton onClick={() => navigate(-1)} />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <Wind className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl text-center">AQI Monitor</CardTitle>
          <CardDescription className="text-center">
            Sign in or create an account to access personalized air quality insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* reCAPTCHA error alerts */}
          {(recaptchaError || recaptchaErrorMsg) && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{recaptchaError || recaptchaErrorMsg}</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    placeholder="you@example.com"
                    value={signInData.email}
                    onChange={(e) => setSignInData({ ...signInData, email: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="signin-password"
                      type={showSignInPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={signInData.password}
                      onChange={(e) => setSignInData({ ...signInData, password: e.target.value })}
                      required
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => setShowSignInPassword(!showSignInPassword)}
                      tabIndex={-1}
                    >
                      {showSignInPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    className="text-sm text-primary hover:underline"
                    onClick={handleForgotPassword}
                    disabled={loading}
                  >
                    Forgot password?
                  </button>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Full Name</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="John Doe"
                    value={signUpData.fullName}
                    onChange={(e) => setSignUpData({ ...signUpData, fullName: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="you@example.com"
                    value={signUpData.email}
                    onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showSignUpPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={signUpData.password}
                      onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                      required
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      tabIndex={-1}
                    >
                      {showSignUpPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Password must be at least 6 characters
                  </p>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {/* reCAPTCHA notice (required by Google ToS) */}
          {isEnabled && (
            <p className="text-xs text-muted-foreground text-center mt-4">
              This site is protected by reCAPTCHA and the Google{" "}
              <a 
                href="https://policies.google.com/privacy" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                Privacy Policy
              </a>{" "}
              and{" "}
              <a 
                href="https://policies.google.com/terms" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                Terms of Service
              </a>{" "}
              apply.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
