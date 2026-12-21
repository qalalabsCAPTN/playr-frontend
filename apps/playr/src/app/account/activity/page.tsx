import { redirect } from 'next/navigation';

export default function ActivityAccountPage() {
  redirect('/account?tab=activity');
}
