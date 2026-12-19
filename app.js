(()=>{
'use strict';
const {series,kinds,items,maps}=window.giftCatalog
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const groups={s:series,k:kinds},pageName={s:'礼盒系列',k:'按拼数选择'}, $modal=$('#modal'), content=$('#content')
const svg=i=>'<svg aria-hidden="true"><use href="#'+i+'"/></svg>'
const button=(a,id,label,classes='',attr='')=>'<button data-act="'+a+'" data-id="'+id+'" class="'+classes+'" '+attr+'>'+label+'</button>'
const all=items.map((_,i)=>i)
const ranges=[[0,Infinity],[0,150],[150,200],[200,300],[300,Infinity]]
const mapOf=Object.fromEntries(maps.map(g=>[g.id,g]))
const shelf=Array.from({length:kinds.length},(_,i)=>mapOf['k'+(i+1)+'-0'].list)
const order={s:all,k:shelf.flat()}
let selected=[],mode='s',group=0,limit=24,query='',budget=0,sort='base',active=-1,currentView='',timer
const price=d=>'<span class="price"><small>№ </small>'+d.no+'</span>'
const qty=d=>'<div class="spec">'+(d.ref?'<small>参考分量</small>':'')+d.qty+(d.more?'<small>'+d.more+'</small>':'')+'</div>'
const photo=(i,lazy=true)=>'<img src="thumb/'+i+'.jpg" alt="'+items[i].title+'礼盒" width="180" height="166" '+(lazy?'loading="lazy"':'')+'>'
const caps=(i)=>series[items[i].s-1]+' · '+items[i].title
function toast(s){
 const bar=$('#toast')
 ;($modal.open?$modal:document.body).append(bar)
 bar.textContent=s;clearTimeout(timer);timer=setTimeout(()=>bar.textContent='',2400)
}
function urlHere(){
 const u=new URL(location.href)
 u.search='';u.hash=''
 u.searchParams.set('view',mode+group)
 if(query)u.searchParams.set('q',query)
 if(budget)u.searchParams.set('b',budget)
 if(sort!=='base')u.searchParams.set('sort',sort)
 return u.href
}
function loadState(){
 const q=new URLSearchParams(location.search),m=/^([sk])(\d{1,2})$/.exec(q.get('view')||'')
 mode=m?m[1]:'s';group=m&&+m[2]<=groups[mode].length?+m[2]:0
 query=(q.get('q')||'').slice(0,60);budget=ranges[+q.get('b')]?+q.get('b'):0
 sort=['asc','desc'].includes(q.get('sort'))?q.get('sort'):'base'
 $('#q').value=query;$('#budget').value=budget;$('#sortby').value=sort;limit=24
 renderNav();render()
}
function saveView(push=false){
 if(location.protocol==='https:'||location.protocol==='http:')history[push?'pushState':'replaceState']({},'',urlHere())
}
function toList(){
 const nav=$('.navwrap')
 if(nav.getBoundingClientRect().top<=1)window.scrollTo({top:nav.offsetTop,behavior:'instant'})
}
function renderNav(){
 const n=groups[mode]
 $('#navtitle').textContent=pageName[mode];$('#navtotal').textContent=n.length+(mode==='s'?' 个系列':' 类')
 $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===mode))
 $('#catalog').innerHTML=['全部礼盒',...n].map((label,i)=>button('group',i,label+'<span>'+(i?mapOf[mode+i+'-0'].list.length:items.length)+'</span>','','aria-pressed="'+(group===i&&!query)+'"')).join('')
 const nav=$('#catalog'),focused=nav.querySelector('[aria-pressed=true]')
 if(focused){
 const rect=focused.getBoundingClientRect(),area=nav.getBoundingClientRect()
 if(rect.right>area.right||rect.left<area.left)nav.scrollLeft+=rect.left-area.left-8
 if(rect.bottom>area.bottom||rect.top<area.top)nav.scrollTop+=rect.top-area.top-8
 }
}
function searchRows(){
 const terms=query.toLowerCase().split(/\s+/)
 const list=(query||!group?order[mode]:mapOf[mode+group+'-0'].list).filter(i=>{
  const r=items[i],text=(r.no+" "+series[r.s-1]+'系列 '+kinds[r.k-1]+' '+r.title+' '+r.detail+' '+r.qty+' '+r.more).toLowerCase()
  return (!query||terms.every(t=>/^\d{3}$/.test(t)?r.no===t:text.includes(t)))
 })
 if(sort!=='base')list.sort((a,b)=>(sort==='asc'?1:-1)*(items[a].price-items[b].price))
 return list
}
function chooser(i){
 const on=selected.includes(i)
 return button('pick',i,svg(on?'check':'add'),'pick','aria-label="'+(on?'移出对比':'加入对比')+' '+caps(i)+'" aria-pressed="'+on+'"')
}
function row(i,pos){
 const d=items[i]
 const lead=(mode==='k'||!group||query)?'<span class="subtitle">'+series[d.s-1]+'系列</span>':'' // mode==='k'||!group||query?'<span class="subtitle">'+series[d.s-1]+'系列</span>':''
 const title='<span class="title"><span>'+kinds[d.k-1]+'</span><h3>'+d.title+'</h3></span>'
 const text=photo(i,pos>5)+'<span class="itemtext">'+lead+title+'<span class="ingredients">'+d.detail+'</span></span>'
 return '<article>'+button('detail',i,text,'product')+qty(d)+price(d)+chooser(i)+'</article>'
}
function render(){
 const list=searchRows()
 $('#heading').textContent=query?'搜索结果':group?groups[mode][group-1]+(mode==='s'?'系列':'礼盒'):'全部礼盒'
 $('#hits').textContent=list.length+' 款'
 $('#posters span').textContent=!group||query?'全系列总览':'查看对比图'
 $('#hint').hidden=!!(query||budget||sort!=='base');$('#reset').hidden=!$('#hint').hidden
 $('#list').innerHTML=list.length?list.slice(0,limit).map(row).join(''):'<div class="empty"><p>没有符合条件的礼盒，试试其他食材或预算。</p>'+button('reset',0,'清除筛选')+'</div>'
 $('#more').innerHTML=list.length>limit?button('more',0,'查看更多礼盒 · 还有 '+(list.length-limit)+' 款 '+svg('down')):''
}
function change(m,g){
 close();mode=m;group=g;query='';$('#q').value='';limit=24;renderNav();render();saveView(true);toList()
}
function reset(){
 budget=0;sort='base';query='';limit=24;$('#q').value='';$('#budget').value=0;$('#sortby').value=sort;renderNav();render();saveView();toList()
}
function open(title,type,html){
 currentView=type;$('#dialogtitle').textContent=title
 $modal.dataset.view=type;content.innerHTML=html
 if(!$modal.open)$modal.showModal()
 content.scrollTop=0;content.scrollLeft=0
}
function close(){if($modal.open)$modal.close()}
$modal.addEventListener('close',()=>{if($modal.open)return;currentView='';active=-1;$('#toast').textContent='';document.body.append($('#toast'));content.replaceChildren()})
$modal.addEventListener('click',e=>{
 const r=$modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
})
function selectGroup(){
 open(pageName[mode],'groups','<div class="groups">'+['全部礼盒',...groups[mode]].map((s,i)=>button('group',i,s+'<span>'+(i?mapOf[mode+i+'-0'].list.length:items.length)+' 款</span>',i===group?'active':'')).join('')+'</div>')
}
function poster(prefix,focus=-1,page=-1){
 let ls=maps.filter(m=>m.id.startsWith(prefix+'-')).sort((a,b)=>(+a.id.split('-')[1]||99)-(+b.id.split('-')[1]||99))
 if(ls.length>1)ls=ls.filter(m=>!m.id.endsWith('-0'))
 const list=ls.find(m=>page>=0?m.id===prefix+'-'+page:m.list.includes(focus))||ls[0]
 const label=prefix==='s0'?'全系列选购图':groups[prefix[0]][+prefix.slice(1)-1]+(prefix[0]==='s'?'系列':'礼盒')
 const src='guides/'+list.id+'.jpg'
 const pager=ls.map(m=>{const p=+m.id.split('-')[1]
  return button('page',m.id,p?'第 '+p+' 页':ls.length>1?'完整长图':'整张图',list===m?'active':'')
 }).join('')
 const html='<div class="posterbar"><div class="pager">'+pager+'</div><div class="photoact"><a target="_blank" rel="noopener" href="'+src+'">查看原图</a><a download="悦姐的滋补桌-'+label+'-'+list.id+'.jpg" href="'+src+'">保存图片</a></div></div><div class="posterhint">手机上也可以长按图片保存</div><img class="posterimg" alt="'+label+'" src="'+src+'" width="1080" height="'+(350+list.list.length*166)+'">'
 open(label,'poster',html);const el=content.querySelector('.pager .active');if(el)el.parentElement.scrollLeft=el.offsetLeft-45
}
function detail(i){
 active=i;const d=items[i]
 const block='<div class="detail-top"><a target="_blank" href="photos/'+i+'.jpg"><img alt="礼盒展示" src="photos/'+i+'.jpg"></a>'+'<div class="detail-info"><div class="subtitle">'+d.no+' · '+kinds[d.k-1]+'礼盒</div><h3>'+d.title+'</h3>'+qty(d)+price(d)+'</div></div>'
 const recipe='<div class="recipe"><h3>'+(d.k===1?'礼盒介绍':'礼盒搭配')+'</h3><p>'+d.detail+'</p>'+(d.ref?'<small>分量参考相近规格，具体以实物包装为准。</small>':'')+'</div>'
 open(series[d.s-1]+'系列','detail',block+recipe+'<div class="pickbar">'+button('same',i,'查看同系列')+button('individual',i,'看对比图')+button('pick',i,selected.includes(i)?'移出对比':'加入对比','action')+'</div>')
}
function drawTray(){
 const tray=$('#tray');tray.hidden=!selected.length
 tray.innerHTML='<div class="trayitems">'+selected.map(i=>button('pick',i,photo(i,false)+svg('close'),'','aria-label="移出 '+caps(i)+'"')).join('')+'</div>'+button('clear',0,'清空','clear')+button('compare',0,selected.length>1?'对比 '+selected.length+' 款':'再选一款','go',selected.length<2?'disabled':'')
 document.body.classList.toggle('hastray',!!selected.length)
 $$('.pick').forEach(b=>{const i=+b.dataset.id,on=selected.includes(i)
 b.innerHTML=svg(on?'check':'add');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'移出对比':'加入对比')+' '+caps(i))})
}
function pick(i){
 if(selected.includes(i))selected=selected.filter(n=>n!==i)
 else if(selected.length<4)selected.push(i)
 else{toast('最多对比 4 款，先移出一款再添加');return}
 drawTray()
 if(currentView==='compare'){if(selected.length>1)compare();else close()}
 else if(currentView==='detail')close()
}
function compare(){
 const cards=selected.map(i=>{const d=items[i]
 return '<div>'+photo(i,false)+'<span class="subtitle">'+d.no+' · '+series[d.s-1]+' · '+kinds[d.k-1]+'</span><h3>'+d.title+'</h3>'+price(d)+qty(d)+'<p>'+d.detail+'</p>'+button('pick',i,'移出对比')+'</div>'
 }).join('')
 open('礼盒对比 · '+selected.length+' 款','compare','<div class="compare" style="--n:'+selected.length+'">'+cards+'</div>')
}
function share(){
 open('分享选购指南','share','<div class="sharebox"><img alt="扫码打开选购指南" src="media/qr.svg"><p>扫码浏览全部礼盒，或复制当前选购页链接</p><input id="url" readonly aria-label="当前选购页网址">'+button('copy',0,'复制当前链接')+'</div>');$('#url').value=urlHere()
}
async function copy(){
 const ip=$('#url')
 try{await navigator.clipboard.writeText(ip.value);toast('链接已复制')}
 catch{ip.focus();ip.select();toast(document.execCommand('copy')?'链接已复制':'请长按复制上方链接')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b)return
 const id=b.dataset.id,i=+id
 switch(b.dataset.act){
 case 'mode':if(id!==mode||query)change(id,id==='s'?0:1);break
 case 'group':change(mode,i);break
 case 'groups':selectGroup();break
 case 'share':share();break
 case 'copy':copy();break
 case 'top':scrollTo(0,0);break
 case 'poster':poster(!group||query?'s0':mode+group);break
 case 'overview':poster('s0');break
 case 'page':{const [p,n]=id.split('-');poster(p,-1,+n);break}
 case 'detail':detail(i);break
 case 'individual':poster('s'+items[i].s,i);break
 case 'same':change('s',items[i].s);break
 case 'pick':pick(i);break
 case 'compare':compare();break
 case 'clear':selected=[];drawTray();break
 case 'close':close();break
 case 'reset':reset();break
 case 'more':limit+=24;render();break
 }
})
$('#q').addEventListener('input',e=>{query=e.target.value.trim().slice(0,60);limit=24;renderNav();render();saveView();toList()})
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()})
$('#budget').onchange=e=>{budget=+e.target.value;limit=24;render();saveView();toList()}
$('#sortby').onchange=e=>{sort=e.target.value;limit=24;render();saveView();toList()}
window.addEventListener('popstate',()=>{close();loadState()})
window.addEventListener('scroll',()=>$('#top').hidden=scrollY<500,{passive:true})
loadState()
})();
