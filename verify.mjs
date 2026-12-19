import assert from 'node:assert/strict'
const base='http://127.0.0.1:'+(process.env.PORT||4187)+'/'
async function read(path) {
  const res=await fetch(base+path)
  assert.equal(res.status,200,path)
  return res
}
async function api(path) {
  const {items}=await (await read('api/'+path)).json()
  assert.ok(items.length>0,path)
  console.log(path,items.length)
  return items
}
const home=await read('')
assert.match(await home.text(),/探索 <span>Android/)
for(const file of ['app.js','styles.css','editors.js','icons.js','snapshot.js','assets/mark.svg',...['orbit','compose','android','kotlin','flutter','ai','arch'].map(t=>'assets/'+t+'.webp')]) {
  assert.ok((await (await read(file)).arrayBuffer()).byteLength>50,file)
}
const first=await api('home')
const next=await api('home?page=1')
assert.notEqual(first[0].id,next[0].id)
assert.ok((await api('search?q=Compose')).some(a=>/Compose/i.test(a.title)))
const tree=await api('tree')
const chapter=tree.find(a=>a.id===150).children[0]
await api('chapter?q='+chapter.id)
const topics=await api('topics')
await api('project?q='+topics[0].id)
for (const source of ['projects','weekly','square','qa','nav','tools','hot']) await api(source)
assert.equal((await fetch(base+'server.mjs')).status,404)
assert.equal((await fetch(base+'api/home?page=-1')).ok,false)
console.log('OK')

