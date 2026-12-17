import {clearAdminSession} from '../../../../lib/admin-auth.mjs';
import {redirect} from 'next/navigation';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function POST(){
  await clearAdminSession();
  redirect('/admin/login');
}
