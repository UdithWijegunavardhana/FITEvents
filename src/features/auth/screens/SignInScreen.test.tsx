import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AuthProvider } from '@/contexts/AuthContext';
import { SIGN_IN_ERRORS } from '@/features/auth/constants';
import { authSagaActions } from '@/features/auth/saga/authSagaActions';
import { SignInScreen } from '@/features/auth/screens/SignInScreen';
import {
  createTestStore,
  renderWithProviders,
} from '../../../../test-utils/renderWithProviders';

function renderSignIn(store = createTestStore()) {
  return renderWithProviders(
    <AuthProvider>
      <SignInScreen />
    </AuthProvider>,
    { store },
  );
}

async function fillAndSubmit(username: string, password: string) {
  await fireEvent.changeText(screen.getByTestId('sign-in-username'), username);
  await fireEvent.changeText(screen.getByTestId('sign-in-password'), password);
  await fireEvent.press(screen.getByTestId('sign-in-submit'));
}

describe('SignInScreen validation', () => {
  test('asks for a username and a password when the form is empty', async () => {
    await renderSignIn();

    await fireEvent.press(screen.getByTestId('sign-in-submit'));

    expect(
      await screen.findByText(SIGN_IN_ERRORS.usernameRequired),
    ).toBeOnTheScreen();
    expect(screen.getByText(SIGN_IN_ERRORS.passwordRequired)).toBeOnTheScreen();
  });

  test('rejects a username that is too short', async () => {
    await renderSignIn();

    await fillAndSubmit('abc', 'emilyspass');

    expect(
      await screen.findByText(SIGN_IN_ERRORS.usernameMinLength),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText(SIGN_IN_ERRORS.passwordMinLength),
    ).not.toBeOnTheScreen();
  });

  test('rejects a password that is too short', async () => {
    await renderSignIn();

    await fillAndSubmit('emilys', 'abc');

    expect(
      await screen.findByText(SIGN_IN_ERRORS.passwordMinLength),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText(SIGN_IN_ERRORS.usernameMinLength),
    ).not.toBeOnTheScreen();
  });

  test('rejects a password without a letter', async () => {
    await renderSignIn();

    await fillAndSubmit('emilys', '123456');

    expect(
      await screen.findByText(SIGN_IN_ERRORS.passwordLetter),
    ).toBeOnTheScreen();
  });

  test('does not try to sign in while the form is invalid', async () => {
    const store = createTestStore();
    const dispatch = jest.spyOn(store, 'dispatch');
    await renderSignIn(store);

    await fillAndSubmit('abc', '123');
    await screen.findByText(SIGN_IN_ERRORS.usernameMinLength);

    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: authSagaActions.login.type }),
    );
  });

  test('signs in with the trimmed username when the form is valid', async () => {
    const store = createTestStore();
    const dispatch = jest.spyOn(store, 'dispatch');
    await renderSignIn(store);

    await fillAndSubmit('  emilys  ', 'emilyspass');

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith(
        authSagaActions.login({ username: 'emilys', password: 'emilyspass' }),
      ),
    );
    expect(
      screen.queryByText(SIGN_IN_ERRORS.usernameMinLength),
    ).not.toBeOnTheScreen();
  });
});
