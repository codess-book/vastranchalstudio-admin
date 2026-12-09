import { Outlet, ScrollRestoration } from 'react-router';

// Header, footer and other shared chrome will be added here.
export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
