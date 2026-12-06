const $=id=>document.getElementById(id);
const ed=$('editor'), view=$('viewer'), title=$('title'), menu=$('menu');
const KEY='mdnote.v1';
const sample=`# MD 노트 사용법

위의 **보기** 단추를 누르면 결과 화면이 나옵니다.

## 서식
글을 선택한 뒤 아래 단추를 누르세요.

- **굵게**, *기울임*, <u>밑줄</u>, ~~취소선~~
- <span style="color:#d32f2f">빨간 글자</span>와 <mark style="background:#fff59d">노란 형광펜</mark>

> 태초에 말씀이 계시니라 (요 1:1)
`;
const newDoc=(t='',b='')=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),title:t,body:b,time:Date.now()});
let data;
try{data=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!data||!data.docs||!data.docs.length){const d=newDoc('사용법',sample);data={docs:[d],cur:d.id,size:17}}
const cur=()=>data.docs.find(d=>d.id===data.cur)||data.docs[0];
let warned=false;
function store(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){if(!warned){warned=true;alert('저장 공간 문제로 자동 저장이 안 됩니다. .md 저장으로 보관하세요.')}}}
function changed(){const d=cur();d.title=title.value;d.body=ed.value;d.time=Date.now();store();if(!ed.hidden&&!view.hidden)view.innerHTML=renderMd(d.body)}
function load(){const d=cur();data.cur=d.id;title.value=d.title;ed.value=d.body;document.documentElement.style.setProperty('--size',data.size+'px');if(!view.hidden)view.innerHTML=renderMd(d.body);ed.scrollTop=view.scrollTop=0}
ed.oninput=title.oninput=changed;

function setMode(v){
  const from=v?ed:view, ratio=from.scrollTop/Math.max(1,from.scrollHeight-from.clientHeight);
  if(v){view.innerHTML=renderMd(ed.value);ed.blur()}
  view.hidden=!v;ed.hidden=v;$('tools').hidden=v;$('palette').hidden=true;$('btnMode').textContent=v?'편집':'보기';
  const to=v?view:ed;to.scrollTop=ratio*(to.scrollHeight-to.clientHeight);
}
$('btnMode').onclick=()=>setMode(view.hidden);

