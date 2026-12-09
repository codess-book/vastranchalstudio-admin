import { QueryProvider } from './QueryProvider';

// Every app-wide provider is composed here (query, auth, cart, toasts...).
export function AppProviders({ children }) {
  return <QueryProvider>{children}</QueryProvider>;
}
