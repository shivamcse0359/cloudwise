import { createHmac, timingSafeEqual } from 'node:crypto';
import { json } from './http.js';
const ttl=8*3600;
function secret(){const key=process.env.SESSION_SECRET;if(!key||key.length<32)throw Object.assign(new Error('Session is not configured.'),{status:503});return key;}
function sig(value){return createHmac('sha256',secret()).update(value).digest('base64url');}
function equal(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y);}
export function login(email,password){
  const configuredEmail=process.env.EVALUATOR_EMAIL, configuredPassword=process.env.EVALUATOR_PASSWORD;
  if(!configuredEmail||!configuredPassword)throw Object.assign(new Error('Evaluator login is not configured.'),{status:503});
  if(!equal(String(email).toLowerCase(),configuredEmail.toLowerCase())||!equal(password,configuredPassword))return null;
  const payload=Buffer.from(JSON.stringify({email:configuredEmail,exp:Math.floor(Date.now()/1000)+ttl})).toString('base64url');
  return payload+'.'+sig(payload);
}
export function getSession(req){
  try{
    const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('cw_session='));
    if(!cookie)return null;
    const [payload,signature]=cookie.slice(11).split('.');
    if(!payload||!signature||!equal(signature,sig(payload)))return null;
    const value=JSON.parse(Buffer.from(payload,'base64url').toString());
    if(value.exp<=Date.now()/1000)return null;
    return value;
  }catch{return null;}
}
export function setSession(res,token,maxAge=ttl){
  res.setHeader('Set-Cookie','cw_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+maxAge+(process.env.VERCEL?'; Secure':''));
}
export function requireSession(req,res){
  if(!getSession(req)){json(res,401,{error:'Sign in to manage saved scenarios.'});return false;}return true;
}
