import { json,method } from '../server/http.js';
export default function handler(req,res){
  if(!method(req,res,['GET']))return;
  json(res,200,{roll_no:process.env.ROLL_NO||'NOT_CONFIGURED',problem:2,commit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.GIT_COMMIT||'local-development'});
}
