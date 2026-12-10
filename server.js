import http from 'node:http';
import path from 'node:path';
import { readFile, realpath } from 'node:fs/promises';
const root = await realpath('.');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.wav':'audio/wav'};
http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (parts.some(p => p.startsWith('.'))) throw Error();
    const file = await realpath(path.join(root,...(parts.length ? parts : ['index.html'])));
    if (!file.startsWith(root+path.sep)) throw Error();
    const data = await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
}).listen(Number(process.env.PORT || 5173),'127.0.0.1',()=>console.log('iPod studio listening on http://127.0.0.1:'+ (process.env.PORT || 5173)));
