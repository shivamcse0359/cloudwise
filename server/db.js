// Supabase PostgREST is accessed only on the server. No secret is bundled in the browser.
function config(){
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw Object.assign(new Error('Cloud database has not been configured.'),{status:503});
  return {url:url.replace(/\/$/,''),key};
}
async function request(path,options={}){
  const {url,key}=config(), response=await fetch(url+'/rest/v1/scenarios'+path,{
    ...options, headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...(options.headers||{})},
    signal:AbortSignal.timeout(10000)
  });
  if(!response.ok){console.error('Supabase request failed:',response.status);throw Object.assign(new Error('Cloud database is temporarily unavailable.'),{status:503});}
  if(response.status===204)return null;
  return response.json();
}
const supabase={
  async list(){return request('?select=id,name,workload,created_at&order=created_at.desc&limit=100');},
  async get(id){const rows=await request('?id=eq.'+encodeURIComponent(id)+'&select=id,name,workload,created_at&limit=1');return rows[0]||null;},
  async save(workload){const rows=await request('',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({name:workload.name,workload})});return rows[0];},
  async remove(id){return request('?id=eq.'+encodeURIComponent(id),{method:'DELETE'});}
};
async function query(sql,args=[]){
 const {neon}=await import('@neondatabase/serverless')
 try{return await neon(process.env.DATABASE_URL).query(sql,args)}
 catch{throw new Error('Could not reach Neon. Retry shortly.')}
}
export const db=process.env.DATABASE_URL?{
 list:()=>query('SELECT * FROM scenarios ORDER BY created_at DESC'),
 get:async id=>(await query('SELECT * FROM scenarios WHERE id=$1',[id]))[0],
 save:async w=>(await query('INSERT INTO scenarios(name,workload) VALUES($1,$2) RETURNING *',[w.name,JSON.stringify(w)]))[0],
 remove:id=>query('DELETE FROM scenarios WHERE id=$1',[id])
}:supabase
