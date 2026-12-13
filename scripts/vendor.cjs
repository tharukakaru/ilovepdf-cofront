const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
const files={
 'pdfjs-dist/build/pdf.min.mjs':'pdf.min.mjs',
 'pdfjs-dist/build/pdf.worker.min.mjs':'pdf.worker.min.mjs',
 'docx/dist/index.umd.cjs':'docx.umd.js',
 'mammoth/mammoth.browser.js':'mammoth.browser.js',
 'xlsx/dist/xlsx.full.min.js':'xlsx.full.min.js',
 'pptxgenjs/dist/pptxgen.bundle.js':'pptxgen.bundle.js',
 'jszip/dist/jszip.min.js':'jszip.min.js'
};
for(const [from,to] of Object.entries(files))fs.copyFileSync(path.join(root,'node_modules',from),path.join(root,'assets',to));
for(const dir of ['standard_fonts','cmaps'])fs.cpSync(path.join(root,'node_modules/pdfjs-dist',dir),path.join(root,'assets',dir),{recursive:true});
for(const pkg of ['pdfjs-dist','docx','mammoth','xlsx','pptxgenjs','jszip']){
 const folder=path.join(root,'node_modules',pkg),name=fs.readdirSync(folder).find(n=>/^licen[cs]e(?:\.|$)/i.test(n));
 if(name)fs.copyFileSync(path.join(folder,name),path.join(root,'assets',pkg+'.LICENSE.txt'));
}
console.log('Vendored browser bundles and licenses.');
