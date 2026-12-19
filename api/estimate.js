import { estimate } from '../public/js/engine.js';
import { json,method,body } from '../server/http.js';
export default async function handler(req,res){
  if(!method(req,res,['POST']))return;
  try { json(res,200,estimate(await body(req))); }
  catch(e){json(res,400,{error:e.message});}
}
