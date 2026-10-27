import os,subprocess,re,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
names=sorted(f[:-4] for f in os.listdir("glb") if f.endswith(".glb"))
js='\n'.join('import g%d from "./glb/%s.glb";'%(i,n) for i,n in enumerate(names))
js+='\nimport cm from "./glb/colormap.png";\nexport const COLORMAP=cm;\nexport const GLB={'+','.join('"%s":g%d'%(n,i) for i,n in enumerate(names))+'};\n'
open("assets.js","w").write(js)
r=subprocess.run(["node_modules/.bin/esbuild","main.js","--bundle","--minify","--format=iife","--loader:.glb=binary","--loader:.png=dataurl","--outfile=bundle.js"],capture_output=True,text=True)
print(r.stdout[-300:],r.stderr[-1500:])
if r.returncode: sys.exit(1)
b=open("bundle.js",encoding="utf-8").read().replace("</script","<\\/script")
html=open("template.html",encoding="utf-8").read().replace("/*__BUNDLE__*/",b.replace("\\","\\\\") if False else b)
out=sys.argv[1] if len(sys.argv)>1 else "preview.html"
open(out,"w",encoding="utf-8").write(html)
print("wrote",out,len(html)//1024,"KB")
