import {db} from '../server/db.js';
import {normalize,estimate} from '../public/js/engine.js';
import {json,method,body,query,statusError} from '../server/http.js';
import {requireSession} from '../server/auth.js';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function handler(req,res){
  if(!method(req,res,['GET','POST','DELETE']))return;
  try{
    const id=query(req).get('id');
    if(id&&!uuid.test(id))return json(res,400,{error:'Invalid scenario ID.'});
    if(req.method==='GET'&&id){
      const row=await db.get(id);
      if(!row)return json(res,404,{error:'Scenario not found.'});
      return json(res,200,{...row,result:estimate(row.workload)});
    }
    if(!requireSession(req,res))return;
    if(req.method==='GET'){const rows=await db.list();return json(res,200,rows);}
    if(req.method==='POST'){
      let w; try {w=normalize(await body(req));} catch(e){return json(res,400,{error:e.message});}
      const row=await db.save(w);
      return json(res,201,{...row,result:estimate(w)});
    }
    if(!id)return json(res,400,{error:'Scenario ID is required.'});
    await db.remove(id);return json(res,200,{deleted:true});
  }catch(e){json(res,statusError(e,503),{error:e.message});}
}
