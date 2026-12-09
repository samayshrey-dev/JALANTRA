import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import logoUrl from '../assets/logo.svg';

export default function LoginPage() {
  const { login, register, isAuthenticated, user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/dashboard';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login({ username, password });
        pushToast({
          title: `Signed in as ${loggedUser.username}`,
          description: `Role: ${loggedUser.role}`,
          tone: 'success',
        });
      } else {
        const registered = await register({ username, email, password, organization });
        pushToast({
          title: 'Account created',
          description: `Signed in as ${registered.username} (${registered.role})`,
          tone: 'success',
        });
      }
      navigate(returnTo, { replace: true });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          'Authentication failed. Verify your credentials and backend connection.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#040914] px-4 py-10 text-[#F4F8FF]">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-[#A8BCD6] transition-colors hover:text-[#28D7FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Console
        </Link>
        <div className="flex items-center gap-2">
          <img src={logoUrl} alt="JALNETRA logo" className="h-6 w-6" />
          <span className="font-display text-sm font-medium tracking-[-0.02em]">JALNETRA®</span>
        </div>
      </div>

      <div className="editorial-3d-stage w-full max-w-md">
        <div className="ocean-panel w-full rounded-lg p-6 shadow-2xl">
        {isAuthenticated ? (
          <div className="space-y-4 text-center">
            <ShieldCheck className="mx-auto h-9 w-9 text-emerald-400" aria-hidden="true" />
            <h1 className="text-lg font-medium text-[#F4F8FF]">
              Signed in as {user.username}
            </h1>
            <p className="text-xs text-[#A8BCD6]">
              Active role: <span className="font-mono text-[#28D7FF]">{user.role}</span>
            </p>
            <Button variant="primary" className="w-full" onClick={() => navigate(returnTo)}>
              Continue to Console
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-5 flex gap-2 rounded-lg border border-white/10 bg-[#050C1A] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                  mode === 'login' ? 'bg-[#1677FF] text-white' : 'text-[#A8BCD6] hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                  mode === 'register' ? 'bg-[#1677FF] text-white' : 'text-[#A8BCD6] hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Register (Viewer)
              </button>
            </div>

            <div className="mb-4">
              <h1 className="text-xl font-normal tracking-[-0.02em] text-[#F4F8FF]">
                {mode === 'login' ? 'Operator Sign In' : 'Create Read-Only Viewer Account'}
              </h1>
              <p className="mt-1 text-xs text-[#A8BCD6]">
                {mode === 'login'
                  ? 'Authenticate with JWT credentials issued by JALNETRA Django Auth.'
                  : 'New accounts start strictly as `viewer` role; Administrators assign Analyst/Admin privileges.'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
              {mode === 'register' && (
                <>
                  <Input
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                  <Input
                    label="Organization (Optional)"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </>
              )}
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />

              <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                {submitting
                  ? 'Authenticating...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Viewer Account'}
              </Button>
            </form>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