// execCommand를 쓰면 되돌리기 기록이 유지된다.
function replace(a,b,text,selA,selB){
  ed.focus();ed.setSelectionRange(a,b);
  if(!document.execCommand(text?'insertText':'delete',false,text))ed.setRangeText(text,a,b,'end');
  ed.setSelectionRange(selA??a+text.length,selB??selA??a+text.length);changed();
}
function wrap(open,close){
  const a=ed.selectionStart,b=ed.selectionEnd,s=ed.value.slice(a,b);
  if(!s)return replace(a,b,open+close,a+open.length);
  if(!s.includes('\n'))return replace(a,b,open+s+close,a+open.length,a+open.length+s.length);
  // 여러 줄은 줄마다 감싸고, 제목·목록 기호는 밖에 둔다.
  const t=s.split('\n').map(l=>{const m=l.match(/^(\s*(?:#{1,6}\s+|>\s?|(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?)?)(.*)$/);return m[2].trim()?m[1]+open+m[2]+close:l}).join('\n');
  replace(a,b,t,a,a+t.length);
}
function prefix(kind){
  const v=ed.value,a=ed.selectionStart,b=ed.selectionEnd;
  const s=v.lastIndexOf('\n',a-1)+1;let e=v.indexOf('\n',b>a&&v[b-1]==='\n'?b-1:b);if(e<0)e=v.length;
  const p={h1:'# ',h2:'## ',h3:'### ',ul:'- ',ol:'1. ',check:'- [ ] ',quote:'> '}[kind];
  const strip=/^(#{1,6}\s+|>\s?|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+\.\s+)/;
  const lines=v.slice(s,e).split('\n');
  const same=l=>(l.match(strip)||[''])[0].replace(/^\d+/,'1')===p;
  const off=lines.every(same);
  const t=lines.map((l,i)=>{const body=l.replace(strip,'');return off?body:(kind==='ol'?(i+1)+'. ':p)+body}).join('\n');
  replace(s,e,t,a===b?s+t.length:s,s+t.length);
}
const block=t=>{const a=ed.selectionStart;replace(a,ed.selectionEnd,(a&&ed.value[a-1]!=='\n'?'\n':'')+'\n'+t+'\n')};

const colors={color:[['빨강','#d32f2f'],['주황','#e65100'],['초록','#2e7d32'],['파랑','#1565c0'],['보라','#7b1fa2'],['갈색','#795548'],['회색','#757575']],
  mark:[['노랑','#fff59d'],['연두','#c5e1a5'],['하늘','#b3e5fc'],['분홍','#f8bbd0'],['살구','#ffcc80']]};
let range=[0,0],open='';
function applyColor(type,c){
  ed.setSelectionRange(...range);
  type==='color'?wrap(`<span style="color:${c}">`,'</span>'):wrap(`<mark style="background:${c}">`,'</mark>');
  $('palette').hidden=true;
}
function clearColor(){
  let [a,b]=range;if(a===b){a=0;b=ed.value.length;if(!confirm('선택한 글이 없습니다. 문서 전체의 색을 지울까요?'))return}
  // 선택 영역 바로 바깥의 색 태그도 함께 포함한다.
  const before=ed.value.slice(0,a).match(/<(span|mark) style="[^"]*">$/);
  if(before&&ed.value.slice(b).startsWith('</'+before[1]+'>')){a-=before[0].length;b+=before[1].length+3}
  const t=ed.value.slice(a,b).replace(/<(span|mark) style="[^"]*">|<\/(span|mark)>/g,'');
  replace(a,b,t,a,a+t.length);$('palette').hidden=true;
}
function showPalette(type){
  const p=$('palette');if(!p.hidden&&open===type){p.hidden=true;return}
  open=type;p.innerHTML='';p.hidden=false;
  const add=(label,fn,css)=>{const x=document.createElement('button');x.textContent=label;x.style.cssText=css||'';x.onclick=()=>{range=[ed.selectionStart,ed.selectionEnd];fn()};p.append(x)};
  for(const[n,c]of [...colors[type],...custom(type)])add(n,()=>applyColor(type,c),`background:${c};color:${textOn(c)}`);
  const pick=document.createElement('input');pick.type='color';pick.value=colors[type][0][1];pick.hidden=true;
  pick.onchange=()=>applyColor(type,pick.value);p.append(pick);
  add('＋ 색 추가',()=>{p.hidden=true;$('colorType').value=type;openSettings();$('colorName').scrollIntoView()});
  add('직접 선택',()=>pick.click());add('색 지우기',clearColor);
}
// 단추를 눌러도 선택 영역과 키보드가 유지되게 한다.
$('tools').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('tools').querySelector('.bar').onclick=e=>{
  const x=e.target.closest('button');if(!x)return;const k=x.dataset.a;
  if(k==='color'||k==='mark')return showPalette(k);
  const w={bold:['**','**'],italic:['*','*'],under:['<u>','</u>'],strike:['~~','~~']}[k];
  if(w)return wrap(...w);
  if(k==='undo'||k==='redo'){ed.focus();document.execCommand(k);return changed()}
  if(k==='hr')return block('---\n');
  if(k==='table')return block('| 항목 | 내용 |\n|---|---|\n|  |  |\n');
  if(k==='link'){const a=ed.selectionStart,b=ed.selectionEnd,t=ed.value.slice(a,b)||'링크 이름',u=prompt('주소','https://');if(u)replace(a,b,`[${t}](${u})`);return}
  prefix(k);
};

function list(){
  const u=$('docs');u.innerHTML='';
  for(const d of [...data.docs].sort((a,b)=>b.time-a.time)){
    const li=document.createElement('li'),n=document.createElement('button'),x=document.createElement('button');
    n.className='name'+(d.id===data.cur?' on':'');n.textContent=d.title||d.body.split('\n')[0].replace(/^#+\s*/,'')||'(제목 없음)';
    n.onclick=()=>{data.cur=d.id;store();load();menu.close()};
    x.textContent='삭제';x.onclick=()=>{if(!confirm(`"${n.textContent}" 문서를 삭제할까요?`))return;data.docs=data.docs.filter(q=>q!==d);if(!data.docs.length)data.docs=[newDoc()];if(data.cur===d.id)data.cur=data.docs[0].id;store();load();list()};
    li.append(n,x);u.append(li);
  }
}
function add(d){data.docs.push(d);data.cur=d.id;store();load();menu.close()}
const fileName=()=>(title.value.trim()||'문서').replace(/[\\/:*?"<>|]/g,'_')+'.md';
$('btnList').onclick=()=>{list();menu.showModal()};
$('btnClose').onclick=()=>menu.close();
$('btnNew').onclick=()=>{add(newDoc());setSplit(split);title.focus()};
$('btnOpen').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;add(newDoc(f.name.replace(/\.(md|markdown|txt)$/i,''),await f.text()));if(!(split&&wide.matches))setMode(true);e.target.value=''};
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ed.value],{type:'text/markdown'}));a.download=fileName();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

// 저장 폴더: 폴더 핸들은 IndexedDB에 보관한다.
let folder=null;
const canPick=!!window.showDirectoryPicker;
function idb(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('mdnote',1);
  o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>{o.result.close();ok(r.result)};t.onabort=()=>{o.result.close();no(t.error)}}})}
function showFolder(){
  $('folderName').textContent=folder?'📁 '+folder.name:'지정 안 됨 (다운로드 폴더에 저장)';
  $('btnFolder').disabled=!canPick;$('btnFolderOff').disabled=!folder;
  $('folderHelp').textContent=canPick?'지정하면 ".md 저장"이 이 폴더에 바로 저장합니다. 다운로드 폴더 자체는 선택이 막힐 수 있으니, 그 안이나 Documents에 새 폴더를 만들어 선택하세요.':'이 브라우저는 폴더 지정을 지원하지 않습니다. 크롬을 최신 버전으로 업데이트해 보세요.';
}
if(canPick)idb('readonly',s=>s.get('folder')).then(h=>{folder=h||null;showFolder()}).catch(()=>{});
function openSettings(){ed.blur();showFolder();showColors();$('settings').showModal()}
$('btnSettings').onclick=()=>{menu.close();openSettings()};
$('btnSettingsClose').onclick=()=>$('settings').close();
$('btnFolder').onclick=async()=>{
  try{folder=await showDirectoryPicker({mode:'readwrite'})}catch(e){if(e.name!=='AbortError')alert('폴더를 지정하지 못했습니다: '+e.message);return}
  data.docs.forEach(d=>delete d.file);store();showFolder();
  try{await idb('readwrite',s=>s.put(folder,'folder'))}catch(e){alert('이번 실행 동안만 이 폴더를 사용합니다.')}
};
$('btnFolderOff').onclick=async()=>{folder=null;showFolder();try{await idb('readwrite',s=>s.delete('folder'))}catch(e){}};
function toast(t){const x=document.createElement('div');x.className='toast';x.textContent=t;(menu.open?menu:document.body).append(x);setTimeout(()=>x.remove(),2500)}
async function save(){
  if(!folder){download();return}
  const d=cur(),name=fileName(),text=ed.value;
  try{
    const o={mode:'readwrite'};
    if(await folder.queryPermission(o)!=='granted'&&await folder.requestPermission(o)!=='granted')return alert('폴더 쓰기를 허용해야 저장할 수 있습니다.');
    if(d.file!==name){
      let exists=true;try{await folder.getFileHandle(name)}catch(e){if(e.name!=='NotFoundError')throw e;exists=false}
      if(exists&&!confirm(`"${name}" 파일이 이미 있습니다. 덮어쓸까요?`))return;
    }
    const w=await(await folder.getFileHandle(name,{create:true})).createWritable();
    await w.write(text);await w.close();
    d.file=name;store();toast(`${folder.name} 폴더에 저장했습니다`);
  }catch(e){alert('저장하지 못했습니다. 환경설정에서 폴더를 다시 지정해 주세요.\n'+e.message)}
}
$('btnSave').onclick=save;
$('btnShare').onclick=async()=>{
  try{
    const f=new File([ed.value],fileName().replace(/\.md$/,'.txt'),{type:'text/plain'});
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:title.value});
    else if(navigator.share)await navigator.share({title:title.value,text:ed.value});
    else{await navigator.clipboard.writeText(ed.value);alert('내용을 복사했습니다.')}
  }catch(e){if(e.name!=='AbortError')alert('공유하지 못했습니다. .md 저장을 사용하세요.')}
};
const resize=n=>{data.size=Math.min(30,Math.max(13,data.size+n));document.documentElement.style.setProperty('--size',data.size+'px');store()};
$('btnSmall').onclick=()=>resize(-1);$('btnBig').onclick=()=>resize(1);
let prompter;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompter=e;$('btnInstall').hidden=false});
$('btnInstall').onclick=()=>{prompter.prompt();$('btnInstall').hidden=true};
load();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
navigator.storage&&navigator.storage.persist&&navigator.storage.persist();

