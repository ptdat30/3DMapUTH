import { redirect } from 'next/navigation';

export default function QrAdminRedirectPage() {
  redirect('/admin?tab=qr');
}
