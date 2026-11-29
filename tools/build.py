t=open('/home/claude/tools/tpl.json').read()
core=open('/home/claude/app/core.js').read().replace('/*TPL*/null/*END*/', t).replace('/*TPLIMG*/null/*END*/', open('/home/claude/tools/tpl_img.json').read())
open('/home/claude/app/core.built.js','w').write(core)
core_inline=core.replace("if (typeof module !== 'undefined') module.exports = { buildPro, parseLyrics, zip, makeRTF, buildTxt, buildOpenLyrics };","")
b='/home/claude/pdfjs/package/build/'
html=open('/home/claude/app/page.html').read()
for k,v in [('/*CORE*/',core_inline),('/*PDFIMPORT*/',open('/home/claude/app/pdfimport.js').read()),('/*I18N*/',open('/home/claude/app/i18n.js').read()),
            ('/*PDFWORKER*/',open(b+'pdf.worker.min.js').read()),('/*PDFJS*/',open(b+'pdf.min.js').read())]:
    assert html.count(k)==1,k
    html=html.replace(k, lambda m=None: v) if False else html.replace(k, v.replace('\\','\\\\') if False else v)
open('/home/claude/app/index.html','w').write(html)
open('/home/claude/win/index.html','w').write(html)
print(len(html))
