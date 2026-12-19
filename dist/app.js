'use strict'
const $ = selector => document.querySelector(selector)
const seed = window.WAN_SEED
const picks = window.EDITORS
const pages = {home:'首页',tree:'知识体系',projects:'项目',square:'广场',qa:'问答',nav:'导航',tools:'工具'}
const tabs = {home:'推荐',latest:'最新文章',weekly:'技术周刊',projects:'开源项目'}
const titles = {...pages,...tabs, routes:'学习路线',saved:'我的收藏',nav:'开发者导航',tools:'开发工具',square:'开发者广场',qa:'每日问答'}
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+window.ICONS[name]+'</svg>'
const escape = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const entities=document.createElement('textarea')
function decode(text) {
  entities.innerHTML=String(text??'').replaceAll('<','&lt;').replaceAll('>','&gt;')
  return entities.value
}
function safeURL(value) {
  try {const url=new URL(value); if (/^https?:$/.test(url.protocol)) return escape(url.href)} catch {}
  return '#'
}
const external = url => 'href="'+safeURL(url)+'" target="_blank" rel="noopener noreferrer"'
const route = (name,query='') => '#'+name+(query?'/'+encodeURIComponent(query):'')
const searchLink=(q,cls='')=>'<a class="'+cls+'" href="'+route('search',q)+'">'+escape(q)+'</a>'
const unique = items=>[...new Map(items.map(a=>[a.url,a])).values()]
const corpus=unique([...picks,...['home','square','projects','qa','weekly'].flatMap(name=>seed[name]?.items||[])])
const tech=['Kotlin','Jetpack Compose','Flutter','性能优化','Android','架构','协程','Gradle','ViewModel','AI','Jetpack','Compose']
const read = (key,initial) => {try{return JSON.parse(localStorage.getItem('wan:'+key))??initial}catch{return initial}}
const store = (key,val) => {try{localStorage.setItem('wan:'+key,JSON.stringify(val));return true}catch{return false}}
let bookmarks=read('saved',[])
let historyTerms=read('search',[])
let grid=read('grid',false)
let light=read('light',false)
let hotPage=0, hot=seed.hot.items
let current, timer
function notify(msg) {
  clearTimeout(timer)
  $('#toast').textContent=msg
  $('#toast').classList.add('open')
  timer=setTimeout(()=>$('#toast').classList.remove('open'),2200)
}
function theme() {
  document.documentElement.classList.toggle('light',light)
  $('#theme').innerHTML=icon(light?'Moon':'Sun')
  $('#theme').setAttribute('aria-label', light?'切换到深色模式':'切换到浅色模式')
  $('meta[name=theme-color]').content=light?'#ffffff':'#0b0d11'
}
function searchBox(value='',shortcut=false) {
  return `<form role="search" class="search">${icon('Search')}<input aria-label="搜索文章、项目、技术关键词" name="q" value="${escape(value)}" placeholder="搜索文章、项目、技术关键词" autocomplete="off" maxlength="100" required type="search">${shortcut?'<kbd>/</kbd>':''}<button class="formbtn">搜索</button></form>`
}
function showSuggestions() {
  $('#suggestions').innerHTML=(historyTerms.length?`<div class="panel-head">最近搜索<button class="small-link" data-do="clear">清空记录</button></div><div class="chips">${historyTerms.map(x=>searchLink(x)).join('')}</div>`:'')+
    `<div class="panel-head">热门搜索</div><div class="chips">${tech.slice(0,8).map(x=>searchLink(x)).join('')}</div>`
}
function openSearch() {
  $('#modal-search').innerHTML=searchBox(current.page==='search'?current.q:'')
  showSuggestions()
  $('#palette').showModal()
  $('#modal-search input').select()
}
function showHot() {
  const terms=[...new Set([...tech.slice(0,9),...hot,...tech.slice(9)])]
  $('#hot').innerHTML=Array.from({length:9},(_,i)=>searchLink(terms[(hotPage*9+i)%terms.length],'hot')).join('')
}
function rail() {
  const shortcuts = [['routes','Map','学习路线','green'],['projects','Boxes','开源项目','blue'],['tools','Wrench','开发工具','purple'],['api','CodeXml','开放 API','gold']]
  $('#rail').innerHTML=`
  <section class="panel"><h2>${icon('Zap')}快捷入口</h2>
  <div class="quick">${shortcuts.map(([k,i,t,c])=>`<a class="shortcut" ${k==='api'?external('https://www.wanandroid.com/blog/show/2'):'href="#'+k+'"'}><span style="--tone:var(--${c})">${icon(i)}</span>${t}</a>`).join('')}</div></section>
  <section class="panel"><div class="panel-head"><h2>${icon('Flame')}热门标签</h2><button class="small-link" data-do="hot">${icon('RotateCw')}换一批</button></div><div class="chips" id="hot"></div></section>
  <section class="panel"><div class="panel-head"><h2>${icon('Route')}学习路线</h2><a class="small-link" href="#routes">查看全部</a></div>
  ${seed.routes.items.map((r,i)=>`<a class="route-link" href="#routes/${r.id}">${icon(['Zap','Layers','SquareTerminal'][i])}${escape(r.title.split('-')[0])}${icon('ChevronRight')}</a>`).join('')}</section>
  <section class="panel"><div class="panel-head"><h2>${icon('BookOpen')}技术周刊</h2><a class="small-link" href="#weekly">更多</a></div>
  ${seed.weekly.items.slice(0,3).map(a=>`<a class="route-link" ${external(a.url)}>${escape(a.title)}</a>`).join('')}</section>`
  showHot()
}
function classify(a) {
  const title=decode(a.title)
  if(/Compose/i.test(title)) return ['compose','Jetpack Compose','cyan',/ViewModel/.test(title)?'ViewModel':'UI 开发']
  if(/Flutter|Dart/i.test(title)) return ['flutter','Flutter','blue','跨平台']
  if(/架构|MVVM|MVI|Clean Arch/i.test(title)) return ['arch','架构设计','gold','Android']
  if(/Kotlin|协程/i.test(title)) return ['kotlin','Kotlin','purple',/协程/.test(title)?'协程':'语言特性']
  if(/\bAI\b|LLM|大模型|智能体/i.test(title)) return ['ai','AI','blue','人工智能']
  return ['android','Android','green',/性能|内存|优化|卡顿/.test(title)?'性能优化':/周刊/.test(title)?'技术周刊':a.category&&!['自助','广场','官方'].includes(a.category)?a.category:'移动开发']
}
function dateLabel(time) {
  if(!time) return ''
  const d=new Date(time)
  if(Number.isNaN(d.getTime())) return ''
  const age=Date.now()-d.getTime()
  if(age>=0&&age<86400000) return age<3600000?Math.max(1,Math.floor(age/60000))+' 分钟前':Math.floor(age/3600000)+' 小时前'
  if(age>=86400000&&age<604800000) return Math.floor(age/86400000)+' 天前'
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function card(a,i) {
  const [img,tag,color,second]=classify(a)
  const saved=bookmarks.some(b=>b.url===a.url)
  const time=dateLabel(a.time)
  const project=['projects','project'].includes(current.page)
  const link=external(a.url)
  return `<article class="article">
  <a ${link} class="cover" tabindex="-1" aria-hidden="true"><img src="assets/${img}.webp" alt="" loading="${i<4?'eager':'lazy'}"></a>
  <div class="text"><h3><a ${link}>${escape(decode(a.title))}</a></h3>
  ${project&&a.desc?`<p class="summary">${escape(decode(a.desc))}</p>`:''}
  <div class="meta">${icon('UserRound')}<span class="author">${escape(a.by)}</span>${time?`<i></i><time>${icon('Clock3')}${time}</time>`:''}</div>
  <div class="tags" style="--tone:var(--${color})">${searchLink(tag,'tag main')}${second!==tag?searchLink(second,'tag'):''}${a.source?`<a class="tag" ${external(a.source)}>项目源码</a>`:''}</div></div>
  <button class="icon bookmark" aria-pressed="${saved}" title="${saved?'取消收藏':'收藏文章'}" aria-label="${saved?'取消收藏':'收藏'} ${escape(decode(a.title))}" data-save="${i}">${icon('Bookmark')}</button>
  </article>`
}
function empty(title,msg,action='') {
  return `<div class="empty">${icon(current.page==='saved'?'Bookmark':'Telescope')}<h3>${escape(title)}</h3><p>${escape(msg)}</p>${action}</div>`
}
function toolbar() {
  const {page}=current
  const feedTabs=['home','latest','weekly','projects'].includes(page)
  $('#toolbar').innerHTML=`<div class="toolbar"><div class="tabs">${feedTabs?Object.entries(tabs).map(([k,v])=>
    `<a class="${k===page?'active':''}" href="#${k}">${k==='home'?icon('Sparkles'):''}${v}</a>`).join(''):`<span class="subtle">${page==='saved'?bookmarks.length+' 篇收藏':page==='search'?'搜索结果':'文章列表'}</span>`}</div>
   <div class="tools">${[['List','列表视图'],['LayoutGrid','网格视图']].map(([ic,label],i)=>`<button class="icon ${grid===!!i?'active':''}" data-view="${i}" title="${label}" aria-label="${label}" aria-pressed="${grid===!!i}">${icon(ic)}</button>`).join('')}</div></div>`
}
function showList() {
  const s=current
  const result=$('#results')
  result.className=grid&&s.items.length?'grid':''
  result.innerHTML=s.items.map(card).join('')
  result.setAttribute('aria-busy',String(s.loading))
  const retry='<button data-do="retry">重新加载</button>'
  if(!s.items.length) {
    if(s.loading) result.innerHTML=empty('正在加载…','')
    else if(s.error && staticMode) result.innerHTML=empty('需要在线查看该分类','本地快照暂未收录此分类。','<a href="#home">浏览推荐</a>')
    else if(s.error) result.innerHTML=empty('暂时无法获取内容','请检查网络后重试。',retry)
    else if(s.page==='saved') result.innerHTML=empty('还没有收藏','点击文章旁的书签，即可留在这里。','<a href="#home">浏览推荐文章</a>')
    else result.innerHTML=empty('没有找到相关内容','换个关键词或分类试试。','<a href="#home">返回首页</a>')
  }
  let message=''
  if(s.items.length) {
    if(s.loading) message='加载中…'
    else if(s.error) message='加载失败，'+retry
    else if(s.more) message='<button class="morebtn" data-do="more">加载更多 '+icon('ChevronDown')+'</button>'
    else if(s.page!=='saved') message='已显示全部内容'
  }
  $('#more').innerHTML=(s.offline?'<p class="subtle">正在浏览本地快照'+(staticMode?'':' · <button data-do="retry">连接实时数据</button>')+'</p>':'')+message
}


const staticMode=location.protocol==='file:'
async function getData(name,page=0,q='') {
  if(staticMode) throw Error('offline')
  const resp=await fetch('./api/'+name+'?'+new URLSearchParams({page,q}),{signal:AbortSignal.timeout(12000)})
  if(!resp.ok) throw Error('Unavailable')
  return resp.json()
}
function localSearch(query) {
  const words=query.toLowerCase().split(/\s+/)
  return corpus.filter(a=>{
    const [,tag,,second]=classify(a)
    const text=[decode(a.title),a.by,a.category,tag,second].join(' ').toLowerCase()
    return words.every(w=>text.includes(w))
  })
}
async function loadList(index) {
  const s=current
  if(s.loading) return
  s.loading=true
  s.error=false
  const key=s.page==='latest'?'home':s.page
  try {
    if(key==='saved') {s.items=bookmarks;s.more=false;return}
    if(key==='home') {
      s.items=picks.slice(0,(index+1)*6)
      s.more=s.items.length<picks.length
    } else {
      if(index===0 && seed[key]) s.items=seed[key].items
      showList()
      const data=await getData(key,index,s.q)
      if(current!==s) return
      s.items=unique([...(index?s.items:[]),...data.items])
      s.more=!!data.more
    }
    s.offline=false
    s.index=index
  } catch {
    if(current!==s)return
    if(index===0 && (seed[key] || key==='search')) {
      s.items=key==='search'?localSearch(s.q):seed[key].items
      s.offline=true
      s.more=false
      s.index=0
    } else {s.error=true;s.retry=index}
  } finally {
    s.loading=false
    if(current===s) showList()
  }
}
function intro(title,subtitle='') {
  $('#intro').innerHTML='<h2>'+escape(title)+'</h2>'+(subtitle?'<p>'+escape(subtitle)+'</p>':'')
}
function findGroup(id) {
  for(const g of seed.tree.items) {
    const child=g.children.find(a=>String(a.id)===id)
    if(child)return [g,child]
  }
  return []
}
function directories() {
  const s=current
  const {page,q}=s
  const routes=page==='routes'
  const key=routes?'tree':page
  const isNav=page==='nav'
  const isTools=page==='tools'
  const label=isNav?'网站':isTools?'工具':'分类'
  const input=`<div class="filter-row"><input type="search" maxlength="80" aria-label="筛选${label}" placeholder="筛选${label}...">${icon('Search')}</div>`
  $('#toolbar').innerHTML=routes?'':input
  const render=(groups,filter='')=>{
    if(s!==current) return
    let output=''
    const find=text=>decode(text).toLowerCase().includes(filter.trim().toLowerCase())
    if(isTools){
      output=groups.filter(a=>find(a.title+' '+a.desc)).map(a=>`<a ${external(a.url)} class="resource">${icon('SquareTerminal')}<h3>${escape(decode(a.title))}</h3><p>${escape(decode(a.desc))}</p></a>`).join('')
    } else {
      if(routes) groups=groups.filter(g=>seed.routes.items.some(r=>r.id===g.id)&&(!q||String(g.id)===q))
      output=groups.map(group=>{
        const entries=(isNav?group.links:group.children).filter(a=>find(group.name)||find(a.name||a.title))
        if(!entries.length) return ''
        return `<section class="group"><h3>${escape(decode(group.name))}</h3><div class="chips">${entries.map(a=>isNav?`<a ${external(a.url)}>${escape(decode(a.title))}</a>`:`<a href="#chapter/${Number(a.id)}">${escape(decode(a.name))}</a>`).join('')}</div></section>`
      }).join('')
    }
    $('#results').className=isTools&&output?'grid':''
    $('#results').innerHTML=output||empty('未找到'+label,'试试其他关键词。')
  }
  if(routes&&q)$('#intro').insertAdjacentHTML('beforeend','<a class="crumb" href="#routes">全部路线</a>')
  let groups=seed[key].items
  const field=$('#toolbar input')
  render(groups)
  if(field) field.oninput=()=>render(groups,field.value)
  getData(key).then(data=>{
    if(data.items.length&&s===current){
      groups=data.items
      seed[key]=data
      render(groups,field?.value)
    }
  }).catch(()=>{if(current===s)$('#more').innerHTML='正在浏览本地快照 · <button data-do="reload">刷新</button>'})
}
function closeMenu(){
  $('#primary').classList.remove('show')
  $('.menu').setAttribute('aria-expanded','false')
  $('.menu').innerHTML=icon('Menu')
}
function navigate(){
  let [page,raw]=location.hash.slice(1).split('/')
  let q=''
  try {q=decodeURIComponent(raw||'').trim().slice(0,100)}catch{}
  if(!Object.hasOwn(titles,page)&&!['search','project','chapter'].includes(page)) page='home'
  if(page==='search'&&!q) page='home'
  if(['chapter','project'].includes(page)&&!/^\d+$/.test(q))page='home'
  current={page,q,loading:false,items:[],index:0,more:false}
  const active=({latest:'home',weekly:'home',routes:'tree',chapter:'tree',project:'projects'})[page]||page
  const atHome=active==='home'
  document.body.classList.toggle('is-home',atHome)
  $('.hero').hidden=!atHome
  $('#primary').innerHTML=Object.entries(pages).map(([key,title])=>'<a href="#'+key+'"'+(active===key?' class="active" aria-current="page"':'')+'>'+title+'</a>').join('')
  closeMenu()
  $('#palette').close()
  $('.saved').classList.toggle('active',page==='saved')
  for(const el of ['#intro','#toolbar','#results','#more']) $(el).replaceChildren()
  $('#results').className=''
  $('#results').setAttribute('aria-busy','false')
  let title=titles[page]
  if(page==='chapter'){
    const [group,child]=findGroup(q)
    title=child?.name||'分类文章'
    intro(title)
    $('#intro').insertAdjacentHTML('afterbegin','<a class="crumb" href="#tree">'+icon('ChevronLeft')+escape(group?.name||'知识体系')+'</a>')
  }else if(page==='project'||page==='projects'){
    title='开源项目'
    intro(title)
    $('#intro').insertAdjacentHTML('beforeend',`<div class="filter-row"><select aria-label="项目分类" id="project"><option value="projects">全部最新项目</option>${seed.topics.items.map(c=>`<option value="project/${Number(c.id)}" ${String(c.id)===q?'selected':''}>${escape(c.name)}</option>`).join('')}</select>${icon('ChevronDown')}</div>`)
    $('#project').onchange=e=>location.hash=e.target.value
  }else if(page==='search'){
    title='搜索「'+q+'」'
    historyTerms=[q,...historyTerms.filter(x=>x!==q)].slice(0,8)
    store('search',historyTerms)
    $('#intro').innerHTML=searchBox(q)
  }else if(!atHome) intro(title,page==='saved'?'收藏保存在此浏览器中。':'')
  document.title=(page==='home'?'玩 Android':title)+' · WanAndroid'
  if(['nav','tree','tools','routes'].includes(page)) directories()
  else {toolbar();loadList(0)}
  window.scrollTo(0,0)
}
function bookmark(index,button) {
  const a=current.items[index]
  const exists=bookmarks.some(b=>b.url===a.url)
  bookmarks=exists?bookmarks.filter(b=>b.url!==a.url):[a,...bookmarks]
  const ok=store('saved',bookmarks)
  if(current.page==='saved') {toolbar();loadList(0)}
  else {
    button.setAttribute('aria-pressed',String(!exists))
    button.title=exists?'收藏文章':'取消收藏'
    button.setAttribute('aria-label',button.title+' '+decode(a.title))
  }
  notify(ok?(exists?'已取消收藏':'已加入我的收藏'):'浏览器未允许存储，更改仅本次有效')
}
document.addEventListener('click',event=>{
  const action=event.target.closest('button,a')
  if(!event.target.closest('header')) closeMenu()
  if(event.target===$('#palette')) {
    const b=event.target.getBoundingClientRect()
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)event.target.close()
  }
  if(!action)return
  if(action.matches('a[href^="#"]')){
    closeMenu()
    $('#palette').close()
    if(action.hash===location.hash){event.preventDefault();window.scrollTo(0,0)}
    return
  }
  const data=action.dataset
  if(data.save!==undefined) return bookmark(+data.save,action)
  if(data.view!==undefined){
    grid=data.view==='1';store('grid',grid);toolbar();showList()
    return
  }
  switch(data.do) {
    case 'menu':{
      const open=$('#primary').classList.toggle('show')
      action.setAttribute('aria-expanded',String(open))
      action.innerHTML=icon(open?'X':'Menu')
      break
    }
    case 'search':openSearch();break
    case 'close':$('#palette').close();break
    case 'clear':historyTerms=[];store('search',[]);showSuggestions();break
    case 'theme':light=!light;store('light',light);theme();break
    case 'more':loadList(current.index+1);break
    case 'retry':loadList(current.error?current.retry:0);break
    case 'reload':navigate();break
    case 'hot':hotPage++;showHot();break
    case 'top':window.scrollTo({top:0,behavior:'smooth'});break
  }
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const input=e.target.elements.q
  const value=input.value.trim()
  if(!value){input.focus();return}
  $('#palette').close()
  if(current.page==='search'&&current.q===value)navigate()
  else location.hash=route('search',value)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') closeMenu()
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,select,textarea')){
    e.preventDefault()
    if(!$('.hero').hidden&&scrollY<200)$('#hero-search input').focus()
    else openSearch()
  }
})
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
$('#hero-search').innerHTML=searchBox('',true)
$('#keywords').innerHTML='<span>热搜</span>'+['Kotlin','Compose','Flutter','性能优化','AI'].map(x=>searchLink(x)).join('')
theme()
rail()
navigate()
window.addEventListener('hashchange',navigate)
getData('hot').then(data=>{hot=data.items;showHot()}).catch(()=>{})
