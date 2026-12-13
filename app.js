import { tools as toolConfig, convert } from './engine.js';
const data=[
['Merge PDF','Combine multiple PDF documents into a single file, in your preferred order.','Organize PDF','coral','merge'],
['Split PDF','Choose pages or ranges and save them as a separate PDF document.','Organize PDF','coral','split'],
['Compress PDF','Make large documents easier to store and share.','Optimize PDF','green','compress'],
['PDF to Word','Turn PDF documents into editable Word files for your next project.','Convert PDF','blue','W'],
['PDF to PowerPoint','Convert PDF pages into presentation slides.','Convert PDF','coral','P'],
['PDF to Excel','Move tables and document data into a spreadsheet.','Convert PDF','green','X'],
['Word to PDF','Create a PDF version of your Word document.','Convert PDF','blue','W'],
['PowerPoint to PDF','Share presentation slides in a portable document format.','Convert PDF','coral','P'],
['Excel to PDF','Prepare your worksheets for sharing as PDF files.','Convert PDF','green','X'],
['Edit PDF','Personalize a document with text, images and annotations.','Edit PDF','purple','edit'],
['PDF to JPG','Save document pages as images for easy sharing.','Convert PDF','yellow','image'],
['JPG to PDF','Bring JPG and PNG images together into one PDF document.','Convert PDF','yellow','image'],
['Sign PDF','Add a signature to your document or prepare a signing request.','PDF Security','purple','sign'],
['Watermark','Add a text watermark across the pages of your PDF.','Edit PDF','purple','text'],
['Rotate PDF','Turn every page of your document clockwise by 90 degrees.','Edit PDF','purple','rotate'],
['HTML to PDF','Create a portable version of a web page.','Convert PDF','yellow','code'],
['Unlock PDF','Work with password-protected documents you have permission to access.','PDF Security','blue','lock'],
['Protect PDF','Add password protection to a PDF document.','PDF Security','blue','lock'],
['Organize PDF','Select and reorder the pages you want in your final document.','Organize PDF','coral','grid'],
['PDF to PDF/A','Prepare PDF files for long-term document archiving.','Convert PDF','yellow','A'],
['Repair PDF','Recover usable content from a damaged document.','Optimize PDF','green','repair'],
['Page numbers','Place clear page numbers at the bottom of your PDF pages.','Edit PDF','purple','#'],
['Scan to PDF','Bring scanned documents and photographs into your PDF workflow.','Organize PDF','coral','scan'],
['OCR PDF','Recognize text inside scanned pages and images.','Optimize PDF','green','scan'],
['Compare PDF','Review two versions of a document side by side.','PDF Security','blue','compare'],
['Redact PDF','Remove private content before sharing a document.','PDF Security','blue','text'],
['Crop PDF','Adjust the visible page area and remove unwanted margins.','Edit PDF','purple','crop'],
['PDF Forms','Prepare and complete interactive document forms.','Edit PDF','purple','grid'],
['AI Summarizer','Get a concise overview of a longer document.','PDF Intelligence','teal','text'],
['Translate PDF','Read your documents in another language.','PDF Intelligence','teal','A'],
['PDF to Markdown','Prepare document content for plain-text editing.','PDF Intelligence','teal','code'],
['Create a workflow','Group your favorite tools into a repeatable sequence.','Workflows','blue','grid']
];
const $=s=>document.querySelector(s),slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const colors={coral:'#f47757',green:'#8ab65b',blue:'#6084bf',purple:'#aa82cb',yellow:'#edb54c',teal:'#56b4a5'};
function icon(t){let c=colors[t[3]],sym={merge:'↘',split:'↗',compress:'↙',edit:'✎',image:'▧',sign:'✎',text:'T',rotate:'↻',code:'‹›',lock:'▣',grid:'▦',repair:'+',scan:'⌗',compare:'Ⅱ',crop:'⌗'}[t[4]]||t[4];return `<svg class="tool-icon" viewBox="0 0 48 48" aria-hidden="true"><rect x="1" y="1" width="29" height="29" rx="3" fill="${c}" opacity=".28"/><text x="15" y="21" text-anchor="middle" fill="${c}" font-size="19" font-weight="bold">${sym}</text><rect x="17" y="17" width="29" height="29" rx="3" fill="${c}"/><text x="31" y="38" text-anchor="middle" fill="white" font-size="21" font-weight="bold">${sym}</text></svg>`}
const categories=['All','Workflows','Organize PDF','Optimize PDF','Convert PDF','Edit PDF','PDF Security','PDF Intelligence'];
function render(category='All'){$('#filters').innerHTML=categories.map(c=>`<button class="${category===c?'active':''}" aria-pressed="${category===c}" data-filter="${c}">${c}</button>`).join('');$('#tools').innerHTML=data.filter(t=>category==='All'||t[2]===category).map(t=>`<a class="card" href="#${slug(t[0])}">${data.indexOf(t)>26&&data.indexOf(t)<31?'<span class="new">New!</span>':''}${!toolConfig[t[0]]?'<span class="availability">Unavailable</span>':''}${icon(t)}<h2>${t[0]}</h2><p>${t[1]}</p></a>`).join('')}

