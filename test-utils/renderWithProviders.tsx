import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { Provider } from 'react-redux';
import { baseApi } from '@/api/baseApi';
import { ThemeProvider } from '@/contexts/ThemeContext';
import rootReducer from '@/redux/rootReducer';

type TestState = ReturnType<typeof rootReducer>;
type TestStore = ReturnType<typeof createTestStore>;

type RenderWithProvidersOptions = {
  preloadedState?: Partial<TestState>;
  store?: TestStore;
};

export function createTestStore(preloadedState: Partial<TestState> = {}) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
}

export async function renderWithProviders(
  ui: ReactElement,
  {
    preloadedState = {},
    store = createTestStore(preloadedState),
  }: RenderWithProvidersOptions = {},
) {
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <Provider store={store}>
        <ThemeProvider>{children}</ThemeProvider>
      </Provider>
    );
  }

  const result = await render(ui, { wrapper: Wrapper });
  return { store, ...result };
}
