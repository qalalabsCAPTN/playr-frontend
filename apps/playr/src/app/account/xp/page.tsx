import { redirect } from 'next/navigation';

export default function XpAccountPage() {
  redirect('/account?tab=xp');
}
