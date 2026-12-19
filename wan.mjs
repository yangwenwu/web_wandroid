const base = 'https://wanandroid.com/'
const list = (arr=[]) => Array.isArray(arr) ? arr : []
const string = value => String(value ?? '').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
const link = value => {
  if (!value) return ''
  try {
    const url = new URL(value, base)
    if (['http:', 'https:'].includes(url.protocol)) return url.href
  } catch {}
  return ''
}
function article(a) {
  const by = (a.author || a.shareUser || '玩 Android').split('@')[0]
  return {
    id:a.id, title:string(a.title), url:link(a.link), by:string(by),
    category:string(a.chapterName), time:a.publishTime || a.shareDate,
    desc:string(a.desc).slice(0,260), source:link(a.projectLink)
  }
}
export function normalize(name,data) {
  switch(name) {
    case 'tree':
    case 'topics':
      return {items:list(data).map(g=>({name:string(g.name),id:g.id,children:list(g.children).map(c=>({id:c.id,name:string(c.name)}))}))}
    case 'nav':
      return {items:list(data).map(g=>({name:string(g.name),links:list(g.articles).map(a=>({title:string(a.title),url:link(a.link)})).filter(a=>a.url)}))}
    case 'hot':
      return {items:list(data).map(a=>string(a.name))}
    case 'tools':
      return {items:list(data).map(a=>({title:string(a.name),url:link(a.link),desc:string(a.desc)})).filter(a=>a.url)}
    case 'routes':
      return {items:list(data).map(a=>({id:a.id,title:string(a.name||a.title),url:link(a.link||a.url)}))}
    case 'top':
      return {items:list(data).map(article).filter(a=>a.url)}
    default:
      if (!Array.isArray(data?.datas)) throw Error('Invalid page')
      return {items:data.datas.map(article).filter(a=>a.url),more:!data.over}
  }
}
export async function request(name,page=0,q='') {
  if (!Number.isInteger(page) || page<0 || page>10000) throw Error('Invalid page')
  if (['project','chapter'].includes(name) && !/^\d{1,8}$/.test(q)) throw Error('Invalid chapter')
  const paths = new Map(Object.entries({
    home:'article/list/'+page+'/json?page_size=20', projects:'article/listproject/'+page+'/json?page_size=20',
    project:'project/list/'+(page+1)+'/json?cid='+q+'&page_size=20',topics:'project/tree/json',
    square:'user_article/list/'+page+'/json?page_size=20',qa:'wenda/list/'+(page+1)+'/json?page_size=20',
    tree:'tree/json',nav:'navi/json',hot:'hotkey/json',top:'article/top/json',tools:'tools/list/json',routes:'popular/route/json',
    chapter:'article/list/'+page+'/json?cid='+q+'&page_size=20',search:'article/query/'+page+'/json?page_size=20',
    weekly:'article/query/'+page+'/json?page_size=20'
  }))
  if (!paths.has(name)) throw Error('Unknown feed')
  const query=name==='weekly'?'Android 技术周刊':q
  const post=['weekly','search'].includes(name)
  const res=await fetch(base+paths.get(name),{
    signal:AbortSignal.timeout(9000), redirect:'error',
    method:post?'POST':'GET',body:post?new URLSearchParams({k:query}):undefined
  })
  if (!res.ok) throw Error('HTTP '+res.status)
  const json = await res.json()
  if (json.errorCode!==0 || json.data==null) throw Error('Invalid response')
  return normalize(name,json.data)
}
