const cards=document.querySelector('#cards'),q=document.querySelector('#q'),count=document.querySelector('#count'),empty=document.querySelector('#empty');
let data=[],category='すべて';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){const word=q.value.trim().toLowerCase();const found=data.filter(x=>(category==='すべて'||x.category===category)&&(!word||[x.title,x.description,x.category,...(x.tags||[])].join(' ').toLowerCase().includes(word)));
cards.innerHTML=found.map(x=>`<a class="card" href="${esc(x.url)}"><span class="icon">${esc(x.icon||'✦')}</span><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p><small>${esc(x.category||'その他')}　↗</small></a>`).join('');
count.textContent=`${found.length} 件`;empty.hidden=found.length!==0}
q.addEventListener('input',render);
document.querySelector('#filters').addEventListener('click',e=>{const b=e.target.closest('button[data-cat]');if(!b)return;category=b.dataset.cat;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('active',x===b));render()});
fetch('./tools.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{data=x;render()}).catch(()=>cards.textContent='tools.jsonを読み込めませんでした。');
fetch('./notices.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(items=>{document.querySelector('#notices').innerHTML=items.map(x=>`<article class="notice"><time>${esc(x.date)}</time><h3>${esc(x.title)}</h3><p>${esc(x.content)}</p></article>`).join('')||'現在お知らせはありません。'}).catch(()=>document.querySelector('#notices').textContent='お知らせを読み込めませんでした。');
