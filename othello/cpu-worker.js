// CPU search runs in a Web Worker so the board remains responsive.
const D=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
let deadline=0, aborted=false, nodes=0;
function moves(b,p){let n=b.length,out=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(b[r][c]!==".")continue;let f=[];for(const [dr,dc] of D){let x=r+dr,y=c+dc,line=[];while(b[x]?.[y]===(p==="B"?"W":"B")){line.push([x,y]);x+=dr;y+=dc}if(line.length&&b[x]?.[y]===p)f.push(...line)}if(f.length)out.push({r,c,f})}return out}
function put(b,m,p){let z=b.map(x=>x.slice());z[m.r][m.c]=p;for(const [r,c] of m.f)z[r][c]=p;return z}
function opp(p){return p==="B"?"W":"B"}
function score(b,p){let n=b.length,s=0,disc=0,empty=0,corners=0,mob=0;for(let r=0;r<n;r++)for(let c=0;c<n;c++){let v=b[r][c];if(v===p)disc++;else if(v===".")empty++}let other=opp(p);mob=moves(b,p).length-moves(b,other).length;for(const [r,c] of [[0,0],[0,n-1],[n-1,0],[n-1,n-1]]){if(b[r][c]===p)corners+=1;else if(b[r][c]===other)corners-=1}let positional=0;for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(b[r][c]===p){let edge=r===0||c===0||r===n-1||c===n-1;positional+=edge?2:0}return corners*120+mob*5+positional*2+(empty<12?disc*2:disc*.15)}
function check(){if((++nodes&127)===0&&performance.now()>deadline)throw "timeout"}
function search(b,p,depth,alpha,beta,root){check();let ms=moves(b,p);if(!ms.length){let om=moves(b,opp(p));if(!om.length||depth===0)return score(b,root);return -search(b,opp(p),depth-1,-beta,-alpha,root)}if(depth===0)return score(b,root);ms.sort((a,z)=>corner(z,b.length)-corner(a,b.length));let best=-Infinity;for(const m of ms){let v=-search(put(b,m,p),opp(p),depth-1,-beta,-alpha,root);if(v>best)best=v;if(v>alpha)alpha=v;if(alpha>=beta)break}return best}
function corner(m,n){return (m.r===0||m.r===n-1)&&(m.c===0||m.c===n-1)?100:0}
onmessage=e=>{let {board,color,level,size,budget}=e.data;deadline=performance.now()+Math.max(100,budget-80);nodes=0;let ms=moves(board,color);if(!ms.length){postMessage({move:null});return}if(level===0){postMessage({move:ms[Math.floor(Math.random()*ms.length)]});return}
let best=ms[0],bestScore=-Infinity;ms.sort((a,b)=>corner(b,size)-corner(a,size));if(size===18){let scored=ms.map(m=>({m,s:score(put(board,m,color),color)})).sort((a,b)=>b.s-a.s);ms=scored.slice(0,Math.min(12,scored.length)).map(x=>x.m)}
let maxDepth=size===6?(level===1?5:9):size===12?(level===1?2:level===2?3:level===3?4:6):2;
try{for(let d=1;d<=maxDepth;d++){let current=best,currentScore=-Infinity;for(const m of ms){let s=-search(put(board,m,color),opp(color),d-1,-Infinity,Infinity,color);if(s>currentScore){currentScore=s;current=m}}best=current;bestScore=currentScore;if(performance.now()>deadline)break}}catch(_){}
postMessage({move:{r:best.r,c:best.c}})};
