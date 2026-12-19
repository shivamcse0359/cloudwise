export function json(res,status,data){
  res.statusCode=status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.end(JSON.stringify(data));
}
export function method(req,res,allowed){
  if(!allowed.includes(req.method)){res.setHeader('Allow',allowed.join(', '));json(res,405,{error:'Method not allowed'});return false;}
  return true;
}
export async function body(req){
  if(req.body!==undefined){const b=typeof req.body==='string'?JSON.parse(req.body):req.body;return b;}
  let raw='',size=0;
  for await(const chunk of req){size+=chunk.length;if(size>32768)throw new Error('Request is too large.');raw+=chunk;}
  return JSON.parse(raw||'{}');
}
export function query(req){return new URL(req.url,'http://localhost').searchParams;}
export function statusError(error, fallback=400){return error.status||fallback;}
