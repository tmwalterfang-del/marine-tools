// Composites an 8-bit RGBA PNG onto a solid background and writes an opaque RGB PNG.
// App Store Connect rejects an app icon with an alpha channel, while the shared icon has a transparent background.
import fs from 'node:fs';
import zlib from 'node:zlib';

const crcTable=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(buf){let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type,'ascii'),data]);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(td));return Buffer.concat([len,td,crc])}

export function flattenPng(file,background='#061c2f'){
 const b=fs.readFileSync(file);
 if(b.toString('hex',0,8)!=='89504e470d0a1a0a')throw new Error(file+': not a PNG');
 let o=8,ihdr;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o),type=b.toString('ascii',o+4,o+8),data=b.subarray(o+8,o+8+len);if(type==='IHDR')ihdr=data;if(type==='IDAT')idat.push(data);o+=12+len}
 const w=ihdr.readUInt32BE(0),h=ihdr.readUInt32BE(4),depth=ihdr[8],colour=ihdr[9],interlace=ihdr[12];
 if(colour===2&&depth===8)return false; // already opaque RGB
 if(colour!==6||depth!==8||interlace)throw new Error(file+': expected non-interlaced 8-bit RGBA, got colour type '+colour+', depth '+depth);
 const raw=zlib.inflateSync(Buffer.concat(idat)),stride=w*4,px=Buffer.alloc(h*stride);
 for(let y=0;y<h;y++){
  const filter=raw[y*(stride+1)],line=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1));
  for(let x=0;x<stride;x++){
   const a=x>=4?px[y*stride+x-4]:0,up=y?px[(y-1)*stride+x]:0,c=y&&x>=4?px[(y-1)*stride+x-4]:0;let v=line[x];
   if(filter===1)v+=a;else if(filter===2)v+=up;else if(filter===3)v+=(a+up)>>1;
   else if(filter===4){const p=a+up-c,pa=Math.abs(p-a),pb=Math.abs(p-up),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?up:c}
   px[y*stride+x]=v&255;
  }
 }
 const bg=[1,3,5].map(i=>parseInt(background.slice(i,i+2),16));
 const out=Buffer.alloc(h*(w*3+1));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const s=(y*w+x)*4,alpha=px[s+3]/255,d=y*(w*3+1)+1+x*3;
  for(let k=0;k<3;k++)out[d+k]=Math.round(px[s+k]*alpha+bg[k]*(1-alpha));
 }
 const header=Buffer.from(ihdr);header[9]=2;
 fs.writeFileSync(file,Buffer.concat([b.subarray(0,8),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(out,{level:9})),chunk('IEND',Buffer.alloc(0))]));
 return true;
}

if(import.meta.url===`file://${process.argv[1]?.replace(/\\/g,'/').replace(/^(?=[A-Za-z]:)/,'/')}`){
 for(const f of process.argv.slice(2))console.log(f,flattenPng(f)?'flattened':'already opaque');
}
