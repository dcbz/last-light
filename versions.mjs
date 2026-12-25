// GitHub Pages caches the game modules independently. Generate an import
// map so every page load uses the module versions tested together.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'

const version=file=>createHash('sha256').update(readFileSync('docs/'+file)).digest('hex').slice(0,12)
const url=file=>file+'?v='+version(file)
const modules=readdirSync('docs').filter(f=>f.endsWith('.js')&&f!=='main.js').sort()
const imports=Object.fromEntries(modules.map(file=>['./'+file,'./'+url(file)]))
const map='<script type="importmap">\n'+JSON.stringify({imports},null,2)+'\n</script>\n'
const page=readFileSync('docs/index.html','utf8')
// The page has to be one page. A conflict marker left in the file shows the
// player stray text, and a second module tag loads main.js twice against the
// same canvas — neither of which any browserless harness would ever notice.
const faults=[]
if(/^<<<<<<<|^=======|^>>>>>>>$/m.test(page))faults.push('unresolved conflict markers')
const tags=(page.match(/<script[^>]*src="main\.js/g)||[]).length
if(tags!==1)faults.push(tags+' main.js module tags')
const maps=(page.match(/<script type="importmap">/g)||[]).length
if(maps!==1)faults.push(maps+' importmaps')
if(faults.length)throw Error('docs/index.html is not a clean page: '+faults.join(', '))
const updated=page.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/,'')
 .replace(/href="style\.css[^"]*"/,'href="'+url('style.css')+'"')
 .replace(/<script type="module" src="main\.js[^"]*"><\/script>/,map+'<script type="module" src="'+url('main.js')+'"></script>')
if(page!==updated){
 if(process.argv.includes('--check'))throw Error('Refresh the module URLs with node versions.mjs')
 writeFileSync('docs/index.html',updated)
}
