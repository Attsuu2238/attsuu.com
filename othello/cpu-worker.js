// CPU search runs in a Web Worker. Evaluation is always from the side-to-move perspective.
const D=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
let deadline=0,nodes=0;
const opp=p=>p==="B"?"W":"B";
function moves(b,p){const n=b.length,out=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(b[r][c]!==".")continue;const f=[];for(const [dr,dc] of D){let x=r+dr,y=c+dc,line=[];while(b[x]?.[y]===opp(p)){line.push([x,y]);x+=dr;y+=dc}if(line.length&&b[x]?.[y]===p)f.push(...line)}if(f.length)out.push({r,c,f})}return out}
function put(b,m,p){const z=b.map(row=>row.slice());z[m.r][m.c]=p;for(const [r,c] of m.f)z[r][c]=p;return z}
function evaluate(b,p){const n=b.length,o=opp(p),empty=[];let mine=0,theirs=0,corners=0,edges=0,frontierMine=0,frontierTheirs=0;
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){const v=b[r][c];if(v==="."){empty.push([r,c]);continue}let nearEmpty=false;for(const [dr,dc] of D){if(b[r+dr]?.[c+dc]==="."){nearEmpty=true;break}}if(v===p){mine++;if(nearEmpty)frontierMine++}else{theirs++;if(nearEmpty)frontierTheirs++}if((r===0||r===n-1||c===0||c===n-1)&&v===p)edges++;}
 const cornerCells=[[0,0],[0,n-1],[n-1,0],[n-1,n-1]];
 for(const [r,c] of cornerCells){if(b[r][c]===p)corners+=1;else if(b[r][c]===o)corners-=1}
 let cornerRisk=0;
 const adjacent=[[[0,1],[1,0],[1,1]],[[0,n-2],[1,n-1],[1,n-2]],[[n-2,0],[n-1,1],[n-2,1]],[[n-2,n-1],[n-1,n-2],[n-2,n-2]]];
 for(let i=0;i<4;i++){const [cr,cc]=cornerCells[i];if(b[cr][cc]==="."){for(const [r,c] of adjacent[i]){if(b[r][c]===p)cornerRisk-=1;else if(b[r][c]===o)cornerRisk+=1}}}
 const mobility=moves(b,p).length-moves(b,o).length;
 const discDiff=mine-theirs,frontier=frontierTheirs-frontierMine;
 const occupied=n*n-empty.length,phase=occupied/(n*n);
 const discWeight=phase<0.7?0.15:phase<0.9?1.2:4.5;
 return corners*150+mobility*(phase<0.75?8:4)+edges*2+cornerRisk*24+frontier*2+discDiff*discWeight;
}
function check(){if((++nodes&127)===0&&performance.now()>deadline)throw new Error("timeout")}
function search(b,p,depth,alpha,beta){check();let ms=moves(b,p);if(depth===0)return evaluate(b,p);if(!ms.length){const other=moves(b,opp(p));if(!other.length){const e=evaluate(b,p);return e+(e>0?10000:e<0?-10000:0)}return -search(b,opp(p),depth-1,-beta,-alpha)}
 ms.sort((a,z)=>moveOrder(z,b)-moveOrder(a,b));let best=-Infinity;for(const m of ms){const v=-search(put(b,m,p),opp(p),depth-1,-beta,-alpha);if(v>best)best=v;if(v>alpha)alpha=v;if(alpha>=beta)break}return best}
function moveOrder(m,b){const n=b.length;if((m.r===0||m.r===n-1)&&(m.c===0||m.c===n-1))return 10000;const corners=[[[0,0],[0,1],[1,0],[1,1]],[[0,n-1],[0,n-2],[1,n-1],[1,n-2]],[[n-1,0],[n-2,0],[n-1,1],[n-2,1]],[[n-1,n-1],[n-2,n-1],[n-1,n-2],[n-2,n-2]]];let s=0;for(const [corner,x,y,z] of corners){if(b[corner[0]][corner[1]]==="."){if(m.r===x[0]&&m.c===x[1]||m.r===y[0]&&m.c===y[1])s-=500;if(m.r===z[0]&&m.c===z[1])s-=250}}if(m.r===0||m.r===n-1||m.c===0||m.c===n-1)s+=20;return s+m.f.length*.01}
onmessage=e=>{const {board,color,level,size,budget}=e.data;deadline=performance.now()+Math.max(100,budget-80);nodes=0;let ms=moves(board,color);if(!ms.length){postMessage({move:null});return}if(level===0&&size!==18){postMessage({move:ms[Math.floor(Math.random()*ms.length)]});return}
 ms.sort((a,b)=>moveOrder(b,board)-moveOrder(a,board));if(size===18){ms=ms.slice(0,Math.min(14,ms.length))}
 const maxDepth=size===6?(level===1?5:9):size===12?(level===1?2:level===2?4:level===3?5:7):3;
 let best=ms[0];try{for(let d=1;d<=maxDepth;d++){let current=best,currentScore=-Infinity;for(const m of ms){const v=-search(put(board,m,color),opp(color),d-1,-Infinity,Infinity);if(v>currentScore){currentScore=v;current=m}}best=current;if(performance.now()>deadline)break}}catch(_){ }
 postMessage({move:{r:best.r,c:best.c}})
};
