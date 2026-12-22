'use strict';
const $=id=>document.getElementById(id);
const {PDFDocument,degrees}=PDFLib;
const paths={
 merge:'<rect x="4" y="3" width="12" height="15" rx="2"/><path d="M8 7h4M8 11h4M8 15h4M17 7h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8"/>',
 split:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.2 8.2 12 12m-12-4.4 12-12M14 10l-2 2"/>',
 remove:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 14h6"/>',
 compress:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m9 8 3 3 3-3m-6 8 3-3 3 3"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
 protect:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
 rotate:'<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>',
 about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
 shield:'<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6zM9 12l2 2 4-4"/>',
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
const tools=[
 ['merge','Unir PDF','Combina documentos y excluye páginas antes de guardar.'],
 ['split','Dividir PDF','Separa por página o por grupos; descarga los resultados en ZIP.'],
 ['remove','Eliminar páginas','Elimina las páginas indicadas y conserva las demás.'],
 ['compress','Comprimir PDF','Optimiza el documento sin reducir la resolución de las imágenes.'],
 ['image','Imagen a PDF','Convierte imágenes JPG, PNG, WebP o GIF en páginas PDF.'],
 ['protect','Proteger PDF','Añade una contraseña de apertura mediante AES-256.'],
 ['rotate','Rotar páginas','Gira todo el documento o únicamente las páginas seleccionadas.'],
 ['about','Acerca de','Información de DOCVEX.']
];
let active='merge', files=[],busy=false,downloadURL=null,installPrompt=null;
function elt(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function resetResult(){if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=null;$('result').replaceChildren()}
function report(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function lock(on){busy=on;$('select-files').disabled=on;$('back').disabled=on;document.querySelectorAll('#files button,#files input,#options input,#options select').forEach(e=>e.disabled=on||e.dataset.edge==="true");$('process').disabled=on||!files.length}
function home(){if(busy)return;resetResult();files=[];$('workspace').hidden=true;$('home').hidden=false;window.scrollTo(0,0)}
function openTool(key){
 if(key==='about'){$('about').showModal();return}
 if(busy)return;
 active=key;files=[];resetResult();const meta=tools.find(t=>t[0]===key);
 $('home').hidden=true;$('workspace').hidden=false;$('work-icon').innerHTML=icon(key);$('work-title').textContent=meta[1];$('work-desc').textContent=meta[2];
 $('file-input').accept=key==='image'?'image/png,image/jpeg,image/webp,image/gif':'.pdf,application/pdf';
 $('file-input').multiple=['merge','image'].includes(key);$('file-input').value='';
 $('drop-title').textContent=key==='image'?'Selecciona tus imágenes':key==='merge'?'Selecciona tus documentos PDF':'Selecciona un documento PDF';
 $('select-files').textContent=key==='image'?'Agregar imágenes':key==='merge'?'Agregar PDFs':'Seleccionar PDF';
 $('options').replaceChildren();configureOptions();report('');renderFiles();window.scrollTo(0,0)
}
function field(label,id,placeholder,help,type='text'){
 const l=elt('label','',label);l.htmlFor=id;$('options').append(l);
 const input=elt('input');input.id=id;input.type=type;input.placeholder=placeholder;input.autocomplete='off';input.addEventListener('input',()=>{resetResult();updateSummary()});$('options').append(input);
 if(help)$('options').append(elt('small','',help));return input
}
function configureOptions(){
 const o=$('options');o.hidden=active==='merge'||active==='image';
 if(o.hidden)return;o.append(elt('h2','','Configuración'));
 if(active==='split')field('Grupos de páginas','ranges','1-3; 4-6','Deja vacío para crear un PDF por página.');
 if(active==='remove')field('Páginas a eliminar','ranges','1, 3, 5-7','Introduce números o rangos separados por comas.');
 if(active==='rotate'){
   field('Páginas a rotar','ranges','2, 4-6','Deja vacío para rotar todo el documento.');
   const l=elt('label','','Ángulo horario');l.htmlFor='angle';o.append(l);
   const s=elt('select');s.id='angle';for(const n of [90,180,270]){const opt=elt('option','',n+'°');opt.value=n;s.append(opt)}o.append(s);
 }
 if(active==='compress')o.append(elt('small','','Compresión sin pérdida. Si el original ya está optimizado, puede no reducirse.'));
 if(active==='protect'){
    field('Contraseña de apertura','password','Escribe una contraseña','','password');
    field('Confirmar contraseña','confirm','Repite la contraseña','Guárdala en un lugar seguro; DOCVEX no puede recuperarla.','password')
 }
}
function parse(text,total){
 const set=new Set();if(!text.trim())return set;
 for(const part of text.split(',')){
   if(!part.trim())continue;
   const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
   if(!m)throw Error('Formato incorrecto. Ejemplo: 1, 3, 5-7.');
   let a=Number(m[1]),b=Number(m[2]||m[1]);[a,b]=[Math.min(a,b),Math.max(a,b)];
   if(a<1||b>total||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error('Indica páginas entre 1 y '+total+'.');
   for(let i=a;i<=b;i++)set.add(i-1);
 }
 return set;
}
function updateSummary(){
 $('process').disabled=busy||files.length===0;
 if(!files.length){$('summary').textContent='Agrega un archivo para comenzar';return}
 try{
   let txt;
   if(active==='merge'){
     const n=files.reduce((sum,f)=>sum+f.pages-parse(f.exclude,f.pages).size,0);
     txt=n+' páginas finales';if(n===0)$('process').disabled=true;
   }else if(active==='image')txt=files.length+' imágenes seleccionadas';
   else txt=files[0].pages+' páginas en el documento';
   $('summary').textContent=txt;report('');
 }catch(e){$('summary').textContent='Revisa las páginas';report(e.message,true);$('process').disabled=true}
}
function renderFiles(){
 const root=$('files');root.replaceChildren();
 files.forEach((f,i)=>{
   const row=elt('div','file-row'),badge=elt('span','file-marker',active==='image'?'IMG':'PDF');
   const d=elt('div','file-data');d.append(elt('div','file-name',f.file.name),elt('div','file-meta',active==='image'?Math.max(1,Math.round(f.file.size/1024))+' KB':f.pages+' páginas'));
   const actions=elt('div','file-actions');
   const button=(label,aria,fn,cls='mini')=>{const b=elt('button',cls,label);b.type='button';b.setAttribute('aria-label',aria);b.onclick=fn;actions.append(b);return b};
   if(['merge','image'].includes(active)){
      const arriba=button('↑','Subir '+f.file.name,()=>move(i,-1));arriba.disabled=i===0;arriba.dataset.edge=String(i===0);
      const abajo=button('↓','Bajar '+f.file.name,()=>move(i,1));abajo.disabled=i===files.length-1;abajo.dataset.edge=String(i===files.length-1);
   }
   button('✕','Quitar '+f.file.name,()=>{files.splice(i,1);resetResult();renderFiles()},'mini remove');
   row.append(badge,d,actions);
   if(active==='merge'){
     const wrap=elt('label','exclusion','Excluir páginas');
     const input=elt('input');input.placeholder='1, 3, 5-7';input.value=f.exclude;input.setAttribute('aria-label','Excluir páginas de '+f.file.name);
     input.oninput=()=>{f.exclude=input.value;resetResult();updateSummary()};wrap.append(input);row.append(wrap)
   }
   root.append(row)
 });
 updateSummary()
}
function move(i,delta){if(busy)return;const j=i+delta;if(j<0||j>=files.length)return;[files[i],files[j]]=[files[j],files[i]];resetResult();renderFiles()}
async function addFiles(input){
 if(busy||!input.length)return;
 lock(true);resetResult();const newFiles=[];const issues=[];const multi=['merge','image'].includes(active);
 const limit=multi?16-files.length:1;
 for(const file of Array.from(input).slice(0,Math.max(0,limit))){
    try{
      if(active==='image'){
        if(!/\.(png|jpe?g|webp|gif)$/i.test(file.name)&&!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('Formato de imagen no compatible.');
        newFiles.push({file,pages:1,exclude:''});
      }else{
        const pdf=await PDFDocument.load(await file.arrayBuffer());
        if(!pdf.getPageCount())throw Error('El documento no contiene páginas.');
        newFiles.push({file,pages:pdf.getPageCount(),exclude:''});
      }
    }catch(e){issues.push(file.name+': no se pudo abrir (PDF protegido o formato no compatible).')}
 }
 if(input.length>limit)issues.push('Límite: '+(multi?16:1)+' archivo(s).');
 if(multi)files.push(...newFiles);else if(newFiles.length)files=newFiles;
 lock(false);renderFiles();if(issues.length)report(issues.join(' '),true)
}
function pdfName(name){return name.replace(/\.[^.]+$/,'').replace(/[\x00-\x1f<>:"/\\|?*]/g,'_')||'documento'}
async function load(file){return PDFDocument.load(await file.arrayBuffer())}
async function extract(pdf,indices){
 if(!indices.length)throw Error('El PDF final no puede estar vacío.');
 const out=await PDFDocument.create();for(const p of await out.copyPages(pdf,indices))out.addPage(p);return out.save()
}
function qpdf(bytes,args){
 return new Promise((resolve,reject)=>{
   const w=new Worker('./qpdf-worker.js',{type:'module'});
   const timer=setTimeout(()=>{w.terminate();reject(Error('Se agotó el tiempo de procesamiento.'))},180000);
   function close(){clearTimeout(timer);w.terminate()}
   w.onmessage=e=>{close();if(e.data.error)reject(Error(e.data.error));else resolve(new Uint8Array(e.data.result))};
   w.onerror=()=>{close();reject(Error('No se pudo iniciar el motor PDF local.'))};
   w.postMessage({bytes,args},[bytes])
 })
}
async function embedImage(out,file){
 const bytes=await file.arrayBuffer();
 if(/\.png$/i.test(file.name)||file.type==='image/png')return out.embedPng(bytes);
 if(/\.jpe?g$/i.test(file.name)||file.type==='image/jpeg')return out.embedJpg(bytes);
 const url=URL.createObjectURL(file);
 try{
   const img=new Image();img.src=url;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
   const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('No se pudo convertir la imagen.');
   return out.embedPng(await blob.arrayBuffer());
 }finally{URL.revokeObjectURL(url)}
}
function output(bytes,name,mime='application/pdf',message='Archivo listo'){
 resetResult();downloadURL=URL.createObjectURL(new Blob([bytes],{type:mime}));
 const a=elt('a','','Descargar');a.href=downloadURL;a.download=name;const block=elt('div','result-link');
 block.append(elt('span','',name),a);$('result').append(block);report(message);
}
async function process(){
 if(busy||!files.length)return;resetResult();lock(true);report('Procesando en tu dispositivo…');
 try{
 const first=files[0],base=pdfName(first.file.name);
 if(active==='merge'){
   const out=await PDFDocument.create();
   for(const f of files){const p=await load(f.file);const exclude=parse(f.exclude,p.getPageCount());const indices=p.getPageIndices().filter(i=>!exclude.has(i));for(const page of await out.copyPages(p,indices))out.addPage(page)}
   if(!out.getPageCount())throw Error('No quedan páginas.');
   output(await out.save(),'DOCVEX-unido.pdf');
 }else if(active==='image'){
   const out=await PDFDocument.create();
   for(const f of files){const img=await embedImage(out,f.file);const [w,h]=img.width>img.height?[792,612]:[612,792];const scale=Math.min((w-48)/img.width,(h-48)/img.height),iw=img.width*scale,ih=img.height*scale;const page=out.addPage([w,h]);page.drawImage(img,{x:(w-iw)/2,y:(h-ih)/2,width:iw,height:ih})}
   output(await out.save(),'DOCVEX-imagenes.pdf')
 }else if(active==='protect'){
   const pwd=$('password').value;if(!pwd||pwd!==$('confirm').value)throw Error('Escribe y confirma la misma contraseña.');
   if(new TextEncoder().encode(pwd).length>127||pwd.includes('\0'))throw Error('Contraseña demasiado larga o no válida.');
   const bytes=await qpdf(await first.file.arrayBuffer(),['--encrypt',pwd,pwd,'256','--','input.pdf','output.pdf']);
   output(bytes,base+'-protegido.pdf');$('password').value='';$('confirm').value=''
 }else if(active==='compress'){
   const n=first.file.size;
   let bytes=await qpdf(await first.file.arrayBuffer(),['--stream-data=compress','--recompress-flate','--compression-level=9','--object-streams=generate','input.pdf','output.pdf']);
   if(bytes.length>=n)bytes=new Uint8Array(await first.file.arrayBuffer());
   output(bytes,base+'-comprimido.pdf','application/pdf',bytes.length<n?'Reducción: '+(100*(n-bytes.length)/n).toFixed(1)+'%':'Sin reducción: se conserva el original.')
 }else{
   const p=await load(first.file),n=p.getPageCount(),text=$('ranges').value;
   if(active==='split'){
     const groups=text.trim()?text.split(';').map(g=>[...parse(g,n)].sort((a,b)=>a-b)):p.getPageIndices().map(i=>[i]);
     if(groups.some(g=>!g.length))throw Error('Cada grupo debe contener páginas.');
     const entries={};
     for(let i=0;i<groups.length;i++)entries[base+'-parte-'+String(i+1).padStart(3,'0')+'.pdf']=await extract(p,groups[i]);
     output(fflate.zipSync(entries,{level:0}),base+'-partes.zip','application/zip',groups.length+' PDFs listos para descargar.');
   }else if(active==='remove'){
     const exclude=parse(text,n);if(!exclude.size)throw Error('Indica una o varias páginas a eliminar.');
     output(await extract(p,p.getPageIndices().filter(i=>!exclude.has(i))),base+'-sin-paginas.pdf')
   }else if(active==='rotate'){
     const indices=text.trim()?[...parse(text,n)]:p.getPageIndices();if(!indices.length)throw Error('Selecciona páginas.');
     const angle=Number($('angle').value);
     for(const i of indices){const page=p.getPage(i);page.setRotation(degrees((page.getRotation().angle+angle)%360))}
     output(await p.save(),base+'-rotado.pdf')
   }
 }
 }catch(e){report(e.message||'No se pudo completar la operación.',true)}
 finally{lock(false)}
}
for(const [key,title] of tools){const b=elt('button','tool-card');b.type='button';const i=elt('span','tool-icon');i.innerHTML=icon(key);b.append(i,elt('span','',title));b.addEventListener('click',()=>openTool(key));$('tools').append(b)}
$('about-top').innerHTML=icon('about');$('privacy-icon').innerHTML=icon('shield');$('upload-icon').innerHTML=icon('upload');
$('about-top').onclick=()=>$('about').showModal();$('close-about').onclick=()=>$('about').close();
$('back').onclick=home;document.querySelector('.brand').onclick=e=>{e.preventDefault();home()};
$('select-files').onclick=()=>$('file-input').click();$('file-input').onchange=e=>{const fs=Array.from(e.target.files);e.target.value='';addFiles(fs)};
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('drag')};
$('drop').ondragleave=()=>$('drop').classList.remove('drag');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');addFiles(e.dataTransfer.files)};
$('process').onclick=process;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});
$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true}};
window.addEventListener('appinstalled',()=>{$('install').hidden=true;installPrompt=null});
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
