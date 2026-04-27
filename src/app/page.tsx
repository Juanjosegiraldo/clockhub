import { redirect } from 'next/navigation';

export default function RootPage() {
  // Redirect root traffic directly to the dashboard
  redirect('/dashboard');
}