// 내 색상
function custom(type){data.custom||={color:[],mark:[]};return data.custom[type]}
function textOn(c){const n=parseInt(c.slice(1),16);return(n>>16)*.299+(n>>8&255)*.587+(n&255)*.114>150?'#222':'#fff'}
function showColors(){
  const u=$('myColors');u.innerHTML='';
  for(const type of ['color','mark'])for(const item of custom(type)){
    const li=document.createElement('li'),s=document.createElement('span'),x=document.createElement('button');
    s.textContent=(type==='color'?'글자색 · ':'형광펜 · ')+item[0];s.style.cssText=`background:${item[1]};color:${textOn(item[1])}`;
    x.textContent='삭제';x.onclick=()=>{custom(type).splice(custom(type).indexOf(item),1);store();showColors()};
    li.append(s,x);u.append(li);
  }
}
$('btnAddColor').onclick=()=>{
  const type=$('colorType').value,list=custom(type),c=$('colorValue').value;
  list.push([$('colorName').value.trim()||'내 색 '+(list.length+1),c]);store();showColors();$('colorName').value='';
};

// PC: 나란히 보기, 단축키, 파일 끌어다 놓기
const wide=matchMedia('(min-width:900px)');
let split=false;
function setSplit(on){
  setMode(false);split=on;const s=on&&wide.matches;
  view.hidden=!s;if(s)view.innerHTML=renderMd(ed.value);
  $('btnMode').hidden=s;$('btnSplit').textContent=s?'나란히 끄기':'나란히';
}
$('btnSplit').onclick=()=>{setSplit(!split);data.split=split;store()};
wide.onchange=()=>setSplit(!!data.split);
setSplit(!!data.split);
ed.addEventListener('scroll',()=>{if(!view.hidden&&!ed.hidden)view.scrollTop=ed.scrollTop/Math.max(1,ed.scrollHeight-ed.clientHeight)*(view.scrollHeight-view.clientHeight)});
addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing&&e.code!=='KeyS')return;
  const k=e.code;
  if(k==='KeyS'){e.preventDefault();if(!$('settings').open)save();return}
  if(menu.open||$('settings').open)return;
  if(k==='KeyO'){e.preventDefault();$('file').click()}
  else if(k==='KeyE'){e.preventDefault();if(!(split&&wide.matches))setMode(view.hidden)}
  else if(document.activeElement===ed){
    const w={KeyB:['**','**'],KeyI:['*','*'],KeyU:['<u>','</u>']}[k];
    if(w){e.preventDefault();wrap(...w)}
  }
});
addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
addEventListener('drop',async e=>{
  const files=[...e.dataTransfer.files];if(!files.length)return;e.preventDefault();
  for(const f of files)if(/\.(md|markdown|txt)$/i.test(f.name))add(newDoc(f.name.replace(/\.(md|markdown|txt)$/i,''),await f.text()));
});
