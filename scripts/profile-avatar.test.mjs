import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p));
function boxes(buffer,start=0,end=buffer.length){
 const output=[];
 for(let p=start;p+8<=end;){let size=buffer.readUInt32BE(p),header=8;if(size===1){size=Number(buffer.readBigUInt64BE(p+8));header=16;}if(size===0)size=end-p;assert.ok(size>=header&&p+size<=end);output.push({type:buffer.toString('ascii',p+4,p+8),start:p+header,end:p+size});p+=size;}
 return output;
}
test('profile poster is a metadata-clean square PNG',()=>{
 const png=read('public/avatar/profile-v5.png');assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
 for(let p=8;p+12<=png.length;){const size=png.readUInt32BE(p),type=png.toString('ascii',p+4,p+8);assert.notEqual(type,'eXIf');p+=size+12;}
});
test('profile movie is a small, silent, fast-start fifteen-second MP4',()=>{
 const buffer=read('public/avatar/profile-v5-subtle.mp4'),top=boxes(buffer),moov=top.find(b=>b.type==='moov'),mdat=top.find(b=>b.type==='mdat');assert.ok(moov&&mdat&&moov.start<mdat.start);assert.ok(buffer.length<300000);
 const children=boxes(buffer,moov.start,moov.end),mvhd=children.find(b=>b.type==='mvhd');assert.ok(mvhd);assert.equal(buffer[mvhd.start],0);assert.equal(buffer.readUInt32BE(mvhd.start+16)/buffer.readUInt32BE(mvhd.start+12),15);
 const tracks=children.filter(b=>b.type==='trak');assert.equal(tracks.length,1);const mdia=boxes(buffer,tracks[0].start,tracks[0].end).find(b=>b.type==='mdia');assert.ok(mdia);const hdlr=boxes(buffer,mdia.start,mdia.end).find(b=>b.type==='hdlr');assert.ok(hdlr);assert.equal(buffer.toString('ascii',hdlr.start+8,hdlr.start+12),'vide');
});
test('both profile placements share the progressive-enhancement component',()=>{
 const component=read('src/components/global/ProfileAvatar.tsx').toString();for(const file of ['DesktopDock.tsx','MacToolbar.tsx'])assert.match(read('src/components/global/'+file).toString(),/<ProfileAvatar\s/);
 assert.match(component,/prefers-reduced-motion/);assert.match(component,/visibilitychange/);assert.match(component,/AbortError/);assert.match(component,/muted autoPlay loop playsInline/);assert.ok(existsSync(resolve(root,'public/profile-mark.svg')));
 for(const match of component.matchAll(/(?:src|src =)="(\/avatar\/[^\"]+)"/g))assert.ok(existsSync(resolve(root,'public'+match[1])));
});
test('main source synchronization cannot auto-replace the separately managed homepage',()=>{
 assert.equal(JSON.parse(read('vercel.json')).git.deploymentEnabled.main,false);
});
