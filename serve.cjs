// Optional offline launcher. Only the four static application assets are served.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const files=new Map([['index.html','text/html'],['style.css','text/css'],['common.js','text/javascript'],['app.js','text/javascript']])
const server=http.createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1)
 if(req.method!=='GET'||!files.has(name)||req.headers.host!=='127.0.0.1:'+server.address().port)return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':files.get(name)+'; charset=utf-8','Cache-Control':'no-store'})
 res.end(fs.readFileSync(path.join(__dirname,name)))
})
server.listen(0,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+server.address().port+' then press Control-C here to stop.'))
