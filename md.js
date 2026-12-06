// 작은 마크다운 변환기. 원문의 HTML은 모두 막고, 색상 태그와 밑줄만 허용한다.
function renderMd(src){
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const color='(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)';
  function inline(s){
    const keep=[], hold=h=>'\u0001'+(keep.push(h)-1)+'\u0001';
    s=s.replace(/`([^`]+)`/g,(m,c)=>hold('<code>'+esc(c)+'</code>'));
    s=esc(s);
    s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,t,u)=>hold('<a href="'+u+'" target="_blank" rel="noopener">')+t+hold('</a>'));
    s=s.replace(new RegExp('&lt;span style=&quot;color:\\s*'+color+';?&quot;&gt;','g'),'<span style="color:$1">')
       .replace(new RegExp('&lt;mark style=&quot;background:\\s*'+color+';?&quot;&gt;','g'),'<mark style="background:$1">')
       .replace(/&lt;(\/?(span|mark|u))&gt;/g,'<$1>').replace(/&lt;br\s*\/?&gt;/g,'<br>');
    s=s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>').replace(/~~(.+?)~~/g,'<del>$1</del>');
    return s.replace(/\u0001(\d+)\u0001/g,(m,i)=>keep[i]);
  }
  const L=src.replace(/\r/g,'').split('\n'), out=[];
  const item=/^(\s*)([-*+]|\d+\.)\s+(.*)$/;
  const special=l=>/^(#{1,6}\s|>|```|\s*([-*+]|\d+\.)\s|\s*(-{3,}|\*{3,})\s*$|\|)/.test(l);
  const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(c=>inline(c.trim()));
  let i=0,m;
  while(i<L.length){
    const l=L[i];
    if(!l.trim()){i++;continue}
    if(l.startsWith('```')){const b=[];i++;while(i<L.length&&!L[i].startsWith('```'))b.push(L[i++]);i++;out.push('<pre><code>'+esc(b.join('\n'))+'</code></pre>');continue}
    if(m=l.match(/^(#{1,6})\s+(.*)$/)){out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);i++;continue}
    if(/^\s*(-{3,}|\*{3,})\s*$/.test(l)){out.push('<hr>');i++;continue}
    if(l.startsWith('>')){const b=[];while(i<L.length&&L[i].startsWith('>'))b.push(L[i++].replace(/^>\s?/,''));out.push('<blockquote>'+renderMd(b.join('\n'))+'</blockquote>');continue}
    if(l.startsWith('|')&&/^\|?[\s:|-]+\|[\s:|-]*$/.test(L[i+1]||'')){
      let h='<table><tr>'+cells(l).map(c=>'<th>'+c+'</th>').join('')+'</tr>';i+=2;
      while(i<L.length&&L[i].startsWith('|'))h+='<tr>'+cells(L[i++]).map(c=>'<td>'+c+'</td>').join('')+'</tr>';
      out.push(h+'</table>');continue}
    if(item.test(l)){
      const stack=[];let h='';
      while(i<L.length&&(m=L[i].match(item))){
        const d=m[1].length, tag=/\d/.test(m[2])?'ol':'ul';
        while(stack.length&&d<stack[stack.length-1].d)h+='</li></'+stack.pop().tag+'>';
        const top=stack[stack.length-1];
        if(!top||d>top.d){stack.push({d,tag});h+=tag==='ol'?`<ol start="${parseInt(m[2])}">`:'<ul>'}else h+='</li>';
        const t=m[3].match(/^\[( |x|X)\]\s*(.*)$/);
        h+=t?`<li class="task">${t[1]===' '?'☐':'☑'} ${inline(t[2])}`:'<li>'+inline(m[3]);
        i++}
      while(stack.length)h+='</li></'+stack.pop().tag+'>';
      out.push(h);continue}
    const p=[l];i++;while(i<L.length&&L[i].trim()&&!special(L[i]))p.push(L[i++]);
    out.push('<p>'+p.map(inline).join('<br>')+'</p>');
  }
  return out.join('\n');
}
