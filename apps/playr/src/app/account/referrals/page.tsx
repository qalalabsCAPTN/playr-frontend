import { redirect } from 'next/navigation';

export default function ReferralsAccountPage() {
  redirect('/account?tab=referrals');
}
