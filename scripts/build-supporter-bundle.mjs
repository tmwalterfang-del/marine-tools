// Packs an early-access part (a folder with index.html and local <script src> files) into one self-contained
// HTML document for the SUPPORTER_CONTENT KV namespace. The source stays outside this public repository.
// Usage: node scripts/build-supporter-bundle.mjs <sourceDir> <out.html>
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';

const [src,out]=process.argv.slice(2);
if(!src||!out){console.error('Usage: node scripts/build-supporter-bundle.mjs <sourceDir> <out.html>');process.exit(2)}
const dir=resolve(src);let html=readFileSync(join(dir,'index.html'),'utf8');
const used=[];
// Any <script ... src="..." ...></script>, whatever other attributes (defer, async, type) it carries.
const SCRIPT_TAG=/<script\b([^>]*?)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi;
html=html.replace(SCRIPT_TAG,(m,pre,file,post)=>{
 const attrs=(pre+' '+post).toLowerCase();
 if(/type\s*=\s*["']?module/.test(attrs))throw new Error('ES modules cannot be inlined: '+file);
 if(/^[a-z]+:|^\/\//i.test(file)||file.includes('..'))throw new Error('Only local scripts can be bundled: '+file);
 const p=join(dir,file);if(!existsSync(p))throw new Error('Missing script: '+file);
 used.push(file);
 return '<script>\n'+readFileSync(p,'utf8').replace(/<\/script/gi,'<\\/script')+'\n</script>'});
if(/<script\b[^>]*\bsrc\s*=/i.test(html))throw new Error('Unbundled <script src> left in index.html');
// Document language: the first lang="xx" in the source (e.g. on the app root), else Norwegian (the original games).
const docLang=(html.match(/\blang\s*=\s*["']([a-z]{2}(?:-[A-Z]{2})?)["']/)||[null,'nb'])[1];
const doc=/^\s*<!doctype/i.test(html)?html:'<!doctype html><html lang="'+docLang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>\n'+html+'\n</body></html>';
writeFileSync(out,doc);
console.log(JSON.stringify({status:'PASS',scripts:used.length,bytes:Buffer.byteLength(doc)}));
