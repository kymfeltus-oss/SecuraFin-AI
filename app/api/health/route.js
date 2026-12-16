import {db,verifyRole} from '../../../lib/db.mjs';
import {respond} from '../../../lib/http.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(){let c;try{c=await db().connect();await verifyRole(c);return respond({status:'ready',service:'project-memory',version:'0.3.0'},200);}catch{return respond({status:'not_ready'},503);}finally{c?.release();}}