let current,files=[],downloadUrl,busy=false;
const unavailable='This tool is not yet implemented in the free browser version.';
function status(message){$('#status').textContent=message}
function route(){
  current=data.find(t=>slug(t[0])===location.hash.slice(1));
  $('#home').hidden=!!current;$('#tool-page').hidden=!current;$('#menu').hidden=true;
  if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=null}
  if(current){const config=toolConfig[current[0]];
    $('#tool-title').textContent=current[0];$('#tool-description').textContent=current[1];
    $('#tool-note').textContent=config?.note||unavailable;
    $('#select-files').hidden=!config;$('#drop-hint').hidden=!config;
    $('#select-files').textContent=config?.accept==='.pdf'?'Select PDF files':'Select '+(config?.accept||'files').replaceAll('.','').toUpperCase()+' files';
    $('#file-input').accept=config?.accept||'';$('#file-input').multiple=!!config?.multiple;
    files=[];$('#file-input').value='';$('#pages').value='';$('#watermark').value=current[0]==='Watermark'?'CONFIDENTIAL':'';
    $('#text-caption').textContent=current[0]==='Sign PDF'?'Signature name':'Text to add';
    updateFiles();status('');$('#download').hidden=true;
  }
  window.scrollTo(0,0);
}
function updateFiles(){
  $('#file-list').replaceChildren(...files.map((f,i)=>{
    let row=document.createElement('div');row.className='file';let name=document.createElement('span');name.textContent=f.name+' · '+(f.size/1024).toFixed(1)+' KB';let controls=document.createElement('span');controls.className='file-controls';
    for(const [label,symbol,offset] of [['Move up','↑',-1],['Move down','↓',1],['Remove','×',0]]){let b=document.createElement('button');b.textContent=symbol;b.setAttribute('aria-label',label+' '+f.name);b.disabled=busy||(offset<0&&i===0)||(offset>0&&i===files.length-1);b.onclick=()=>{if(offset&&(i+offset<0||i+offset>=files.length))return;if(offset)[files[i],files[i+offset]]=[files[i+offset],files[i]];else files.splice(i,1);updateFiles();status('')};controls.append(b)}
    row.append(name,controls);return row;
  }));
  const config=toolConfig[current?.[0]];
  $('#options').hidden=!files.length||!config;$('#pages-label').hidden=!config?.pages;$('#text-label').hidden=!config?.text;$('#margin-label').hidden=!config?.margin;$('#quality-label').hidden=!config?.quality;$('#download').hidden=true;
}
function addFiles(incoming){
  if(busy||!current)return;const config=toolConfig[current[0]];if(!config)return;
  const accepted=config.accept.split(',');const valid=[...incoming].filter(f=>accepted.some(ext=>f.name.toLowerCase().endsWith(ext)));
  if(!config.multiple&&valid.length!==1){status('Select exactly one supported file.');return}
  if(valid.some(f=>f.size>50*1024*1024)){status('Please use files smaller than 50 MB.');return}
  files=config.multiple?[...files,...valid]:valid;updateFiles();status(valid.length!==incoming.length?'Unsupported file types were skipped.':'');
}
document.addEventListener('click',e=>{
  if(busy&&e.target.closest('a,button:not(#process)')){e.preventDefault();return}
  let f=e.target.closest('[data-filter]');if(f)render(f.dataset.filter);
  let m=e.target.closest('[data-menu]');if(m){let menu=$('#menu');menu.hidden=!menu.hidden;menu.innerHTML=data.filter(t=>m.dataset.menu==='all'||t[2]==='Convert PDF').map(t=>'<a href="#'+slug(t[0])+'">'+t[0]+'</a>').join('')}
  let info=e.target.closest('[data-info]');if(info){$('#info-title').textContent=info.dataset.info;$('#info').showModal()}
  if(e.target.closest('.close,.close-dialog'))$('#info').close();
});
$('#select-files').onclick=()=>$('#file-input').click();$('#file-input').onchange=e=>{addFiles(e.target.files);e.target.value=''};
$('#upload').ondragover=e=>{e.preventDefault();$('#upload').classList.add('dragging')};$('#upload').ondragleave=()=>$('#upload').classList.remove('dragging');$('#upload').ondrop=e=>{e.preventDefault();$('#upload').classList.remove('dragging');addFiles(e.dataTransfer.files)};
$('#process').onclick=async()=>{
  if(busy)return;busy=true;const name=current[0],startHash=location.hash;$('#process').disabled=true;$('#select-files').disabled=true;$('#download').hidden=true;updateFiles();status('Preparing your files…');
  try{
    const result=await convert(name,[...files],{pages:$('#pages').value,text:$('#watermark').value,margin:$('#margin').value,quality:$('#quality').value},message=>{if(location.hash===startHash)status(message)});
    if(location.hash!==startHash)return;
    if(downloadUrl)URL.revokeObjectURL(downloadUrl);downloadUrl=URL.createObjectURL(result.blob);
    $('#download').href=downloadUrl;$('#download').download=slug(name)+'-result.'+result.ext;$('#download').textContent='Download '+result.ext.toUpperCase();$('#download').hidden=false;
    status('Done! Your file is ready. '+(result.note||''));
  }catch(error){if(location.hash===startHash)status(error.name==='PasswordException'?'This file is password-protected. Please use an unencrypted copy.':error.message||'Could not process this file. Try another document.')}
  finally{busy=false;$('#process').disabled=false;$('#select-files').disabled=false;document.querySelectorAll('.file-controls button').forEach(b=>b.disabled=false)}
};
window.addEventListener('hashchange',route);document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#menu').hidden=true});render();route();
