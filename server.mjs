import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {request} from './wan.mjs'

const root = new URL('./dist/',import.meta.url)
const types = {html:'text/html', css:'text/css', js:'text/javascript', svg:'image/svg+xml', webp:'image/webp', txt:'text/plain'}
const cache=new Map()
const pending=new Map()
async function feed(name,page,q) {
  const key=JSON.stringify([name,page,q])
  const saved=cache.get(key)
  if (saved?.until>Date.now()) return saved.body
  if (pending.has(key)) return pending.get(key)
  const job=request(name,page,q).then(data=>{
    const body=JSON.stringify(data)
    if (cache.size>=150) cache.delete(cache.keys().next().value)
    cache.set(key,{until:Date.now()+180000,body})
    return body
  }).finally(()=>pending.delete(key))
  pending.set(key,job)
  return job
}

const server=createServer(async(req,res)=>{
  res.setHeader('X-Local-App','web-android')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'")
  const fail=(code)=>{res.writeHead(code);res.end()}
  if (req.method!=='GET' && req.method!=='HEAD') return fail(405)
  const {pathname,searchParams}=new URL('http://localhost'+req.url)
  if (pathname.startsWith('/api/')) {
    const q=(searchParams.get('q')||'').trim()
    const name=pathname.slice(5)
    if (q.length>100 || (name==='search'&&!q)) return fail(400)
    try {
      const json=await feed(name,Number(searchParams.get('page')||0),q)
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(json)
    } catch { fail(502) }
    return
  }
  const file=pathname==='/'?'index.html':pathname.slice(1)
  if (!/^(assets\/)?[\w-]+\.[A-Za-z]+$/.test(file)) return fail(404)
  try {
    const data=await readFile(new URL(file,root))
    res.writeHead(200,{'Content-Type':(types[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-cache'})
    res.end(data)
  } catch {fail(404)}
})
const port=Number(process.env.PORT || 4187)
const local='http://127.0.0.1:'+port+'/'
function show() {
  console.log('Local: '+local)
  if (process.argv.includes('--open') && process.platform==='win32') {
    spawn('explorer.exe',[local],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Open '+local+' in your browser.')).unref()
  }
}
server.on('error', async err=>{
  if(err.code==='EADDRINUSE') {
    const response=await fetch(local,{signal:AbortSignal.timeout(1500)}).catch(()=>null)
    if (response?.headers.get('X-Local-App')==='web-android') return show()
  }
  console.error(err.message)
  process.exitCode=1
})
server.listen(port,'127.0.0.1',show)
