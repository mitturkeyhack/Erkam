import re,sys,pathlib,base64
www=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2])
h=(www/'index.html').read_text()
def js(m):
    s=m.group(1)
    if s.startswith('vendor/') or s=='js/ayar.js': return ''
    t='<script>\n'+(www/s).read_text().replace('</script','<\\/script')+'\n</script>'
    if s=='js/cekirdek.js': t+='\n<script>\n'+(pathlib.Path(__file__).parent/'veri.js').read_text()+'\n</script>'
    return t
def css(m):
    t=(www/m.group(1)).read_text()
    t=re.sub(r'''url\(["']?\.\./font/([\w.-]+)["']?\)''',lambda f:'url(data:font/woff2;base64,'+base64.b64encode((www/'font'/f.group(1)).read_bytes()).decode()+')',t)
    return '<style>\n'+t+'\n</style>'
h=re.sub(r'<script src="([^"]+)"></script>',js,h)
h=re.sub(r'<link rel="stylesheet" href="([^"]+)">',css,h)
h=h.replace('<title>ERKAM</title>','<title>ERKAM yeni tasarım</title>')
out.write_text(h); print(out,len(h))
