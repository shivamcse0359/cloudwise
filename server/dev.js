import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import estimate from '../api/estimate.js';
import health from '../api/health.js';
import session from '../api/session.js';
import scenarios from '../api/scenarios.js';
const routes={'/api/estimate':estimate,'/api/health':health,'/health':health,'/api/session':session,'/api/scenarios':scenarios};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.ico':'image/x-icon','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  try {
    if(routes[pathname])return await routes[pathname](req,res);
    const root=resolve('public'), file=resolve(root,'.'+(pathname==='/'||pathname.startsWith('/scenario/')?'/index.html':pathname));
    if(!file.startsWith(root+'/')){res.statusCode=403;return res.end('Forbidden');}
    const data=await readFile(file);res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(data);
  }catch(e){res.statusCode=404;res.end('Not found');}
}).listen(process.env.PORT||3000,()=>console.log('CloudWise: http://localhost:'+(process.env.PORT||3000)));
