const fs = require('node:fs')
let page = fs.readFileSync('index.html','utf8')
page = page.replace(/<link rel="stylesheet" href="\.\/style.css[^"]*">/,
  () => '<style>'+fs.readFileSync('style.css','utf8')+'</style>')
page = page.replace(/<script src="\.\/(\w+\.js)[^"]*"><\/script>/g,
  (_,name) => '<script>'+fs.readFileSync(name,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>')
if (page.includes('src="./') || page.includes('href="./')) throw Error('Unbundled file')
fs.mkdirSync('outputs',{recursive:true})
const cg = Object.fromEntries(require('./mood.js').gallery.map(({id})=>
  [id,'data:image/webp;base64,'+fs.readFileSync('cg/'+id+'.webp','base64')]))
page=page.replace('</head>',()=>'<script>window.offlineCG='+JSON.stringify(cg)+'</script></head>')
fs.writeFileSync('outputs/星眠-回忆版.html',page)
