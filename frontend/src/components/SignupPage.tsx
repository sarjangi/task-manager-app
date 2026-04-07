import { useState, FormEvent, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './AuthPages.css';

interface SignupPageProps {
  onSwitchToLogin: () => void;
}

interface PasswordRequirement {
  label: string;
  met: boolean;
}

function usePasswordValidation(password: string): {
  requirements: PasswordRequirement[];
  isValid: boolean;
} {
  return useMemo(() => {
    const requirements: PasswordRequirement[] = [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { label: 'One lowercase letter', met: /[a-z]/.test(password) },
      { label: 'One number', met: /[0-9]/.test(password) },
      { label: 'One special character (!@#$%^&*)', met: /[^A-Za-z0-9]/.test(password) },
    ];
    const isValid = requirements.every((req) => req.met);
    return { requirements, isValid };
  }, [password]);
}

export function SignupPage({ onSwitchToLogin }: SignupPageProps) {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);

  const { requirements, isValid: passwordValid } = usePasswordValidation(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!passwordValid) {
      setError('Password does not meet requirements');
      return;
    }

    setIsLoading(true);

    try {
      await signup(name, email, password);
    } catch (err) {
      // Handle validation errors from backend
      if (err instanceof Error && err.message.includes('VALIDATION_ERROR')) {
        setError('Please check your input and try again');
      } else {
        setError(err instanceof Error ? err.message : 'Signup failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Create account</h1>
          <p>Get started with your task management</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              required
              autoComplete="name"
              minLength={2}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setShowRequirements(true)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
              aria-describedby="password-requirements"
            />
            {showRequirements && password.length > 0 && (
              <ul id="password-requirements" className="password-requirements">
                {requirements.map((req, index) => (
                  <li key={index} className={req.met ? 'requirement-met' : 'requirement-unmet'}>
                    <span className="requirement-icon">{req.met ? '✓' : '○'}</span>
                    {req.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
            />
            {confirmPassword && password !== confirmPassword && (
              <p className="field-error">Passwords do not match</p>
            )}
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={isLoading || !passwordValid || password !== confirmPassword}
          >
            {isLoading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <button type="button" className="link-button" onClick={onSwitchToLogin}>
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
