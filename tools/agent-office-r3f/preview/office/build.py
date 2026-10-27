import os,subprocess,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r=subprocess.run(["node_modules/.bin/esbuild","main.js","--bundle","--minify","--format=iife","--loader:.glb=binary","--target=es2022","--target=es2022","--loader:.png=dataurl","--outfile=bundle.js"],capture_output=True,text=True);print(r.stderr[-800:])
b=open("bundle.js",encoding="utf-8").read().replace("</script","<\\/script")
open("office.html","w",encoding="utf-8").write(open("template.html",encoding="utf-8").read().replace("/*__BUNDLE__*/",b));print("ok")
