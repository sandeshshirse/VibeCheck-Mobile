// Run with node from this repository root after mobile dependencies are installed.
const fs = require('fs');
const path = require('path');
const parser = require('../apps/mobile/node_modules/@babel/parser');
const base = path.resolve(__dirname, '..');
const rows=[];
function scan(dir) {
  for (const e of fs.readdirSync(dir, {withFileTypes:true})) {
    const p=path.join(dir,e.name);
    if(e.isDirectory()) scan(p);
    else if(/\.tsx?$/.test(e.name)) {
      const text=fs.readFileSync(p,'utf8');
      const source=parser.parse(text,{sourceType:'module',plugins:['typescript','jsx']});
      function walk(n, owner=null, parent=null) {
        if(!n || typeof n !== 'object') return;
        if(n.type==='FunctionDeclaration' && n.id) owner=n.id.name;
        if(n.type==='JSXAttribute' && /^on[A-Z]/.test(n.name.name)) {
          const labels=(parent?.attributes||[]).filter(a=>a.type==='JSXAttribute'&&['label','title','accessibilityLabel','name'].includes(a.name.name)).map(a=>text.slice(a.start,a.end));
          rows.push({source:path.relative(base,p),line:n.loc.start.line,owner,event:n.name.name,element:parent?.name?.name,labels,binding:n.value?text.slice(n.value.start,n.value.end):null});
        }
        for(const [key,value] of Object.entries(n)) {
          if(['loc','start','end','tokens','comments'].includes(key)) continue;
          if(Array.isArray(value)) value.forEach(child=>walk(child,owner,n));
          else if(value && typeof value==='object') walk(value,owner,n);
        }
      }
      walk(source);
    }
  }
}
scan(path.join(base,'apps/mobile/src'));
fs.writeFileSync(path.join(base,'docs/inventory/ui-actions.json'),JSON.stringify(rows,null,2)+'\n');
console.log('Recorded UI event bindings:',rows.length);
