import { Toaster } from 'sonner';
import { QueryProvider } from './QueryProvider';

// Every app-wide provider is composed here.
export function AppProviders({ children }) {
  return (
    <QueryProvider>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          className: 'font-sans !rounded-none !border-line',
        }}
      />
    </QueryProvider>
  );
}
