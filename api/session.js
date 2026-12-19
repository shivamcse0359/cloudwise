import {json,method,body,statusError} from '../server/http.js';
import {login,getSession,setSession} from '../server/auth.js';
export default async function handler(req,res){
  if(!method(req,res,['GET','POST','DELETE']))return;
  if(req.method==='GET'){const s=getSession(req);return json(res,200,{authenticated:!!s,email:s?.email||null});}
  if(req.method==='DELETE'){setSession(res,'',0);return json(res,200,{authenticated:false});}
  try{
    const {email,password}=await body(req);
    const token=login(email,password);
    if(!token)return json(res,401,{error:'Incorrect email or password.'});
    setSession(res,token);return json(res,200,{authenticated:true,email});
  }catch(e){return json(res,statusError(e),{error:e.message});}
}
