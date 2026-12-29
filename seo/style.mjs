export default `
@font-face{font-family:Jakarta;font-weight:200 800;font-display:optional;src:url(/fonts/plus-jakarta-sans-latin.woff2) format("woff2")}
*{box-sizing:border-box}
html{--ink:#151b45;--paper:#fff9e9;--card:#fff;--link:#1742c6;--edge:#151b45;--dim:#404667;--accent:#ffc443;--mint:#78dcc2;--blue:#214ee0;background:var(--paper);color:var(--ink);font:500 17px/1.65 Jakarta,system-ui,sans-serif;overflow-wrap:anywhere}
html.dark{--ink:#fff7de;--paper:#111630;--card:#1c244c;--dim:#d2dafb;--link:#92e9d3;--edge:#868fc0;color-scheme:dark}
body,h1,h2,h3,p{margin:0}
a{color:var(--link);font-weight:800;text-underline-offset:4px}
a:hover{text-decoration-thickness:3px}
:focus-visible{outline:4px solid var(--link);outline-offset:6px}
.skip{position:absolute;top:-8rem;background:var(--card);padding:12px;z-index:1}
.skip:focus{top:1rem}
header,main,footer{width:min(1140px,91%);margin:auto}
header,nav,.brand,.actions,footer{display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap}
header,footer{justify-content:space-between;padding:1.2rem 0}
header{border-bottom:2px solid var(--edge)}
header a,.btn{text-decoration:none}
header nav a:hover,footer a:hover{text-decoration:underline}
.brand{font-size:1.5rem;font-weight:800;letter-spacing:-.06em;gap:.45rem;color:var(--ink)}
@media screen{.hero~.panel{content-visibility:auto;contain-intrinsic-height:auto 300px}}
.ptn-row{display:flex;align-items:flex-start;gap:.65rem;margin:.75rem 0}
.ptn-row>div{min-width:0;flex:1}
.ptn-row details{margin:0}
img.ptn-logo{flex:none;object-fit:contain;aspect-ratio:1;height:auto;background:white;padding:3px;border-radius:8px}
.brand img{border-radius:12px}
.btn,button{display:inline-flex;align-items:center;justify-content:center;font:800 1rem/1.3 Jakarta,sans-serif;color:#151b45;background:var(--accent);border:2px solid #151b45;box-shadow:3px 4px #151b45;border-radius:14px;padding:.8rem 1.15rem}
button{padding:.65rem;background:var(--mint);min-width:44px;min-height:44px}
.primary{color:white;background:var(--blue)}
.hero{display:grid;grid-template-columns:1.35fr 1fr;gap:3%;align-items:center;padding:clamp(2rem,6vw,5rem) 0}
.hero img{width:100%;height:auto;max-width:448px;justify-self:center}
.label{display:inline-block;background:var(--mint);color:#151b45;border:2px solid #151b45;padding:4px 13px;border-radius:10px;font-size:.8rem;letter-spacing:.08em;font-weight:800;transform:rotate(-2deg)}
h1,h2,h3{line-height:1.17;letter-spacing:-.04em;text-wrap:balance}
h1{font-size:clamp(2.1rem,4.4vw,3.7rem);margin:1rem 0}
.hero h1{font-size:clamp(2.5rem,5.5vw,4.65rem)}
mark{background:linear-gradient(transparent 70%,var(--accent) 70% 91%,transparent 91%);color:inherit}
.dark mark{background:none;color:var(--accent)}
.lead{font-size:clamp(1rem,1.6vw,1.2rem);color:var(--dim);max-width:65ch}
.actions{margin-top:1.5rem}
h2{font-size:clamp(1.45rem,3vw,2.1rem);margin:2rem 0 1rem}
h3{font-size:1.2rem;margin:1rem 0 .5rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:1.25rem;margin:1.25rem 0;list-style:none;padding:0}
.card,details,.panel{background:var(--card);padding:clamp(1rem,2vw,1.6rem);border:2px solid var(--edge);border-radius:20px;box-shadow:4px 5px var(--edge);min-width:0}
.card h2,.card h3{font-size:1.25rem;margin:.45rem 0}
.card img{max-width:100%;object-fit:contain}
.card p,article p,article li{margin:.6rem 0}
.card a{display:inline-block}
.card:focus-within{border-color:var(--link)}
details{margin:1rem 0;box-shadow:none}
summary{font-weight:800;cursor:pointer}
.panel{margin:2.5rem 0;background:#ffdf94;color:#151b45}
.panel h2{margin-top:0}
.panel a{color:#142f91}
.panel .primary{color:white}
.crumb{padding:1.7rem 0 .8rem;font-size:.9rem;gap:.6rem}
article{max-width:820px;margin:auto}
article.wide{max-width:none}
article img{max-width:100%;height:auto}
article table{display:block;overflow:auto;max-width:100%;border-collapse:collapse}
td,th{padding:.5rem;border:1px solid var(--edge)}
footer{border-top:2px solid var(--edge);font-size:.9rem;margin-top:3rem;justify-content:flex-start}
@media(max-width:840px){header{gap:.9rem}header nav{order:3;width:100%;gap:.7rem 1rem;font-size:.9rem}header .actions{gap:.5rem}header .btn{padding:.55rem .8rem}.hero{grid-template-columns:1fr;gap:1.8rem}.hero img{max-width:290px}.brand{font-size:1.2rem}.brand img{width:36px;height:36px}}
@media(max-width:420px){html{font-size:16px}.actions{gap:.8rem}.brand{gap:.25rem}header nav{justify-content:space-between;gap:.5rem;font-size:.83rem}}
@media(hover:hover) and (pointer:fine) and (forced-colors:none){.sun body{cursor:url(/cursors/normal.svg) 3 2,auto}.sun :is(a,button,summary){cursor:url(/cursors/pointer.svg) 13 2,pointer}}
@media(prefers-reduced-motion:no-preference){.btn,button{transition:transform .15s}.btn:hover,button:hover{transform:translateY(-2px)}}
`
