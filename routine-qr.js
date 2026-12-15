"use strict";
// Local QR for short routine URLs only. Version 4-L, byte mode, a single
// 80-byte data block and 20 parity bytes, mask 0. No external image requests.
function routineMatrix(url) {
  const bytes=new TextEncoder().encode(url);
  if (bytes.length>78) return null;
  const stream=[0x40 | bytes.length>>4];
  let rest=bytes.length<<4 & 255;
  for (const byte of bytes) {stream.push(rest | byte>>4);rest=byte<<4 & 255;}
  stream.push(rest); // four terminator bits
  for (let i=0;stream.length<80;i++) stream.push(i%2?0x11:0xec);

  function times(a,b) {
    let result=0;
    for (;b;b>>=1) {
      if (b&1) result^=a;
      a=(a<<1) ^ (a&128?0x11d:0);
    }
    return result;
  }
  let generator=[1], root=1;
  for (let i=0;i<20;i++) {
    const product=[...generator,0];
    generator.forEach((v,j)=>{product[j+1]^=times(root,v);});
    generator=product;root=times(root,2);
  }
  const block=stream.concat(Array(20).fill(0));
  for (let i=0;i<80;i++) {
    const factor=block[i];
    generator.forEach((v,j)=>{block[i+j]^=times(factor,v);});
  }
  stream.push(...block.slice(80));
  const size=33, m=Array.from({length:size},()=>Array(size).fill(null));
  function target(cx,cy,r) {
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
      const d=Math.max(Math.abs(cx-x),Math.abs(cy-y));
      if (d<=r) m[y][x]=r===4?d!==4 && d!==2:d!==1;
    }
  }
  target(3,3,4);target(29,3,4);target(3,29,4);target(26,26,2);
  for (let i=8;i<size-8;i++) m[i][6]=m[6][i]=i%2===0;
  for (let i=0;i<15;i++) {
    const bit=!!(0x77c4 & (1<<i)); // masked L/0 format word
    m[i<6?i:i<8?i+1:size-15+i][8]=bit;
    m[8][i<8?size-1-i:i===8?7:14-i]=bit;
  }
  m[size-8][8]=true;
  let k=0, up=true;
  for (let col=size-1;col>0;col-=2,up=!up) {
    if (col===6) col--;
    for (let j=0;j<size;j++) {
      const y=up?size-1-j:j;
      for (const x of [col,col-1]) if (m[y][x]===null) {
        const bit=stream[k>>3]>>(7-(k&7)) & 1;
        m[y][x]=!!(bit ^ ((x+y)%2===0?1:0));
        k++;
      }
    }
  }
  return m;
}
function routineSVG(url) {
  const m=routineMatrix(url);
  if (!m) return null;
  let path="";
  m.forEach((row,y)=>row.forEach((black,x)=>{if (black) path+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";}));
  return '<svg xmlns="http://www.w3.org/2000/svg" width="410" height="410" viewBox="0 0 41 41" shape-rendering="crispEdges"><rect width="41" height="41" fill="white"/><path fill="black" d="'+path+'"/></svg>';
}
if (typeof module!=="undefined") module.exports={routineMatrix,routineSVG};
