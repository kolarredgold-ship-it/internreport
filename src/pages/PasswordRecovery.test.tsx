import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import PasswordRecovery from './PasswordRecovery';
const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(), getSession: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth } }));
beforeEach(() => {
  vi.clearAllMocks();
  window.location.hash = '';
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  auth.getSession.mockResolvedValue({ data: { session: null } });
  auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  auth.updateUser.mockResolvedValue({ error: null });
  auth.signOut.mockResolvedValue({ error: null });
});
test('email recovery points to the same-origin public reset page', async () => {
  render(<MemoryRouter><PasswordRecovery /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'student@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
  await waitFor(() => expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('student@example.com', { redirectTo: `${window.location.origin}/reset-password` }));
});
test('ordinary signed-in session cannot use the recovery form', async () => {
  auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'student' } } } });
  render(<MemoryRouter><PasswordRecovery reset /></MemoryRouter>);
  await waitFor(() => expect(auth.getSession).toHaveBeenCalled());
  expect(screen.getByRole('button', { name: 'Save new password' })).toBeDisabled();
  expect(auth.updateUser).not.toHaveBeenCalled();
});
test('recovery session saves matching passwords without requiring old password', async () => {
  window.location.hash = '#type=recovery';
  auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'student' } } } });
  render(<MemoryRouter><PasswordRecovery reset /></MemoryRouter>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save new password' })).toBeEnabled());
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'test-only-password' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'test-only-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));
  await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ password: 'test-only-password' }));
  expect(auth.signOut).toHaveBeenCalled();
});
test('mismatched passwords never update the account', async () => {
  window.location.hash = '#type=recovery';
  auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'student' } } } });
  render(<MemoryRouter><PasswordRecovery reset /></MemoryRouter>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save new password' })).toBeEnabled());
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'test-only-password' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'different-test-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));
  expect(auth.updateUser).not.toHaveBeenCalled();
});
