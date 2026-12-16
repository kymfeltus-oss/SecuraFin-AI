import {dispatch} from '../../../../lib/http.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
async function handler(req,{params}){return dispatch(req,(await params).path);}
export {handler as GET,handler as POST,handler as PATCH};
