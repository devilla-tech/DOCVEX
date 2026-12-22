import createQpdf from './qpdf.mjs';
self.onmessage=async ({data})=>{
 const log=[];
 try{
   const mod=await createQpdf({noInitialRun:true,locateFile:(name)=>new URL('./'+name,self.location.href).href,print:x=>log.push(x),printErr:x=>log.push(x)});
   mod.FS.writeFile('input.pdf',new Uint8Array(data.bytes));
   let code;
   try{code=mod.callMain(data.args)}catch(e){if(typeof e.status!=='number')throw e;code=e.status}
   if(code!==undefined && code!==0 && code!==3)throw Error('qpdf no pudo procesar el documento.');
   const out=mod.FS.readFile('output.pdf');
   const result=out.slice().buffer;
   self.postMessage({result},[result]);
 }catch(e){self.postMessage({error:'No se pudo procesar el PDF. Verifica que sea válido y no tenga contraseña.'});}
};
