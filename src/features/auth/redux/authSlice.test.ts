import authReducer, {
  loginFailure,
  loginRequest,
  loginSuccess,
  logout,
} from '@/features/auth/redux/authSlice';
import type { AuthUser } from '@/features/auth/types';

const user: AuthUser = {
  id: 1,
  username: 'emilys',
  email: 'emily.johnson@x.dummyjson.com',
  firstName: 'Emily',
  lastName: 'Johnson',
  gender: 'female',
  image: 'https://dummyjson.com/icon/emilys/128',
};

const initial = authReducer(undefined, { type: '@@INIT' });

describe('authSlice', () => {
  test('starts signed out and still restoring the saved session', () => {
    expect(initial).toEqual({
      token: null,
      user: null,
      loading: false,
      restoring: true,
      error: null,
    });
  });

  test('loginRequest starts loading and clears the previous error', () => {
    const failed = authReducer(initial, loginFailure('Invalid credentials'));
    const state = authReducer(failed, loginRequest());

    expect(state.loading).toBe(true);
    expect(state.error).toBeNull();
  });

  test('loginSuccess stores the session and ends loading and restoring', () => {
    const loading = authReducer(initial, loginRequest());
    const state = authReducer(
      loading,
      loginSuccess({ token: 'access-token', user }),
    );

    expect(state).toEqual({
      token: 'access-token',
      user,
      loading: false,
      restoring: false,
      error: null,
    });
  });

  test('loginSuccess accepts a restored session without a user', () => {
    const state = authReducer(
      initial,
      loginSuccess({ token: 'access-token', user: null }),
    );

    expect(state.token).toBe('access-token');
    expect(state.user).toBeNull();
    expect(state.restoring).toBe(false);
  });

  test('loginFailure stops loading and keeps the error message', () => {
    const loading = authReducer(initial, loginRequest());
    const state = authReducer(loading, loginFailure('Invalid credentials'));

    expect(state.loading).toBe(false);
    expect(state.error).toBe('Invalid credentials');
    expect(state.token).toBeNull();
  });

  test('logout clears the session and does not go back to restoring', () => {
    const signedIn = authReducer(
      initial,
      loginSuccess({ token: 'access-token', user }),
    );
    const state = authReducer(signedIn, logout());

    expect(state).toEqual({
      token: null,
      user: null,
      loading: false,
      restoring: false,
      error: null,
    });
  });
});
