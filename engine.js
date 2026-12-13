/* Local conversion engine. Every operation returns actual downloadable bytes. */
const vendor = name => new URL(`assets/${name}`, import.meta.url).href;
const scripts = new Map();
function loadScript(name) {
  if (!scripts.has(name)) scripts.set(name, new Promise((resolve, reject) => {
    const script = document.createElement('script'); script.src = vendor(name);
    script.onload = resolve; script.onerror = () => { scripts.delete(name); reject(Error('Could not load the conversion library. Refresh and try again.')); };
    document.head.append(script);
  }));
  return scripts.get(name);
}
let pdfjs;
async function readPdf(file) {
  pdfjs ||= await import(vendor('pdf.min.mjs'));
  pdfjs.GlobalWorkerOptions.workerSrc = vendor('pdf.worker.min.mjs');
  return pdfjs.getDocument({data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, standardFontDataUrl: vendor('standard_fonts/'), cMapUrl: vendor('cmaps/'), cMapPacked: true}).promise;
}
export const tools = {
  'Merge PDF': {accept:'.pdf', multiple:true, note:'Combine PDFs in the order shown. Files can be moved up or down.'},
  'Split PDF': {accept:'.pdf', pages:true, note:'Extract the selected page ranges into one new PDF.'},
  'Organize PDF': {accept:'.pdf', pages:true, note:'Enter pages in any order, such as 3,1,2. Repeated pages are allowed.'},
  'Rotate PDF': {accept:'.pdf', note:'Rotate all pages clockwise by 90 degrees.'},
  'Watermark': {accept:'.pdf', text:true, note:'Add your text diagonally across every page.'},
  'Page numbers': {accept:'.pdf', note:'Add page numbers to the bottom of every page.'},
  'JPG to PDF': {accept:'.jpg,.jpeg,.png', multiple:true, note:'Combine JPG and PNG images into a PDF, in the order shown.'},
  'Scan to PDF': {accept:'.jpg,.jpeg,.png', multiple:true, note:'Select photographs or scans to combine as PDF pages. No OCR or automatic edge detection.'},
  'PDF to JPG': {accept:'.pdf', note:'Render each page as a JPG. Multiple pages download together as a ZIP.'},
  'PDF to Word': {accept:'.pdf', note:'Create an editable DOCX from selectable text. Layout, pictures and tables are not preserved. Scanned PDFs need OCR first.'},
  'PDF to Excel': {accept:'.pdf', note:'Export positioned text into worksheet rows, one sheet per page. Column detection is approximate; check the resulting cells. Scanned pages need OCR.'},
  'PDF to PowerPoint': {accept:'.pdf', note:'Create a PPTX with one page image per slide. Appearance is preserved; the slide contents are not editable text.'},
  'Word to PDF': {accept:'.docx', note:'Convert DOCX text to a clean, reflowed PDF. Original layout, pictures and tables are not retained. Legacy .doc is not supported.'},
  'Excel to PDF': {accept:'.xlsx,.xls,.csv', note:'Export worksheet values as readable PDF rows. Formatting, charts and formulas without cached values are not reproduced.'},
  'PowerPoint to PDF': {accept:'.pptx', note:'Convert slide text to PDF pages. Original slide graphics, layouts and animations are not reproduced. Legacy .ppt is not supported.'},
  'HTML to PDF': {accept:'.html,.htm,.txt', note:'Convert a local HTML or text file to a reflowed text PDF. Scripts, styles and images are ignored. Web URLs are not fetched.'},
  'PDF to Markdown': {accept:'.pdf', note:'Export selectable text as Markdown with page headings. Complex layout and table structure are not reconstructed.'},
  'Compress PDF': {accept:'.pdf', quality:true, note:'Lossy image compression: pages become images, removing selectable text, links and forms. If the result is larger, you receive the original file.'},
  'Crop PDF': {accept:'.pdf', margin:true, note:'Crop the same margin from all four edges. Cropping hides content; it does not securely remove it.'},
  'Edit PDF': {accept:'.pdf', text:true, note:'Add a text annotation near the top of the first page. Existing page text is not edited.'},
  'Sign PDF': {accept:'.pdf', text:true, note:'Add a typed signature to the bottom of the last page. This is a visual mark, not a cryptographic digital signature or signing request.'},
  'Compare PDF': {accept:'.pdf', multiple:true, note:'Compare selectable text page by page between exactly two PDFs. Downloads a text report; visual-only changes are not detected.'},
  'Repair PDF': {accept:'.pdf', note:'Try to parse and rewrite a readable PDF. Severe corruption, encryption and missing content cannot be repaired.'}
};
export function pageIndices(text, count) {
  const result=[];
  for(const part of text.split(',')) {
    const m=part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if(!m) throw Error('Enter page numbers such as 1-3,5.');
    const start=Number(m[1]),end=Number(m[2]||m[1]);
    if(start<1||end>count||end<start) throw Error(`Page ranges must be between 1 and ${count}.`);
    if(result.length+end-start+1>1000) throw Error('Choose at most 1,000 output pages.');
    for(let i=start;i<=end;i++) result.push(i-1);
  }
  return result;
}
const result=(data,ext,type,note='')=>({blob:data instanceof Blob?data:new Blob([data],{type}),ext,note});
const pdfResult=(data,note)=>result(data,'pdf','application/pdf',note);
async function withPdf(file, callback) {const doc=await readPdf(file);try{return await callback(doc)}finally{await doc.destroy()}}
async function textPages(file, progress) {
  return withPdf(file,async doc=>{
    const pages=[];
    for(let i=1;i<=doc.numPages;i++) {
      progress(`Reading page ${i} of ${doc.numPages}…`);
      const page=await doc.getPage(i), content=await page.getTextContent();
      const lines=[];
      for(const item of content.items) {
        if(!('str' in item)||!item.str.trim()) continue;
        let row=lines.find(r=>Math.abs(r.y-item.transform[5])<3);
        if(!row){row={y:item.transform[5],items:[]};lines.push(row)}
        row.items.push({x:item.transform[4],text:item.str});
      }
      lines.sort((a,b)=>b.y-a.y);lines.forEach(r=>r.items.sort((a,b)=>a.x-b.x));
      pages.push(lines.map(r=>r.items));page.cleanup();
    }
    if(!pages.some(p=>p.length)) throw Error('No selectable text found. This PDF may contain scanned images. Use an OCR service first.');
    return pages;
  });
}
const pageText=page=>page.map(row=>row.map(item=>item.text).join(' ')).join('\n');
async function renderPage(doc,index,scale=1.5,quality=.85) {
  const page=await doc.getPage(index), natural=page.getViewport({scale:1});
  const safeScale=Math.min(scale,Math.sqrt(16000000/(natural.width*natural.height)));
  const viewport=page.getViewport({scale:safeScale});
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  try {await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'}).promise;
    return {url:canvas.toDataURL('image/jpeg',quality),width:natural.width,height:natural.height};
  } finally {canvas.width=canvas.height=1;page.cleanup()}
}
// Canvas text supports the user's system fonts, including Unicode scripts.
// Text-import PDFs are intentionally reflowed, rasterized documents.
async function textToPdf(sections, progress) {
  if(!sections.some(s=>s.trim())) throw Error('No readable text was found in this file.');
  const output=await PDFLib.PDFDocument.create();
  const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d');let y=95, hasContent=false;
  function fresh(){ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#222';ctx.font='24px Arial, sans-serif';y=95;hasContent=false}
  async function flush(){if(!hasContent)return;const image=await output.embedJpg(canvas.toDataURL('image/jpeg',.92));const p=output.addPage([595.28,841.89]);p.drawImage(image,{x:0,y:0,width:595.28,height:841.89});if(output.getPageCount()>300)throw Error('The text export exceeds the 300-page browser limit.');fresh()}
  fresh();
  for(let s=0;s<sections.length;s++) {
    progress(`Creating text pages (${s+1}/${sections.length})…`);
    for(const paragraph of sections[s].split(/\r?\n/)) {
      let line='';
      for(const char of paragraph) {
        if(ctx.measureText(line+char).width>1060){ctx.fillText(line,90,y);hasContent=true;y+=34;line='';if(y>1640)await flush()}
        line+=char;
      }
      if(line){ctx.fillText(line,90,y);hasContent=true}y+=34;if(y>1640)await flush();
    }
    await flush();
  }
  canvas.width=canvas.height=1;
  return pdfResult(await output.save(),'Text was reflowed into image-based pages. Original document formatting is not preserved.');
}
export async function convert(name, files, options={}, progress=()=>{}) {
  if(!tools[name])throw Error('This tool is not available in the free browser version.');
  if(!files.length)throw Error('Select a file first.');
  if(files.some(f=>f.size>50*1024*1024)||files.reduce((s,f)=>s+f.size,0)>100*1024*1024)throw Error('Use files under 50 MB each and 100 MB total.');
  if(!tools[name].multiple&&files.length!==1)throw Error('Select exactly one file for this tool.');
  const file=files[0], {PDFDocument,degrees,rgb,StandardFonts}=PDFLib;
  if(['PDF to Word','PDF to Excel','PDF to Markdown','Compare PDF'].includes(name)) {
    if(name==='Compare PDF'&&files.length!==2)throw Error('Select exactly two PDFs to compare.');
    const pages=await textPages(file,progress);
    if(name==='PDF to Markdown')return result(pages.map((p,i)=>`## Page ${i+1}\n\n${pageText(p)}`).join('\n\n'),'md','text/markdown');
    if(name==='PDF to Word') {
      await loadScript('docx.umd.js');const {Document,Paragraph,TextRun,Packer}=window.docx;
      const children=[];pages.forEach((p,i)=>{p.forEach((row,j)=>children.push(new Paragraph({pageBreakBefore:i>0&&j===0,children:[new TextRun(row.map(r=>r.text).join(' '))]})))});
      return result(await Packer.toBlob(new Document({sections:[{children}]})),'docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    }
    if(name==='PDF to Excel') {
      await loadScript('xlsx.full.min.js');const book=XLSX.utils.book_new();
      pages.forEach((p,i)=>XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(p.map(row=>row.map(r=>r.text))),`Page ${i+1}`));
      return result(XLSX.write(book,{type:'array',bookType:'xlsx'}),'xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }
    const other=await textPages(files[1],progress);let report=`TEXT COMPARISON\nFirst: ${files[0].name}\nSecond: ${files[1].name}\nVisual differences are not checked.\n`;
    for(let i=0;i<Math.max(pages.length,other.length);i++){let a=pages[i]?pageText(pages[i]):'[Missing page]',b=other[i]?pageText(other[i]):'[Missing page]';report+=`\nPAGE ${i+1}: ${a===b?'same text':'different text'}\n`;if(a!==b)report+=`FIRST\n${a}\nSECOND\n${b}\n`}
    return result(report,'txt','text/plain');
  }
  if(name==='Word to PDF') {await loadScript('mammoth.browser.js');return textToPdf([(await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value],progress)}
  if(name==='Excel to PDF') {
    await loadScript('xlsx.full.min.js');const book=XLSX.read(await file.arrayBuffer(),{type:'array'});
    return textToPdf(book.SheetNames.map(n=>n+'\n\n'+XLSX.utils.sheet_to_csv(book.Sheets[n],{FS:'  |  '})),progress);
  }
  if(name==='PowerPoint to PDF') {
    await loadScript('jszip.min.js');const zip=await JSZip.loadAsync(await file.arrayBuffer());
    const entries=Object.keys(zip.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));
    const sections=[];
    for(const entry of entries){const xml=new DOMParser().parseFromString(await zip.file(entry).async('string'),'application/xml');sections.push([...xml.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n'))}
    return textToPdf(sections,progress);
  }
  if(name==='HTML to PDF') {
    const raw=await file.text();
    if(/\.txt$/i.test(file.name))return textToPdf([raw],progress);
    // Parse in an inert template: no scripts execute and no remote resources load.
    const template=document.createElement('template');template.innerHTML=raw;
    template.content.querySelectorAll('script,style,noscript,iframe,object,embed').forEach(n=>n.remove());
    template.content.querySelectorAll('p,div,h1,h2,h3,h4,li,tr,br').forEach(n=>n.append(document.createTextNode('\n')));
    return textToPdf([template.content.textContent],progress);
  }
  if(['PDF to JPG','PDF to PowerPoint','Compress PDF'].includes(name)) {
    return withPdf(file,async doc=>{
      if(doc.numPages>150)throw Error('Please split this PDF into files of 150 pages or fewer for image conversion.');
      let zip,ppt,output;
      if(name==='PDF to JPG'){await loadScript('jszip.min.js');zip=new JSZip()}
      if(name==='PDF to PowerPoint'){await loadScript('pptxgen.bundle.js');ppt=new window.PptxGenJS();ppt.author='Codegen Organization';ppt.subject='PDF page images'}
      if(name==='Compress PDF')output=await PDFDocument.create();
      let lastImage;
      for(let i=1;i<=doc.numPages;i++){
        progress(`Rendering page ${i} of ${doc.numPages}…`);
        const image=await renderPage(doc,i,name==='Compress PDF'?1:1.5,name==='Compress PDF'?Number(options.quality||.6):.9);lastImage=image;
        if(zip)zip.file(`page-${String(i).padStart(3,'0')}.jpg`,image.url.split(',')[1],{base64:true});
        if(ppt){if(i===1){ppt.defineLayout({name:'PDF',width:image.width/72,height:image.height/72});ppt.layout='PDF';ppt._pdfSize=[image.width/72,image.height/72]}let [w,h]=ppt._pdfSize;const factor=Math.min(w/image.width,h/image.height);let iw=image.width*factor,ih=image.height*factor;ppt.addSlide().addImage({data:image.url,x:(w-iw)/2,y:(h-ih)/2,w:iw,h:ih})}
        if(output){const jpg=await output.embedJpg(image.url),page=output.addPage([image.width,image.height]);page.drawImage(jpg,{x:0,y:0,width:image.width,height:image.height})}
      }
      if(zip){if(doc.numPages===1){const bytes=Uint8Array.from(atob(lastImage.url.split(',')[1]),c=>c.charCodeAt(0));return result(bytes,'jpg','image/jpeg')}return result(await zip.generateAsync({type:'blob'}),'zip','application/zip')}
      if(ppt)return result(await ppt.write({outputType:'blob'}),'pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation');
      const bytes=await output.save();return bytes.length<file.size?pdfResult(bytes,`Reduced size by ${Math.round((1-bytes.length/file.size)*100)}%. Pages are now images.`):pdfResult(file,'This file is already smaller than the compressed result. The original is provided unchanged.');
    });
  }
  let output=await PDFDocument.create();
  if(['JPG to PDF','Scan to PDF'].includes(name)) {
    for(const f of files){const bytes=await f.arrayBuffer();const image=/\.png$/i.test(f.name)?await output.embedPng(bytes):await output.embedJpg(bytes);const p=output.addPage([image.width,image.height]);p.drawImage(image,{x:0,y:0,width:image.width,height:image.height})}
  } else {
    for(const f of files){const source=await PDFDocument.load(await f.arrayBuffer());const selected=tools[name].pages?pageIndices(options.pages||'',source.getPageCount()):source.getPageIndices();for(const p of await output.copyPages(source,selected))output.addPage(p)}
    if(!output.getPageCount())throw Error('This document has no pages.');
    const font=await output.embedFont(name==='Sign PDF'?StandardFonts.TimesRomanItalic:StandardFonts.Helvetica);
    if(tools[name].text){if(!options.text?.trim())throw Error('Enter the text to add.');try{font.encodeText(options.text)}catch{throw Error('This annotation tool currently supports Latin text only.')}}
    for(const [i,page] of output.getPages().entries()){
      const {width,height}=page.getSize();
      if(name==='Rotate PDF')page.setRotation(degrees((page.getRotation().angle+90)%360));
      if(name==='Watermark'){const size=Math.min(38,(width-60)/Math.max(1,font.widthOfTextAtSize(options.text,1)));page.drawText(options.text,{x:30,y:height*.4,size,font,color:rgb(.5,.5,.5),opacity:.4,rotate:degrees(30)})}
      if(name==='Page numbers')page.drawText(String(i+1),{x:width/2,y:20,size:12,font});
      if(name==='Crop PDF'){const margin=Number(options.margin);if(!Number.isFinite(margin)||margin<0||margin*2>=Math.min(width,height))throw Error('Enter a margin smaller than half the smallest page dimension.');page.setCropBox(margin,margin,width-margin*2,height-margin*2)}
      if((name==='Edit PDF'&&i===0)||(name==='Sign PDF'&&i===output.getPageCount()-1)){const size=Math.min(24,(width-80)/Math.max(1,font.widthOfTextAtSize(options.text,1)));page.drawText(options.text,{x:40,y:name==='Sign PDF'?45:height-55,size,font,color:rgb(.12,.12,.25)})}
    }
  }
  return pdfResult(await output.save());
}
