import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';

const COOKIE_NAME='sf_admin_session';
const SESSION_TTL_SECONDS=8*60*60;

function base64(value){return Buffer.from(value).toString('base64url');}
function unbase64(value){return Buffer.from(value,'base64url').toString('utf8');}

function same(a,b){
  const left=Buffer.isBuffer(a)?a:Buffer.from(String(a));
  const right=Buffer.isBuffer(b)?b:Buffer.from(String(b));
  return left.length===right.length&&timingSafeEqual(left,right);
}

function config(){
  return {
    email:(process.env.ADMIN_EMAIL??'').trim().toLowerCase(),
    password:process.env.ADMIN_PASSWORD??'',
    passwordHash:process.env.ADMIN_PASSWORD_HASH??'',
    secret:process.env.ADMIN_SESSION_SECRET??''
  };
}

export function adminIsConfigured(){
  const current=config();
  return Boolean(current.email&&current.secret.length>=32&&(current.password||current.passwordHash));
}

function verifyPassword(password,current){
  if(current.passwordHash){
    const [algorithm,saltValue,digestValue]=current.passwordHash.split('$');
    if(algorithm!=='scrypt'||!saltValue||!digestValue)return false;
    try{
      const salt=Buffer.from(saltValue,'base64url');
      const expected=Buffer.from(digestValue,'base64url');
      const actual=scryptSync(password,salt,expected.length||32,{N:16384,r:8,p:1,maxmem:32*1024*1024});
      return same(actual,expected);
    }catch{return false;}
  }
  return current.password?same(password,current.password):false;
}

export function validateAdminCredentials(email,password){
  const current=config();
  if(!adminIsConfigured())return {ok:false,reason:'not_configured'};
  const normalized=typeof email==='string'?email.trim().toLowerCase():'';
  const valid=same(normalized,current.email)&&typeof password==='string'&&verifyPassword(password,current);
  return valid?{ok:true,email:current.email}:{ok:false,reason:'invalid'};
}

function sign(payload,secret){
  const body=base64(JSON.stringify(payload));
  const signature=createHmac('sha256',secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

function readSession(value,secret){
  if(typeof value!=='string')return null;
  const [body,signature]=value.split('.');
  if(!body||!signature)return null;
  const expected=createHmac('sha256',secret).update(body).digest('base64url');
  if(!same(signature,expected))return null;
  try{
    const payload=JSON.parse(unbase64(body));
    if(!payload?.email||!Number.isInteger(payload.expiresAt)||payload.expiresAt<Date.now())return null;
    return {email:payload.email,expiresAt:payload.expiresAt};
  }catch{return null;}
}

export async function getAdminSession(){
  const current=config();
  if(!current.secret)return null;
  const store=await cookies();
  return readSession(store.get(COOKIE_NAME)?.value,current.secret);
}

export async function createAdminSession(email){
  const current=config();
  const store=await cookies();
  const value=sign({email,expiresAt:Date.now()+SESSION_TTL_SECONDS*1000,nonce:randomBytes(16).toString('base64url')},current.secret);
  store.set(COOKIE_NAME,value,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:SESSION_TTL_SECONDS});
}

export async function clearAdminSession(){
  const store=await cookies();
  store.delete(COOKIE_NAME);
}
