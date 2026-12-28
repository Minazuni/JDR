"""Fabrique docs/ (la page GitHub) à partir de source/ : python3 source/construire.py"""
import pathlib,shutil
ici=pathlib.Path(__file__).parent;site=ici.parent/"docs";s=(ici/"index.html").read_text()
csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' blob: https://0.peerjs.com wss://0.peerjs.com http://localhost:11434; base-uri 'none'; form-action 'none'"
def r(a,b):
    global s
    assert s.count(a)==1,a;s=s.replace(a,b)
r('<meta charset="utf-8">',f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="no-referrer">')
r("</style>","#liaison{font-size:15px;padding:3px 10px;border-radius:20px;background:#ffffff1c;white-space:nowrap}#ia-etat{font-size:15px;min-height:0;padding:3px 10px;border:0;border-radius:20px;background:#ffffff1c;color:inherit;white-space:nowrap;font-weight:400}#ia-etat.mal,#liaison.mal{background:var(--feu);color:#fff}\n@media(max-width:860px){claude-header{flex-wrap:wrap}claude-header h1{flex:1 1 60%}}\n</style>")
r('<script src="three.min.js">','<script src="peerjs.min.js"></script>\n<script src="plateforme.js"></script>\n<script src="three.min.js">')
(site/"index.html").write_text(s)
for f in("scene.js","reel.js","plateforme.js","isoler.js"):shutil.copyfile(ici/f,site/f)
(site/".nojekyll").write_text("")
