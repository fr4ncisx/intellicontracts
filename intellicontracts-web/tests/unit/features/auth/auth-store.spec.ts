import { describe, it, expect, beforeEach } from 'bun:test';
import { useAuthStore } from '../../../../src/features/auth/stores/auth-store';

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
  });

  it('must start with unauthenticated default state', () => {
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
  });

  it('must update state upon setAuth execution', () => {
    const mockUser = {
      id: 'usr-uuid-42',
      email: 'alex@devcorp.io',
      fullName: 'Alex DevOps',
    };

    useAuthStore.getState().setAuth('mock-jwt-token-xyz', mockUser);

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBeNull();
    expect(state.user).toEqual(mockUser);
    expect(state.isLoading).toBe(false);
  });

  it('must clear state upon clearAuth execution', () => {
    useAuthStore.getState().setAuth('token', {
      id: '1',
      email: 'test@corp.com',
      fullName: 'Test',
    });

    useAuthStore.getState().clearAuth();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.token).toBeNull();
    expect(state.user).toBeNull();
  });
});
