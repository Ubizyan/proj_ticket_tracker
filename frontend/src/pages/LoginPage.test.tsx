import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { AuthProvider } from '../AuthContext';
import { api, ApiError } from '../api';

// Mock the API layer so the test exercises the UI flow without a network.
vi.mock('../api', async () => {
  const actual = await vi.importActual<typeof import('../api')>('../api');
  return {
    ...actual,
    api: {
      me: vi.fn(),
      login: vi.fn(),
    },
  };
});

const mockedApi = api as unknown as {
  me: ReturnType<typeof vi.fn>;
  login: ReturnType<typeof vi.fn>;
};

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // No active session on mount.
    mockedApi.me.mockRejectedValue(new ApiError(401, 'Unauthorized'));
  });

  it('submits entered credentials to the login API', async () => {
    mockedApi.login.mockResolvedValue({
      user: { id: 'u1', email: 'user@example.com' },
    });
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() =>
      expect(mockedApi.login).toHaveBeenCalledWith(
        'user@example.com',
        'password123',
      ),
    );
  });

  it('shows an error message when login fails', async () => {
    mockedApi.login.mockRejectedValue(
      new ApiError(401, 'Invalid email or password.'),
    );
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(
      await screen.findByText('Invalid email or password.'),
    ).toBeInTheDocument();
  });
});
