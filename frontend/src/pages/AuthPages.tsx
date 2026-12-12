import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { FlapWord } from '../components/Flap';
import { useAuth } from '../context/AuthContext';

function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  return Object.fromEntries(error.details.map((d) => [d.field, d.message]));
}

function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md pt-4 sm:pt-10">
      <FlapWord text="GATE" label="" className="mb-5" />
      <h1 className="mb-6 font-board text-3xl font-semibold">{title}</h1>
      <div className="rounded-xl border border-hairline bg-panel p-6">{children}</div>
    </div>
  );
}

function Field(props: {
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete?: string;
  hint?: string;
}) {
  const id = props.label.toLowerCase().replace(/\s+/g, '-');
  const isPassword = props.type === 'password';
  const [revealed, setRevealed] = useState(false);
  const type = isPassword && revealed ? 'text' : (props.type ?? 'text');
  return (
    <div>
      <label htmlFor={id} className="label">
        {props.label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`field ${isPassword ? 'pr-20' : ''}`}
          type={type}
          value={props.value}
          autoComplete={props.autoComplete}
          onChange={(e) => props.onChange(e.target.value)}
          aria-invalid={Boolean(props.error)}
          aria-describedby={props.error ? `${id}-error` : props.hint ? `${id}-hint` : undefined}
          required
        />
        {isPassword && (
          <button
            type="button"
            className="absolute inset-y-1 right-1 rounded-md px-3 text-sm font-semibold text-muted hover:text-ink"
            onClick={() => setRevealed((shown) => !shown)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {props.hint && !props.error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {props.hint}
        </p>
      )}
      {props.error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-stop-text">
          {props.error}
        </p>
      )}
    </div>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
      setPending(false);
    }
  }

  return (
    <AuthCard title="Log in">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && (
          <p role="alert" className="text-stop-text">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="mt-5 text-sm text-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-signal-text underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (password.length < 8) problems.password = 'Password must be at least 8 characters.';
    if (!acceptTerms) problems.acceptTerms = 'Accept the Terms and the Privacy Policy to create an account.';
    if (Object.keys(problems).length) {
      setErrors(problems);
      return;
    }
    setPending(true);
    setErrors({});
    setError(null);
    try {
      await register(name, email, password, acceptTerms);
      navigate('/', { replace: true });
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) setError(err instanceof Error ? err.message : 'Registration failed.');
      setPending(false);
    }
  }

  return (
    <AuthCard title="Create an account">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" value={name} onChange={setName} error={errors.name} autoComplete="name" />
        <Field label="Email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          autoComplete="new-password"
          hint="At least 8 characters."
        />
        <div>
          <div className="flex items-start gap-3">
            <input
              id="accept-terms"
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--signal)]"
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked);
                if (e.target.checked) setErrors(({ acceptTerms: _cleared, ...rest }) => rest);
              }}
              aria-invalid={Boolean(errors.acceptTerms)}
              aria-describedby={errors.acceptTerms ? 'accept-terms-error' : undefined}
              required
            />
            <label htmlFor="accept-terms" className="text-sm">
              I agree to the{' '}
              <Link to="/terms" target="_blank" className="font-semibold text-signal-text underline">
                Terms
              </Link>{' '}
              and have read the{' '}
              <Link to="/privacy" target="_blank" className="font-semibold text-signal-text underline">
                Privacy Policy
              </Link>
              .
            </label>
          </div>
          {errors.acceptTerms && (
            <p id="accept-terms-error" className="mt-1 text-sm text-stop-text">
              {errors.acceptTerms}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-stop-text">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-signal-text underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
