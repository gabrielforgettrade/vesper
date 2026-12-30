# Distribution de Vesper R5

La version autonome contient les 189 modules nécessaires au navigateur, dont 27 modules de Three.js 0.185.1. Le menu utilise une capture Ultra de la crypte, enregistrée dans serment.png. Le code du jeu conserve sa structure native dans travail. L’archive jouable intègre les textes de licence, les catalogues de référence et les styles.

Cette recette de maintenance, rédigée en Python avec la bibliothèque standard, décrit la préparation du HTML. Les chemins sont relatifs à travail, dans une copie comprenant déjà la version indiquée de Three.js. Le nom du fichier de reproduction est distinct du livrable.

```python
from pathlib import Path
import re, json, base64, hashlib, posixpath
three=Path('node_modules/three')
html=Path('index.html').read_text()
files={}
def resolve(source,s):
 if s=='three': return 'vendor/build/three.module.min.js'
 if s.startswith('three/addons/'):return s.replace('three/addons/','vendor/examples/jsm/',1)
 if s.startswith('/src/'):return s[1:]
 return posixpath.normpath(posixpath.join(posixpath.dirname(source),s))
pat=re.compile(r"""(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(three(?:/[^'"\n]*)?|(?:\.\.?/|/src/)[^'"\n]+)\2""")
def add(path):
 key='vesper/'+path
 if key in files:return
 assert path.startswith(('vendor/','src/')) or path=='LICENSE?raw'
 f=three/path[7:] if path.startswith('vendor/') else Path(path.removesuffix('?raw'))
 assert f.is_file() and not f.is_symlink()
 files[key]=''
 data=f.read_text()
 def sub(m):
  dep=resolve(path,m[3])
  add(dep)
  return m[1]+json.dumps('vesper/'+dep)
 if path.endswith('.json'):
  json.loads(data)
  data='export default JSON.parse('+json.dumps(data,ensure_ascii=False)+');'
 elif path.endswith('.css'):
  data='const style=document.createElement("style"); style.textContent='+json.dumps(data,ensure_ascii=False)+'; document.head.append(style);'
 elif path.endswith('?raw'):data='export default '+json.dumps(data,ensure_ascii=False)+';'
 else:
  data=pat.sub(sub,data)
  if path=='src/game/modules.js':
   data,n=re.subn(r'^const LOADERS = import.meta.glob\(.*?\);$',"""const LOADERS = Object.fromEntries(MANIFEST.map(({path}) => [path, () => import('vesper'+path)]));""",data,flags=re.M)
   assert n==1
   for item in re.findall(r"path: '(/src/.+?\.js)'",data):add(item[1:])
 files[key]=data
add('src/main.js')
def inline(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
legal={'The Ninth Vigil':Path('LICENSE').read_text(),'Three.js':(three/'LICENSE').read_text()}
insert="""    <script type="application/json" id="licences">"""+inline(legal)+"""</script>
    <script type="application/json" id="sources">"""+inline(files)+"""</script>
    <script>
      (() => {
        const sources = document.getElementById('sources');
        const imports = {};
        for (const [name, source] of Object.entries(JSON.parse(sources.textContent)))
          imports[name] = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
        sources.remove();
        const map = document.createElement('script');
        map.type = 'importmap';
        map.textContent = JSON.stringify({imports});
        document.head.append(map);
      })();
    </script>
"""
html=html.replace('./serment.png','data:image/png;base64,'+base64.b64encode(Path('serment.png').read_bytes()).decode())
assert html.count('    <script type="module">')==1
html=html.replace('    <script type="module">',insert+'    <script type="module">').replace("import('/src/main.js')","import('vesper/src/main.js')")
out=Path('../Vesper-R5-reproduction.html')
assert not out.is_symlink()
with out.open('xb') as target: target.write(html.encode('utf-8'))
print(len(files),out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
```
