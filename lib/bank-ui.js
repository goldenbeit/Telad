// بنك القطع كجدول (5/12، بـ"نفذ" من صاحب المشروع على موكب "بنك القطع كجدول (3) · شكلين"، الشكل ١ "هادي ومريح").
// The same code as the mock (.mock/bank8/app.js + the look-1 parts of addon.js), in its own shadow root so its styles
// never meet the dashboard's. The dashboard gives it the rows and opens the real plot / request sheets (see bankApi in desk-ui.js).
export const BANK_CSS = String.raw`:host{display:block}

.bk{--bg:#F6F2EA;--ink:#15213B;--mut:#5D6578;--line:#E7DFD0;--soft:#F1ECE3;--acc:#F0A63A;--acc2:#FDF0DA;--gr:#2F6B47;--rd:#B4441F;--fd:var(--font-display),Tahoma,sans-serif;--fb:var(--font-body),Tahoma,sans-serif;--e:cubic-bezier(.2,.8,.2,1);--z:1;--pw:300px}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.bk{background:var(--bg);color:var(--ink);font:400 13px/1.45 var(--fb)}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}input,select{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.num{font-variant-numeric:tabular-nums}[hidden]{display:none!important}
.ic{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.wrap{margin:0 auto;display:flex;flex-direction:column;height:calc(100dvh - var(--bank-top,60px));min-height:480px;direction:rtl}
.hd{display:flex;align-items:center;gap:10px;background:var(--ink);color:#F5E9D3;padding:5px 12px;border-bottom:2px solid var(--acc);flex:none}
.hd .lg{font:800 17px var(--fd);color:var(--acc)}.hd .nm{font-size:12px;color:#C9D0E0}.hd .nm b{font:700 14px var(--fd);color:#fff;margin-inline-start:4px}
.hd .tabs{display:flex;gap:2px;margin-inline-start:auto;overflow-x:auto;scrollbar-width:none}.hd .tabs::-webkit-scrollbar{display:none}
.tb{display:inline-flex;align-items:baseline;gap:4px;padding:3px 8px;border-radius:8px;color:#C9D0E0;font-size:11px;white-space:nowrap}.tb b{font:700 13px var(--fd);color:#fff}.tb.on{background:#fff;color:var(--ink)}.tb.on b{color:var(--c)}.tb.zero{opacity:.4}
.bk.mob .hd{flex-wrap:wrap}.bk.mob .hd .tabs{width:100%;margin:0}
/* toolbar */
.bar{display:flex;align-items:center;gap:6px;padding:6px 10px;flex:none;flex-wrap:wrap}
.srch{flex:1;display:flex;align-items:center;gap:5px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:0 8px;min-width:120px;height:34px}.srch input{flex:1;min-width:0;border:0;outline:0;background:none;font-size:12px}.srch .ic{color:var(--mut)}
.tl{display:inline-flex;align-items:center;gap:4px;height:34px;padding:0 9px;border-radius:10px;background:#fff;border:1px solid var(--line);font-size:12px;font-weight:600;white-space:nowrap}
.tl.on{background:var(--ink);color:#fff;border-color:var(--ink)}.tl i{font-style:normal;min-width:16px;height:16px;border-radius:99px;background:var(--acc);color:var(--ink);font:700 10px/16px var(--fd);text-align:center;padding:0 3px}
.bk.mob .tl .t{display:none}
.zm{display:inline-flex;align-items:center;height:34px;border-radius:10px;background:#fff;border:1px solid var(--line);overflow:hidden}.zm button{width:30px;height:100%;font:700 15px var(--fd)}.zm button:hover{background:var(--soft)}.zm span{min-width:42px;text-align:center;font:600 11px var(--fd);border-inline:1px solid var(--soft);line-height:32px}
.seg{display:inline-flex;background:#ECE6DA;border-radius:9px;padding:2px;height:34px;align-items:center}.seg button{padding:4px 9px;border-radius:7px;font-size:11px;font-weight:600;color:var(--mut)}.seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.1)}
.qk{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding:0 10px 6px;flex:none}.qk::-webkit-scrollbar{display:none}
.qc{flex:none;display:inline-flex;align-items:baseline;gap:4px;height:28px;padding:0 9px;border-radius:99px;background:#fff;border:1px solid var(--line);font-size:11px;font-weight:600;white-space:nowrap}
.qc b{font:700 13px var(--fd);color:var(--c)}.qc.on{background:var(--c);border-color:var(--c);color:#fff}.qc.on b{color:#fff}.qc.z{opacity:.4}
.chips{display:flex;flex-wrap:wrap;gap:5px;padding:0 10px 6px;flex:none}.chips:empty{display:none}
.chip{display:inline-flex;align-items:center;gap:2px;height:24px;background:var(--acc2);border:1px solid var(--acc);border-radius:99px;padding:0 4px 0 9px;font-size:11px;font-weight:600}.chip .ic{width:13px;height:13px}.chip.clr{background:none;border:1px dashed var(--rd);color:var(--rd);padding:0 9px}
.sum{display:flex;gap:10px;align-items:center;padding:0 10px 5px;font-size:11px;color:var(--mut);flex:none;flex-wrap:wrap}.sum b{font:700 13px var(--fd);color:var(--ink)}.sum .sp{flex:1}
.lnk{font-weight:600;color:var(--ink);text-decoration:underline;text-decoration-color:var(--acc);text-underline-offset:3px;font-size:11px}
/* main: side panel + table */
.main{flex:1;display:flex;min-height:0;position:relative;border-top:1px solid var(--line)}
.pan{width:var(--pw);flex:none;background:#fff;border-inline-end:1px solid var(--line);display:flex;flex-direction:column;min-height:0;transition:margin .3s var(--e)}
.pan.shut{margin-inline-start:calc(-1 * var(--pw))}
.bk.mob .pan{position:absolute;inset:0 0 0 auto;z-index:30;width:86%;box-shadow:-8px 0 24px rgba(21,33,59,.18)}
.bk.mob .pan.shut{margin:0;transform:translateX(105%);box-shadow:none}
.bk.mob .pan{transition:transform .3s var(--e)}
.handle{position:absolute;top:40%;z-index:31;width:22px;height:64px;display:grid;place-items:center;background:var(--ink);color:var(--acc);border-radius:10px 0 0 10px;right:var(--pw);transition:right .3s var(--e);box-shadow:0 2px 8px rgba(0,0,0,.2)}
.handle.shut{right:0}
.bk.mob .handle{right:86%}.bk.mob .handle.shut{right:0}
.ph{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--soft)}.ph b{flex:1;font:700 14px var(--fd)}
.ph .x{width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:var(--soft)}
.psr{margin:8px 10px 4px;display:flex;align-items:center;gap:5px;background:var(--soft);border-radius:9px;padding:0 8px;height:30px}.psr input{flex:1;border:0;outline:0;background:none;font-size:12px;min-width:0}.psr .ic{color:var(--mut)}
.pb{flex:1;overflow:auto;padding:0 4px 10px}
.pf{display:flex;gap:6px;padding:8px 10px;border-top:1px solid var(--soft)}.pf button{flex:1;height:34px;border-radius:9px;font-weight:700;font-size:12px}.pf .a{background:var(--ink);color:#fff}.pf .b{background:var(--soft)}
.sec{margin:6px 4px 0;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.sech{display:flex;align-items:center;gap:6px;width:100%;padding:7px 8px;background:#FBF8F2;font-weight:700;font-size:12px;text-align:start}.sech .cv{transition:transform .2s}.sech.op .cv{transform:rotate(-90deg)}.sech em{margin-inline-start:auto;font:700 10px var(--fd);font-style:normal;background:var(--acc);border-radius:99px;padding:0 6px}
.secb{padding:4px 4px 6px}
/* tree with checkboxes */
.nd{display:flex;align-items:center;gap:4px;min-height:28px;padding:0 4px;border-radius:6px;font-size:12px}
.nd:hover{background:#FBF8F2}
.nd .tg{width:18px;height:18px;display:grid;place-items:center;color:var(--mut);flex:none}.nd .tg .ic{width:13px;height:13px;transition:transform .2s}.nd .tg.op .ic{transform:rotate(-90deg)}.nd .tg.no{visibility:hidden}
.nd label{flex:1;display:flex;align-items:center;gap:6px;cursor:pointer;min-width:0}.nd label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nd input{width:15px;height:15px;accent-color:var(--ink);flex:none;margin:0}
.nd em{font:600 11px var(--fd);font-style:normal;color:var(--mut);min-width:22px;text-align:end}
.nd.z label{color:#B9B2A4}.nd.l0{font-weight:700}.nd.l1{font-weight:600}
.kids{margin-inline-start:14px;border-inline-start:1px dashed var(--line);padding-inline-start:4px}
.srt{display:flex;align-items:center;gap:4px;margin:3px 4px}.srt b{font:700 11px var(--fd);color:var(--mut);width:16px}
.srt select{flex:1;height:30px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:12px;padding:0 4px;min-width:0}
.srt button{height:30px;min-width:30px;border-radius:8px;background:var(--soft);font-weight:700;font-size:12px;padding:0 6px}
.addl{margin:4px 8px;font-size:11px;font-weight:700;color:var(--ink)}
.gopt{display:flex;flex-wrap:wrap;gap:4px;padding:2px 4px}.gopt button{height:26px;padding:0 9px;border-radius:99px;background:var(--soft);font-size:11px;font-weight:600}.gopt button.on{background:var(--ink);color:#fff}
.slab{font-size:11px;color:var(--mut);font-weight:700;padding:6px 6px 2px}
/* table */
.tw{flex:1;overflow:auto;background:#fff;position:relative;min-width:0;touch-action:pan-x pan-y}
table{border-collapse:separate;border-spacing:0;font-size:calc(12px * var(--z))}
th,td{white-space:nowrap;padding:0 calc(7px * var(--z));height:calc(30px * var(--z));border-bottom:1px solid var(--soft);border-inline-start:1px solid var(--soft);text-align:start;background:#fff}
thead th{position:sticky;z-index:6;background:#FBF8F2;font-weight:700;color:var(--mut);font-size:calc(11px * var(--z))}
thead tr.g th{top:0;height:calc(24px * var(--z));background:var(--ink);color:#F5E9D3;border-inline-start:1px solid #2C3A5A}
thead tr.g th.col{background:#22335A}
thead tr.c th{top:calc(24px * var(--z));height:calc(32px * var(--z))}
.gx{display:inline-grid;place-items:center;width:calc(16px * var(--z));height:calc(16px * var(--z));border-radius:4px;background:rgba(240,166,58,.25);color:var(--acc);font:700 calc(12px * var(--z))/1 var(--fd);margin-inline-end:5px;vertical-align:-3px}
th .hb{display:flex;align-items:center;gap:3px;height:100%}
th .hl{flex:1;display:flex;align-items:center;gap:3px;font-weight:700;color:var(--ink)}
th .hl small{font-weight:400;font-size:.8em;color:var(--mut)}
th .ar{font-size:.8em;color:var(--acc);font-weight:800}th .ar sup{font-size:.75em;color:var(--mut)}
th .xp{display:inline-grid;place-items:center;width:calc(18px * var(--z));height:calc(18px * var(--z));border-radius:5px;background:var(--acc2);color:#7A5A12;font:800 calc(11px * var(--z))/1 var(--fd)}
th .mn{display:inline-grid;place-items:center;width:calc(18px * var(--z));height:calc(18px * var(--z));border-radius:5px;color:var(--mut)}th .mn:hover{background:var(--soft)}
th .fd{width:6px;height:6px;border-radius:50%;background:var(--acc)}
th.sub{background:#FDFBF6;font-weight:600}th.sub .hl{color:var(--mut);font-weight:600}
td.sub{background:#FFFDF8}
th.drag{opacity:.4}th.over{box-shadow:inset -3px 0 0 var(--acc)}
.sk{position:sticky;right:0;z-index:4}thead .sk{z-index:8}
td.fc,th.fc{min-width:calc(150px * var(--z))}
.fcw{display:flex;align-items:center;gap:4px}
.fcw input{width:calc(14px * var(--z));height:calc(14px * var(--z));accent-color:var(--ink);margin:0}
.rx{display:inline-grid;place-items:center;width:calc(18px * var(--z));height:calc(18px * var(--z));border-radius:5px;color:var(--mut)}.rx .ic{width:calc(13px * var(--z));height:calc(13px * var(--z));transition:transform .2s}.rx.op .ic{transform:rotate(-90deg)}.rx:hover{background:var(--soft);color:var(--ink)}
.code{font:700 calc(13px * var(--z)) var(--fd);color:var(--ink);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
td.n{direction:ltr;text-align:right;font-variant-numeric:tabular-nums}
tr.sel td{background:#FFF7E8}tbody tr.dr:hover td{background:#FBF8F2}
.st{display:inline-flex;align-items:center;gap:4px;font-weight:600}.st:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--c)}
.tag{display:inline-block;padding:0 7px;border-radius:99px;font-size:.9em;font-weight:700;background:var(--b,var(--soft));color:var(--c,var(--ink))}
.mut{color:#A7A08F}.ok{color:var(--gr);font-weight:700}.no{color:var(--rd);font-weight:700}
.lks{display:inline-flex;gap:3px}.lk{display:inline-grid;place-items:center;width:calc(24px * var(--z));height:calc(22px * var(--z));border-radius:6px;background:var(--soft)}.lk .ic{width:calc(14px * var(--z));height:calc(14px * var(--z))}.lk:hover{background:var(--acc2)}.lk.off{background:none;color:#D5CEBF;pointer-events:none}
.rq{display:inline-grid;place-items:center;min-width:calc(22px * var(--z));height:calc(20px * var(--z));border-radius:99px;background:var(--ink);color:#fff;font:700 calc(11px * var(--z)) var(--fd);padding:0 5px}.rq.z{background:none;color:#C3BCAE}
/* sub-rows (row details) */
tr.det td{background:#FFFBF2;height:auto;padding:0;border-bottom:1px solid var(--line)}
.dbox{position:sticky;right:0;display:flex;gap:8px;flex-wrap:wrap;padding:8px 10px 10px calc(30px * var(--z));max-width:min(100vw,900px)}
.dk{background:#fff;border:1px solid var(--line);border-radius:8px;padding:3px 8px;font-size:calc(11px * var(--z))}.dk small{display:block;color:var(--mut);font-size:.85em}.dk b{font-weight:700}
.dsub{width:100%;display:grid;gap:3px}.dsub .ln{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line);border-inline-start:3px solid var(--c,var(--acc));border-radius:6px;padding:4px 8px;font-size:calc(11px * var(--z));text-align:start;width:100%}.dsub .ln b{font-family:var(--fd)}.dsub .ln span{flex:1;color:var(--mut)}
/* group rows */
tr.gr td{background:#F4EEE3;font-weight:700;border-bottom:1px solid var(--line)}tr.gr.l2 td{background:#FAF6EE}tr.gr.mg td{background:#EEF3EC}
tr.gr td.sk{background:#F4EEE3}tr.gr.l2 td.sk{background:#FAF6EE}tr.gr.mg td.sk{background:#EEF3EC}
.gb{display:flex;align-items:center;gap:5px}
.pm{display:inline-grid;place-items:center;width:calc(18px * var(--z));height:calc(18px * var(--z));border-radius:4px;border:1.5px solid var(--ink);font:800 calc(13px * var(--z))/1 var(--fd);background:#fff;flex:none}
.gc{font:600 calc(11px * var(--z)) var(--fd);color:var(--mut)}
.gf{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:5px;color:var(--mut)}.gf:hover{background:#fff}.gf .ic{width:13px;height:13px}
.ind{display:inline-block;width:calc(14px * var(--z));flex:none}
td.agg{font:600 calc(11px * var(--z)) var(--fd);direction:ltr;text-align:right}td.agg small{font:400 calc(9px * var(--z)) var(--fb);color:var(--mut);margin-inline-start:3px}
tr.tot td{position:sticky;bottom:0;z-index:5;background:var(--ink);color:#F5E9D3;font:600 calc(11px * var(--z)) var(--fd);border-color:#2C3A5A}tr.tot td.sk{z-index:7;background:var(--ink)}tr.tot td small{color:#AEB7CC;font:400 calc(9px * var(--z)) var(--fb);margin-inline-start:3px}
.pager{display:flex;align-items:center;justify-content:center;gap:5px;padding:6px 10px;font-size:11px;color:var(--mut);flex:none;background:var(--bg);border-top:1px solid var(--line)}
.pager button{min-width:28px;height:28px;border-radius:8px;background:#fff;border:1px solid var(--line);font:700 12px var(--fd)}.pager button.on{background:var(--ink);color:#fff;border-color:var(--ink)}.pager button:disabled{opacity:.35}
.pager .more{padding:0 14px}
/* menus & popups */
.pop{position:fixed;z-index:50;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(21,33,59,.22);padding:6px;min-width:200px;font-size:12px}
.pop .mi{display:flex;align-items:center;gap:8px;width:100%;padding:7px 8px;border-radius:8px;text-align:start;font-weight:600}.pop .mi:hover{background:var(--soft)}.pop .mi.on{background:var(--ink);color:#fff}
.pop hr{border:0;border-top:1px solid var(--soft);margin:4px 0}.pop .row{display:flex;gap:4px}.pop .row .mi{justify-content:center}
.bulk{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:5px;background:var(--ink);color:#fff;border-radius:14px;padding:6px 8px;box-shadow:0 8px 24px rgba(21,33,59,.3);max-width:calc(100vw - 20px);overflow-x:auto}
.bulk b{font:700 14px var(--fd);color:var(--acc)}.bulk span{font-size:11px;white-space:nowrap}
.bulk button{display:inline-flex;align-items:center;gap:4px;padding:5px 9px;border-radius:9px;background:rgba(255,255,255,.1);font-size:11px;font-weight:600;white-space:nowrap}.bulk button.hi{background:var(--acc);color:var(--ink)}.bulk button.x{background:none;color:#AEB7CC}

/* bank 6: 3-level tabs, narrow code, one-press sort, copy & export */
.tb .dv{font-style:normal;font-size:9px;opacity:.7}
.tabs2{display:flex;align-items:center;gap:5px;padding:7px 10px 2px;flex-wrap:wrap}
.tabs2 .lv{font-size:11px;color:var(--mut);font-weight:600}
.t2{display:inline-flex;align-items:baseline;gap:4px;height:26px;padding:0 10px;border-radius:99px;border:1px solid var(--line);background:#fff;font-size:11px;font-weight:600}
.t2 b{font:700 12px var(--fd);color:var(--c,var(--ink))}
.t2.on{background:var(--c,var(--ink));border-color:var(--c,var(--ink));color:#fff}.t2.on b{color:#fff}
.t2.z{opacity:.4}
.fc{min-width:0!important;width:calc(86px * var(--z))}
.code{font:700 calc(11.5px * var(--z)) var(--fd);text-decoration:none;display:inline-flex;align-items:baseline;gap:2px;padding:1px 3px;border-radius:5px;user-select:text;-webkit-user-select:text;cursor:copy}
.code i{font-style:normal;font-size:.78em;color:var(--c)}
.code:hover{background:var(--soft)}
.cpall{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:5px;color:var(--mut)}
.cpall .ic{width:13px;height:13px}.cpall:hover{background:var(--soft);color:var(--ink)}
.ar0{font-size:.8em;color:#C9C1B2;font-weight:400}
.hl:hover .ar0{color:var(--acc)}
.flip{height:22px;padding:0 8px;border-radius:6px;background:#fff;border:1px solid var(--line);font-size:11px;font-weight:700;color:var(--ink)}
.gsw{display:inline-flex;align-items:center;gap:2px;font-size:11px;color:var(--mut)}
.gsw button{height:22px;padding:0 7px;border-radius:6px;font-size:11px;font-weight:600;color:var(--mut)}
.gsw button.on,.gsw .dir{background:#fff;border:1px solid var(--line);color:var(--ink)}
.gsd{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:4px;font-size:10px;color:var(--acc);background:#fff;border:1px solid var(--line)}
tr.dr{cursor:pointer}
.tl.hi{background:var(--ink);color:#fff;border-color:var(--ink)}
#xpc{font-style:normal;font:700 10px var(--fd);background:var(--acc);color:var(--ink);border-radius:99px;padding:0 5px}
#xpc:empty{display:none}
.pop .xh{display:flex;gap:7px;align-items:flex-start;padding:6px 8px 8px;font-size:12px;color:var(--ink);border-bottom:1px solid var(--soft);margin-bottom:4px}
.pop .xh .ic{width:15px;height:15px;flex:none;margin-top:2px}
.pop .xh small{display:block;color:var(--mut);font-size:10.5px}
.pop.xp{min-width:290px}
.pop .mi small{color:var(--mut);font-weight:400;margin-inline-start:auto}
.pop .mi.big{align-items:flex-start;padding:8px}
.pop .mi.big span{display:flex;flex-direction:column;gap:1px;flex:1}
.pop .mi.big small{margin:0;font-size:10.5px}
.pop .mi .ic{width:16px;height:16px;flex:none}
.pop kbd{font:600 10px var(--fd);border:1px solid var(--line);border-radius:4px;padding:1px 4px;color:var(--mut)}
@media print{.rl,.hd,.tabs2,.bar,.qk,.chips,.sum,.pan,.handle,.pager,.bulk,#layer,.toast,.mn,.xp,.rx,.cpall,input{display:none!important}.tw{overflow:visible!important;max-height:none!important}.main{display:block!important}th,td{position:static!important}}

/* v7: titles over columns, auto row groups */
thead tr.g th.gh{cursor:grab;padding:0 4px}thead tr.g th.gh .ghb{display:flex;align-items:center;justify-content:center;gap:2px}
thead tr.g th.gh .gm{opacity:.45;color:#F5E9D3;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:4px}thead tr.g th.gh .gm .ic{width:13px;height:13px}thead tr.g th.gh:hover .gm{opacity:1}
thead tr.g th.nt{background:#3A4767}thead tr.g th .fn{font:500 10px var(--fb);opacity:.7;margin-inline-start:5px}
thead tr.g th.over{box-shadow:inset 0 0 0 2px var(--acc);background:#2C3A5A}
.pop .mlab{font-size:10.5px;color:var(--mut);font-weight:700;padding:4px 8px 2px}.pop .cw{display:flex;flex-wrap:wrap;gap:4px;padding:2px 4px}.pop{max-height:calc(100vh - 16px);overflow:auto}.bk.mob .pop{min-width:250px;max-width:300px}.pop .cw .mi{width:auto;flex:none;padding:5px 9px;border:1px solid var(--soft)}
.aut{display:flex;gap:8px;align-items:flex-start;margin:6px;padding:8px;border:1px solid var(--line);border-radius:10px;background:#FBF8F2;cursor:pointer}.aut input{margin-top:2px;accent-color:var(--ink)}.aut span{display:flex;flex-direction:column;gap:2px;font-size:12px}.aut small{color:var(--mut);font-size:10.5px;line-height:1.5}
.gnow{display:inline-flex;align-items:center;gap:4px;background:#FDF0DA;border:1px solid #F3D9A8;border-radius:8px;padding:1px 4px 1px 8px;font-size:11px}.gnow .ic{width:13px;height:13px;color:#7A5A12}.gnow .x0{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:5px;color:#7A5A12}.gnow .x0:hover{background:#fff}.gnow .x0 .ic{width:11px;height:11px}
.cbar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:4px 6px 8px;padding:7px 8px;background:var(--ink);color:#F5E9D3;border-radius:10px;font-size:11.5px}
.cbar .a{background:var(--acc);color:var(--ink);font-weight:700;border-radius:7px;padding:4px 9px;font-size:11.5px}.cbar select{height:26px;border-radius:7px;border:0;font:600 11px var(--fb);max-width:130px}.cbar .gf{color:#F5E9D3}.cbar .gf:hover{background:#2C3A5A}
.cgb{margin:4px 4px 8px;border:1px solid var(--line);border-radius:10px;background:#fff;padding:3px}.cgb.fo{background:#FBF8F2}
.cgh{display:flex;align-items:center;gap:3px;padding:2px}.cgh input{flex:1;min-width:0;height:26px;border:1px solid transparent;border-radius:6px;padding:0 6px;font:700 12.5px var(--fb);color:var(--ink);background:#F4EEE3}.cgh input:focus{border-color:var(--acc);background:#fff;outline:0}.cgh em{font:600 11px var(--fd);font-style:normal;color:var(--mut)}
.gx2{width:22px;height:22px;border-radius:6px;background:var(--ink);color:var(--acc);font:700 14px/1 var(--fd);flex:none}
.nd.cr .cn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nd.cr .mk{flex:none}.nd.cr.hid .cn{color:#B9B2A4;text-decoration:line-through}
.eye{display:inline-grid;place-items:center;width:22px;height:20px;border-radius:5px;color:#B9B2A4}.eye.on{color:var(--ink)}.eye .ic{width:14px;height:14px}.eye:hover{background:var(--soft)}
.bk.mob .pan{position:fixed;top:var(--bank-top,0px);bottom:0;height:auto;max-height:none}.bk.mob .handle{position:fixed}
.cbar select{flex:1;min-width:0}
/* ===== bank8 shared ===== */
.lgp{display:inline-flex;align-items:center;gap:6px}
/* ===== look 1: هادي ومريح ===== */
.bk{--bg:#FAF7F1;--pw:320px;font-size:13.5px}
.bk .hd{padding:10px 16px;gap:14px}
.bk .hd .tabs{gap:6px}
.bk .tb{padding:6px 12px;border-radius:10px;font-size:12px;background:rgba(255,255,255,.06)}
.bk .tb b{font-size:15px}
.bk .tb.on{background:#fff;color:var(--ink);box-shadow:0 2px 10px rgba(0,0,0,.25)}
.bk .bar{padding:12px 16px 8px;gap:10px}
.bk .srch{height:42px;border-radius:12px;font-size:13px;border-width:1.5px}
.bk .srch input{font-size:13.5px}
.bk .srch:focus-within{border-color:var(--acc);box-shadow:0 0 0 3px rgba(240,166,58,.18)}
.bk .tl{height:42px;padding:0 14px;border-radius:12px;font-size:13px}
.bk .tl[data-a="panel"]{background:var(--ink);color:#fff;border-color:var(--ink)}
.bk .tl[data-a="panel"].on{background:#fff;color:var(--ink);border-color:var(--ink)}
.bk .lgp{position:relative;flex-direction:column;align-items:stretch;gap:2px}
.bk .lgp:before{content:attr(data-cap);font-size:10.5px;font-weight:700;color:var(--mut);padding-inline-start:4px;line-height:1}
.bk .seg,.bk .zm{height:34px}
.bk .bar{align-items:flex-end}
.bk .qk{padding:2px 16px 10px;gap:7px;align-items:center}
.bk .qk:before{content:"فلاتر سريعة";flex:none;font-size:11px;font-weight:700;color:var(--mut);margin-inline-end:2px}
.bk .qc{height:34px;padding:0 13px;font-size:12px;gap:6px;border-width:1.5px}
.bk .qc b{font-size:14px}
.bk .chips{padding:0 16px 10px;gap:7px}
.bk .chip{height:30px;padding:0 6px 0 12px;font-size:12px}
.bk .sum{margin:0 16px 10px;padding:9px 14px;background:#fff;border:1px solid var(--line);border-radius:12px;gap:16px;font-size:12px}
.bk .sum b{font-size:15px}
.bk .tabs2{padding:10px 16px 4px}
.bk .t2{height:32px;padding:0 13px;font-size:12px}
.bk .main{border-top:0;margin:0 16px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}
.bk .pager{padding:10px 16px;background:var(--bg);border-top:0}
.bk .pager button{min-width:34px;height:34px}
/* table: calmer lines, taller rows, zebra, soft titles */
.bk table{font-size:calc(13px * var(--z))}
.bk th,.bk td{border-inline-start-color:transparent;border-bottom-color:#F1ECE2;padding:0 calc(10px * var(--z))}
.bk tr.dr td,.bk tr.gr td{height:calc(40px * var(--z))}
.bk thead tr.g th{height:calc(28px * var(--z));background:#EEF1F7;color:var(--ink);font-size:calc(11.5px * var(--z));border-inline-start:1px solid #fff;border-bottom:0}
.bk thead tr.g th.col,.bk thead tr.g th.nt{background:#E4E9F3}
.bk thead tr.g th.gh .gm{color:var(--ink)}
.bk .gx{background:#fff;color:var(--ink)}
.bk thead tr.c th{top:calc(28px * var(--z));height:calc(38px * var(--z));background:#fff;border-bottom:2px solid var(--line);font-size:calc(12px * var(--z))}
.bk th.sub{background:#FDFBF7}
.bk tbody tr.dr:nth-child(even) td{background:#FCFAF6}
.bk tbody tr.dr:hover td{background:#FFF4E0}
.bk tr.sel td,.bk tbody tr.sel:nth-child(even) td{background:#FFEFD2}
.bk .code{font-size:calc(13px * var(--z))}
.bk tr.gr td{background:#F6F1E7;border-bottom:1px solid var(--line)}
.bk tr.tot td{height:calc(40px * var(--z))}
.bk .sk{box-shadow:-8px 0 10px -8px rgba(21,33,59,.25)}
/* panel: bigger sections and a jump strip on top */
.bk .ph{padding:12px 14px}
.bk .ph b{font-size:16px}
.bk .sec{margin:10px 6px 0;border-radius:12px}
.bk .sech{padding:11px 12px;font-size:13.5px}
.bk .nd{min-height:34px;font-size:13px}
.bk .nd input{width:17px;height:17px}
.bk .pf button{height:42px;font-size:13px;border-radius:11px}
.jmp{gap:4px;padding:8px 10px 2px;border-bottom:1px solid var(--soft)}
.bk .jmp{display:flex}
.jmp button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:10px;font-size:11px;font-weight:700;color:var(--mut);position:relative}
.jmp button .ic{width:18px;height:18px}
.jmp button.on{background:var(--acc2);color:var(--ink)}
.jmp button i{position:absolute;top:2px;inset-inline-end:8px;font:700 9.5px/15px var(--fd);font-style:normal;min-width:15px;height:15px;border-radius:99px;background:var(--acc);color:var(--ink);padding:0 3px}
/* mobile, look 1: search on top, then one sliding row of tools (captions beside them) */
.bk.mob .bar{padding:10px 12px 6px;gap:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;align-items:center}
.bk.mob .bar::-webkit-scrollbar{display:none}
.bk.mob .srch{position:absolute;inset-inline:12px;top:0;height:42px}
.bk.mob .bar{position:relative;padding-top:58px}
.bk.mob .tl{flex:none;height:38px}
.bk.mob .tl .t{display:inline}
.bk.mob .lgp{flex-direction:row;align-items:center;flex:none;gap:4px}
.bk.mob .lgp:before{font-size:10px}
.bk.mob .seg,.bk.mob .zm{height:38px}
.bk.mob .qk,.bk.mob .chips{padding-inline:12px}
.bk.mob .qk{padding-bottom:8px}
.bk.mob .qc{height:auto}
.bk.mob .sum{margin:0 12px 8px;gap:10px;padding:7px 10px}
.bk.mob .main{margin:0;border-radius:0;border-inline:0}.bk.mob.wrap{height:auto;min-height:0}.bk.mob .main{flex:none;height:calc(100dvh - var(--bank-top,60px) - 52px);min-height:360px}
.bk.mob .hd{padding:8px 12px}
.bk.mob .tb{padding:5px 10px}

/* ===== look 1 · v2 of the look: big clear tiles (same nodes) ===== */
#tstrip{display:none}
.bk #tstrip{display:block;background:#fff;border-bottom:1px solid var(--line);padding:12px 16px}
.bk #tstrip .tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0;max-width:880px}
.bk #tstrip .tb{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 14px 10px;border-radius:14px;background:#FBF8F2;border:1.5px solid var(--line);color:var(--mut);font-size:12.5px;font-weight:700;box-shadow:none;position:relative;overflow:hidden;text-align:start}
.bk #tstrip .tb:before{content:"";position:absolute;right:0;top:0;bottom:0;width:4px;background:var(--c)}
.bk #tstrip .tb b{font:800 26px/1.1 var(--fd);color:var(--c)}
.bk #tstrip .tb:hover{border-color:var(--c)}
.bk #tstrip .tb.on{background:var(--ink);border-color:var(--ink);color:#F5E9D3;box-shadow:0 6px 18px rgba(21,33,59,.18)}
.bk #tstrip .tb.on b{color:var(--acc)}
.bk #tstrip .tb.on:before{background:var(--acc)}
.bk #tstrip .tb .dv{position:absolute;top:10px;inset-inline-end:12px}
.bk #tstrip .tb.zero{opacity:.45}
.bk .hd{padding:12px 16px}
.bk .hd .lg{font-size:21px}
.bk .hd .nm{font-size:14px;color:#E7DCC6}
.bk .hd .nm b{font-size:18px;color:var(--acc)}
.bk .tabs2{background:#fff;padding:0 16px 12px;border-bottom:1px solid var(--line)}
/* quick filters: tiles with the number on top */
.bk .qk{padding:12px 16px 10px;gap:8px}
.bk .qk:before{align-self:center}
.bk .qc{height:auto;flex-direction:column;align-items:flex-start;gap:0;padding:7px 14px 7px 12px;border-radius:12px;min-width:92px;border-width:1.5px;font-size:12px;position:relative;overflow:hidden}
.bk .qc:after{content:"";position:absolute;right:0;top:0;bottom:0;width:4px;background:var(--c)}
.bk .qc b{font:800 18px/1.15 var(--fd)}
.bk .qc:hover{background:#FFFBF3}
.bk .qc.on{box-shadow:0 4px 14px rgba(21,33,59,.15)}
/* the sum: three stat cards, then the sort line */
.bk .sum{background:transparent;border:0;padding:0;margin:0 16px 12px;gap:10px}
.bk .sum>span:nth-child(-n+3){display:flex;flex-direction:column;gap:1px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 14px;min-width:130px;font-size:11.5px;font-weight:700}
.bk .sum>span:nth-child(-n+3) b{font:800 19px/1.2 var(--fd);order:-1}
.bk .sum>span:first-child{background:var(--acc2);border-color:#F3D7A6}
.bk .sum>span:nth-child(4){background:#fff;border:1px dashed var(--line);border-radius:99px;padding:6px 12px}
.bk .sum .flip{height:32px;padding:0 12px;border-radius:99px;background:var(--ink);color:#fff;font-weight:700}
.bk.mob #tstrip{padding:10px 12px}
.bk.mob #tstrip .tabs{gap:6px}
.bk.mob #tstrip .tb{padding:7px 8px;font-size:11px;border-radius:11px}
.bk.mob #tstrip .tb b{font-size:20px}
.bk.mob .qk{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-inline:12px}
.bk.mob .qc{min-width:84px;padding:5px 10px}
.bk.mob .qc b{font-size:16px}
.bk.mob .sum{margin:0 12px 8px;gap:6px}
.bk.mob .sum>span:nth-child(-n+3){min-width:0;flex:1;padding:6px 9px;font-size:10.5px}
.bk.mob .sum>span:nth-child(-n+3) b{font-size:15px}
.bk.mob .sum{flex-wrap:wrap}
.bk.mob .sum>span:nth-child(-n+3){flex:1 1 28%}
.bk.mob .sum>span:nth-child(4){flex:1 1 60%;order:5}
.bk.mob .sum .flip{order:6}
.bk.mob .sum .sp{display:none}

/* ===== tidy (5/12) ===== */
/* the plot map: the same text sizes as the site */
/* quick filters: three titled groups in one row */
.bk .qk{display:flex;gap:12px;padding:12px 16px;align-items:stretch;overflow-x:auto}
.bk .qk:before{display:none}
.bk .qg{flex:none;background:#fff;border:1px solid var(--line);border-radius:14px;padding:7px 10px 10px}
.bk .qgt{display:block;font:700 11.5px var(--fb);color:var(--mut);padding:0 2px 6px}
.bk .qgb{display:flex;gap:7px}
.bk .qc{background:#FBF8F2;min-width:96px}
.bk .qc.on{background:var(--c);color:#fff}
.bk .qc.on b{color:#fff}
/* header: slimmer, the count beside the name */
.bk .hd{padding:9px 16px}
.bk #tstrip{padding:12px 16px 14px}
.bk #tstrip .tabs{max-width:none;grid-template-columns:repeat(4,minmax(0,220px))}
/* the bar, stats and table share one left/right line */
.bk .bar{padding:12px 16px 2px}
.bk .sum{margin:2px 16px 12px}
.bk .chips{padding:0 16px 8px}
.bk .sum>span:nth-child(-n+3){min-width:150px}
/* mobile: groups slide side by side, tighter tiles */
.bk.mob #tstrip .tabs{grid-template-columns:repeat(4,minmax(0,1fr))}
.bk.mob .qk{padding:8px 12px;gap:8px}
.bk.mob .qg{padding:6px 8px 8px}
.bk.mob .qc{min-width:76px}
.bk.mob .bar{mask-image:linear-gradient(to left,#000 88%,transparent);-webkit-mask-image:linear-gradient(to left,#000 88%,transparent)}
/* the panel handle no longer sits on the row checkboxes: in the side margin on the computer, on the far edge on mobile */
.bk:not(.mob) .main{overflow:visible}
.bk:not(.mob) .tw{border-radius:14px}
.bk:not(.mob) .handle.shut{right:-17px;width:16px;border-radius:8px 0 0 8px}
.bk.mob .handle.shut{right:auto;left:0;border-radius:0 10px 10px 0;width:18px;height:54px}
.bk.mob .handle.shut svg{transform:scaleX(-1)}
/* rows fill the width: tabs, quick-filter groups, stats */
.bk #tstrip .tabs{grid-template-columns:repeat(4,minmax(0,1fr))}
.bk:not(.mob) .qg{flex:1 1 0}
.bk:not(.mob) .qg:nth-child(1),.bk:not(.mob) .qg:nth-child(2){flex-grow:3}
.bk:not(.mob) .qg:nth-child(3){flex-grow:2}
.bk:not(.mob) .qgb .qc{flex:1}
.bk:not(.mob) .sum>span:nth-child(-n+3){flex:1 1 0;max-width:260px}
.bk.mob .handle.shut{top:auto;bottom:150px}
/* quick filters inside the panel */
.pqg{padding:4px 4px 8px}
.pqg .qgt{display:block;font:700 11.5px var(--fb);color:var(--mut);padding:2px 2px 6px}
.pqb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#pan .qc{height:auto;flex-direction:column;align-items:flex-start;gap:0;padding:6px 10px;border-radius:11px;background:#FBF8F2;border:1.5px solid var(--line);font-size:11.5px;position:relative;overflow:hidden;min-width:0}
#pan .qc:after{content:"";position:absolute;right:0;top:0;bottom:0;width:4px;background:var(--c)}
#pan .qc b{font:800 16px/1.15 var(--fd)}
#pan .qc.on{background:var(--c);border-color:var(--c);color:#fff}#pan .qc.on b{color:#fff}

/* dashboard: the price-review strip on top */
.prcgo{display:flex;align-items:center;gap:10px;width:calc(100% - 32px);margin:12px 16px 0;padding:10px 14px;border-radius:14px;background:#EEE8F7;border:1.5px solid #CDBDEA;color:#4B2F86;text-align:start}
.prcgo b{font:700 14px var(--fd)}.prcgo small{display:block;font-size:11.5px;color:#6D4BB0}.prcgo .ic{width:20px;height:20px}.prcgo .ch{margin-inline-start:auto}
.bk.mob .prcgo{width:calc(100% - 24px);margin:10px 12px 0}
.ln{cursor:pointer}
`;

export function createBank(api) {
  // 6/12: K = إعدادات خانة تانية (الطلبات، الخدمات، العملاء…) بنفس المحرك. من غيرها = بنك القطع زي ما هو.
  const K = api.cfg || {};
  const host = document.createElement('div');
  const SR = host.attachShadow({ mode: 'open' });
  SR.innerHTML = `<style>${BANK_CSS}</style><div class="bk wrap" id="wrap">
<button class="prcgo" id="prcgo" data-a="prc" hidden></button>
<div id="tstrip"><div class="tabs" id="tabs"></div></div>
<div class="tabs2" id="tabs2" hidden></div>
<div class="bar">
  <label class="srch"><svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" placeholder="دوّر: كود، حي، بائع، مصدر…" autocomplete="off"></label>
  <button class="tl" data-a="panel" id="pbtn"><svg class="ic" viewBox="0 0 24 24"><path d="M4 5h16l-6 8v5l-4 2v-7z"/></svg><span class="t">فرز وفلتر</span><i id="fcnt" hidden></i></button>
  <span class="lgp" data-cap="الحجم"><span class="zm" title="الزوم (وكمان Ctrl + العجلة، أو صباعين على الموبايل)"><button data-z="-1">−</button><span id="zv" class="num">100%</span><button data-z="1">+</button></span></span>
  <span class="lgp" data-cap="العرض"><span class="seg" id="mode"></span></span>
  <span class="lgp" data-cap="الأرقام"><span class="seg" id="nfmt" title="شكل الأرقام: مختصر أو كامل"></span></span>
  <button class="tl hi" data-a="export"><svg class="ic" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span class="t">انسخ وصدّر</span><i id="xpc"></i></button>
</div>
<div class="qk" id="qk"></div>
<div class="chips" id="chips"></div>
<div class="sum" id="sum"></div>
<div class="main" id="main">
  <aside class="pan" id="pan"></aside>
  <button class="handle" id="handle" data-a="panel" title="فرز وفلتر"></button>
  <div class="tw" id="tw"><table id="tbl"></table></div>
</div>
<div class="pager" id="pager"></div>
<div class="bulk" id="bulk" hidden></div>
</div>`;
  const WRAP = SR.getElementById('wrap');
  const kc = new AbortController();
  const inField = (e) => { const t = e.composedPath()[0]; return !!(t && t.closest && t.closest('input,textarea,select')); };
  const onKey = (fn) => document.addEventListener('keydown', (e) => { if (!host.isConnected || api.sheetOpen()) return; fn(e); }, { signal: kc.signal });
  const $ = (s) => SR.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => (n == null || isNaN(n) ? '' : Math.round(n).toLocaleString('en-US').replace(/,/g, '.'));
  // money is stored in thousands: short = 2.345._ , full = 2.345.116
  const money = (k, full) => (k == null || isNaN(k) ? '' : !full && S.short ? '\u2066' + fmt(k) + '._\u2069' : fmt(k * 1000));
  const ZN = { Q: 'القادسية', A: 'الأمل', N: 'غير معروفة' };
  const MS = { card: 'بطاقة', review: 'تحتاج مراجعة', nomatch: 'مش متطابقة', multi: 'أكتر من تطابق', incomplete: 'ناقص المكان', nocard: 'من غير بطاقة' };
  const ST = K.ST || { pub: ['منشورة', '#2F6B47'], rev: ['تحت التوثيق والمراجعة', '#B7791F'], price: ['مراجعة السعر', '#6D4BB0'], pend: ['مستنية', '#B7791F'], sold: ['اتباعت', '#22335A'], hid: ['مخفية', '#6B7385'], held: ['مستخبية لحد التوثيق', '#8A6D3B'], rej: ['مرفوضة', '#B4441F'], arch: ['الأرشيف', '#6B7385'] };
  const PC = { deal: ['لقطة', '#2F6B47', '#E4F0E8'], norm: ['عادية', '#5D6578', '#F1ECE3'], over: ['أوفر ريتد', '#B4441F', '#F8E6DF'], bomb: ['قنبلة', '#6D4BB0', '#EEE8F7'] };
  const TIERS = [209, 276, 350, 400, 450, 500];
  const QD = [8, 9, 10, 12, 17, 20, 22, 23], AD = [28, 29, 30, 31, 32, 33, 35, 36];
  const pd = (s) => (s ? new Date(2000 + +s.slice(0, 2), +s.slice(2, 4) - 1, +s.slice(4, 6), +s.slice(6, 8), +s.slice(8, 10)) : null);
  const dd = (d) => (d ? `${d.getDate()}/${d.getMonth() + 1}` : '');
  const DAYS = ['النهارده', 'امبارح', 'آخر أسبوع', 'آخر شهر', 'أقدم'];
  const dayB = (d) => { if (!d) return '—'; const t = new Date(); t.setHours(0, 0, 0, 0); const x = (t - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5; return x <= 0 ? DAYS[0] : x === 1 ? DAYS[1] : x < 7 ? DAYS[2] : x < 31 ? DAYS[3] : DAYS[4]; };

  let P = [];
  // a row from the desk (see bankRows in desk-ui.js): money in thousands, dates as Date
  function prep(x) {
    x.area = x.af || x.ao || null;
    x.ppm = x.price && x.area ? (x.price * 1000) / x.area : null;
    return x;
  }

  const IC = {
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>', img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 9"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="m15 6-6 6 6 6"/>', dots: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    funnel: '<path d="M4 5h16l-6 8v5l-4 2v-7z"/>', hide: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3 3.6M6.6 6.6C4 8.3 2 12 2 12s4 6 10 6c1.7 0 3.2-.4 4.5-1"/>',
    pub: '<path d="M12 19V5M6 11l6-6 6 6"/>', sold: '<path d="M20 12 12 20 3 11V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', grp: '<path d="M4 6h16M8 12h12M8 18h12"/><path d="M4 10v8"/>', srch: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    up: '<path d="m6 15 6-6 6 6"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/>', prn: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>', down: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
  };
  const ico = (k) => `<svg class="ic" viewBox="0 0 24 24">${IC[k]}</svg>`;
  const PAID_R = [[0, 800, 'أقل من 800._'], [800, 1200, '800._ – 1.200._'], [1200, 1800, '1.200._ – 1.800._'], [1800, 2500, '1.800._ – 2.500._'], [2500, 1e12, 'فوق 2.500._']];
  // شرايح نص مليون (بالآلاف): للتجميع والفلتر على المطلوب والسعر الكلي
  const PB_R = [[0, 1000, 'لحد مليون'], [1000, 1500, 'لحد مليون ونص'], [1500, 2000, 'لحد 2 مليون'], [2000, 2500, 'لحد 2 مليون ونص'], [2500, 3000, 'لحد 3 مليون'], [3000, 3500, 'لحد 3 مليون ونص'], [3500, 4000, 'لحد 4 مليون'], [4000, 1e12, 'فوق 4 مليون']];
  const pband = (v) => (v == null ? 'من غير رقم' : (PB_R.find((r) => v > r[0] && v <= r[1]) || PB_R[PB_R.length - 1])[2]);
  const PPM_R = [[0, 3000, 'أقل من 3.000'], [3000, 5000, '3.000 – 5.000'], [5000, 7000, '5.000 – 7.000'], [7000, 1e12, 'فوق 7.000']];
  const AO_R = [[0, 200, 'أقل من 200'], [200, 300, '200 – 300'], [300, 400, '300 – 400'], [400, 1e9, 'فوق 400']];
  const REM_R = [[0, 300, 'أقل من 300._'], [300, 600, '300._ – 600._'], [600, 1e9, 'فوق 600._']];
  const buck = (v, R, none = 'من غير رقم') => (v == null ? none : (R.find((r) => v >= r[0] && v < r[1]) || R[R.length - 1])[2]);
  const dName = (x) => (!x.al ? 'غير مخصصة' : x.d ? 'الحي ' + x.d : '—');

  // ---------- columns: main columns first by importance; each can open its sub-columns ----------
  const OUT = K.OUT || { place: 'المكان', size: 'المساحة', money: 'الفلوس', work: 'الشغل', map: 'المخطط', more: 'المصدر والتواريخ', files: 'الملفات' };
  const C = K.C || [
    { k: 'code', t: 'الكود', fix: 1, sv: (x) => x.code },
    { k: 'd', g: 'place', t: 'الحي', subs: ['z', 'nb'], fv: dName, sv: (x) => (x.al ? x.d || 999 : 1000), grp: 1 },
    { k: 'area', g: 'size', t: 'المساحة', subs: ['ao'], num: 1, sv: (x) => x.area, fv: (x) => (!x.area ? '—' : TIERS.includes(x.area) ? String(x.area) : 'أخرى'), f: (x) => fmt(x.area), agg: 'avg', grp: 1 },
    { k: 'paid', g: 'money', t: 'المطلوب', subs: ['pc', 'band'], num: 1, sv: (x) => x.paid, fv: (x) => pband(x.paid), f: (x) => money(x.paid), m: 1, agg: 'avg', grp: 1 },
    { k: 'price', g: 'money', t: 'السعر الكلي', subs: ['rem'], num: 1, sv: (x) => x.price, fv: (x) => pband(x.price), f: (x) => money(x.price), m: 1, agg: 'avg' },
    { k: 'ppm', g: 'money', t: 'سعر المتر', num: 1, sv: (x) => x.ppm, fv: (x) => buck(x.ppm, PPM_R), f: (x) => fmt(x.ppm), agg: 'avg' },
    { k: 'st', g: 'work', t: 'الحالة', subs: ['hold', 'ver', 'miss'], fv: (x) => ST[x.st][0], f: (x) => `<span class="st" style="--c:${ST[x.st][1]}">${ST[x.st][0]}</span>`, grp: 1 },
    { k: 'reqs', g: 'work', t: 'الطلبات', num: 1, sv: (x) => x.reqs, fv: (x) => (x.reqs ? 'عليها طلبات' : 'مفيش طلبات'), f: (x) => `<button class="rq ${x.reqs ? '' : 'z'}" data-a="rowx" data-id="${x.id}">${x.reqs}</button>`, agg: 'sum' },
    { k: 'ms', g: 'map', t: 'البطاقة', subs: ['cat', 'pts', 'trs', 'view', 'facade'], fv: (x) => MS[x.ms] || '—', f: (x) => (x.ms === 'card' ? '<span class="ok">✓ بطاقة</span>' : x.ms ? `<span class="mut">${MS[x.ms]}</span>` : ''), grp: 1 },
    { k: 'src', g: 'more', t: 'المصدر', subs: ['typ'], fv: (x) => x.src, grp: 1 },
    { k: 'cr', g: 'more', t: 'اتضافت', subs: ['pub'], sv: (x) => x.cr, fv: (x) => dayB(x.cr), f: (x) => `<span class="num" title="${x.cr ? x.cr.toLocaleString('ar-EG') : ''}">${dd(x.cr)}</span>`, grp: 1 },
    { k: 'files', g: 'files', t: 'الملفات', f: (x) => `<span class="lks"><button class="lk ${x.letter ? '' : 'off'}" data-a="letter" data-id="${x.id}" title="الإخطار">${ico('doc')}</button><button class="lk ${x.photo ? '' : 'off'}" data-a="photo" data-id="${x.id}" title="الصورة">${ico('img')}</button><button class="lk ${x.ms === 'card' ? '' : 'off'}" data-a="card" data-id="${x.id}" title="البطاقة">${ico('map')}</button><button class="lk ${x.st === 'pub' ? '' : 'off'}" data-a="site" data-id="${x.id}" title="الموقع">${ico('web')}</button></span>` },
    // sub-columns
    { k: 'z', t: 'المنطقة', sub: 1, fv: (x) => ZN[x.z], grp: 1 },
    { k: 'nb', t: 'المجاورة', sub: 1, num: 1, sv: (x) => x.nb, fv: (x) => (x.nb ? 'مجاورة ' + x.nb : '—'), f: (x) => x.nb || '' },
    { k: 'ao', t: 'الأصل', sub: 1, num: 1, sv: (x) => x.ao, fv: (x) => buck(x.ao, AO_R, '—'), f: (x) => fmt(x.ao), agg: 'avg' },
    { k: 'pc', t: 'التصنيف', sub: 1, fv: (x) => (x.pc ? PC[x.pc][0] : '—'), f: (x) => (x.pc ? `<span class="tag" style="--c:${PC[x.pc][1]};--b:${PC[x.pc][2]}">${PC[x.pc][0]}</span>` : ''), grp: 1 },
    { k: 'band', t: 'النطاق', sub: 1, num: 1, sv: (x) => x.bmax, f: (x) => (x.bmax ? (x.bmin ? money(x.bmin) + ' – ' : '≤ ') + money(x.bmax) : '') },
    { k: 'rem', t: 'المتبقي', sub: 1, num: 1, sv: (x) => x.rem, fv: (x) => buck(x.rem, REM_R), f: (x) => money(x.rem), m: 1, agg: 'avg' },
    { k: 'hold', t: 'عند مين', sub: 1, fv: (x) => x.hn || 'مش عند حد', f: (x) => (x.hn ? `<button class="lnk" data-a="hold" data-id="${x.id}">${x.hk === 'verify' ? 'توثيق' : 'عرض'} · ${esc(x.hn)}</button>` : ''), grp: 1 },
    { k: 'ver', t: 'موثقة', sub: 1, fv: (x) => (x.ver ? 'موثقة' : 'مش موثقة'), f: (x) => (x.ver ? '<span class="ok">✓</span>' : '<span class="mut">✗</span>'), agg: 'cnt', grp: 1 },
    { k: 'miss', t: 'البيانات', sub: 1, fv: (x) => (x.miss ? 'ناقصة' : 'كاملة'), f: (x) => (x.miss ? '<span class="no">ناقصة</span>' : '<span class="mut">كاملة</span>'), agg: 'cnt', grp: 1 },
    { k: 'cat', t: 'الفئة', sub: 1, fv: (x) => (x.cat === 'main' ? 'رئيسي' : x.cat === 'in' ? 'داخلي' : '—'), grp: 1 },
    { k: 'pts', t: 'مميزة', sub: 1, sv: (x) => x.pts || 0, fv: (x) => (x.top ? '★ مميزة' : x.ms === 'card' ? 'مش مميزة' : '—'), f: (x) => (x.top ? `<span class="tag" style="--c:#7A5A12;--b:#FDF0DA">★ ${x.pts}</span>` : x.pts != null ? `<span class="mut">${x.pts}</span>` : '') },
    { k: 'view', t: 'قدامها', sub: 1, fv: (x) => (x.view ? x.view.split('، ') : ['—']), f: (x) => esc(x.view || '') },
    { k: 'facade', t: 'الواجهة', sub: 1, fv: (x) => x.facade || '—', f: (x) => esc(x.facade || '') },
    { k: 'trs', t: 'المميزات', sub: 1, fv: (x) => (x.trs && x.trs.length ? x.trs : ['من غير']), f: (x) => esc((x.trl || []).join('، ')) },
    { k: 'typ', t: 'النوع', sub: 1, fv: (x) => (x.al ? 'مخصصة' : 'غير مخصصة'), grp: 1 },
    { k: 'pub', t: 'اتنشرت', sub: 1, sv: (x) => x.pub, fv: (x) => (x.pub ? dayB(x.pub) : 'متنشرتش'), f: (x) => `<span class="num">${dd(x.pub)}</span>` },
    // filter-only keys
    { k: 'lnl', t: 'الإخطار', hidden: 1, fv: (x) => (x.letter ? 'فيه إخطار' : 'من غير إخطار') },
    { k: 'lnp', t: 'الصورة', hidden: 1, fv: (x) => (x.photo ? 'فيه صورة' : 'من غير صورة') },
    { k: '_mg', t: 'مجموعتي', hidden: 1, fv: (x) => S.mg.get(x.id) || 'من غير مجموعة' },
  ];
  const CK = Object.fromEntries(C.map((c) => [c.k, c]));
  C.forEach((c) => { if (!c.fv) c.fv = (x) => String(c.sv ? c.sv(x) : '—'); });
  const vals = (c, x) => { const v = c.fv(x); return Array.isArray(v) ? v : [v]; };
  const parentOf = (k) => C.find((c) => c.subs && c.subs.includes(k));
  const MAINS = C.filter((c) => !c.sub && !c.hidden && !c.fix).map((c) => c.k);
  // العناوين الكلية فوق العواميد: كل عنوان وتحته عواميده بالترتيب. المستخدم يغيّرها (يسمّي، يجمّع، يفك، يحرّك)
  const CG0 = () => Object.entries(OUT).map(([id, t]) => ({ id, t, cols: MAINS.filter((k) => CK[k].g === id) }));
  const HIDE0 = K.HIDE0 || ['pc', 'pts']; // ملهاش لازمة في الجدول: مخفية من الأول، وترجع من "العواميد"
  let GID = 0;
  const gOf = (k) => S.cg.find((g) => g.cols.includes(k)) || (parentOf(k) ? gOf(parentOf(k).k) : null);
  const orderNow = () => S.cg.flatMap((g) => g.cols);
  // التجميع التلقائي للصفوف: بالحي لما تفلتر بالحي، وبشرايح نص مليون لما ترتب بالمطلوب أو السعر الكلي
  const autoG = K.autoG ? () => (S.autoG ? K.autoG(S) : []) : () => { if (!S.autoG) return []; const g = []; if (S.F.d && S.F.d.size > 1) g.push('d'); const s = S.sorts[0]; if (s && (s.k === 'paid' || s.k === 'price')) g.push(s.k); return g; };
  // groups start folded (one summary row each, with count and averages); a tap opens one; افرد الكل / اطوي الكل
  const isOpen = (id) => (S.gdef === 'open') !== S.tog.has(id);
  const effG = () => (S.G.length ? S.G : autoG());

  const QK = K.QK || [
    ['top', '★ مميزة', (x) => x.top, '#7A5A12'], ['deal', 'لقطة', (x) => x.pc === 'deal', '#2F6B47'], ['over', 'أوفر ريتد', (x) => x.pc === 'over', '#B4441F'],
    ['miss', 'ناقصة', (x) => x.miss, '#B4441F'], ['reqs', 'عليها طلبات', (x) => x.reqs > 0, '#15213B'], ['card', 'ليها بطاقة', (x) => x.ms === 'card', '#2F6B47'],
    ['unver', 'مش موثقة', (x) => !x.ver, '#B7791F'], ['noltr', 'من غير إخطار', (x) => !x.letter, '#6B7385'],
  ];
  const GOPT = K.GOPT || [['d', 'الحي'], ['z', 'المنطقة'], ['st', 'الحالة'], ['pc', 'التصنيف'], ['area', 'المساحة'], ['paid', 'المطلوب'], ['src', 'المصدر'], ['hold', 'عند مين'], ['cat', 'الفئة'], ['ms', 'البطاقة'], ['cr', 'اتضافت'], ['ver', 'موثقة'], ['miss', 'البيانات'], ['typ', 'النوع']];
  const ZOOMS = [0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5];
  // tabs in 3 levels: الكل → (على الموقع / في الشغل / برّه الموقع) → the statuses inside each
  const TG = K.TG || [['all', 'الكل', null, 'var(--ink)'], ['site', 'على الموقع', ['pub'], '#2F6B47'], ['work', 'في الشغل', ['rev', 'price', 'pend'], '#B7791F'], ['out', 'برّه الموقع', ['sold', 'hid', 'held', 'rej', 'arch'], '#6B7385']];
  const stName = (k) => ST[k][0];

  // filter tree: general → specific → items (checkboxes)
  const TREE = K.TREE || [
    { t: 'المكان', ch: [{ t: 'القادسية', k: 'd', vals: QD.map((d) => 'الحي ' + d) }, { t: 'الأمل', k: 'd', vals: AD.map((d) => 'الحي ' + d) }, { t: 'تانية', k: 'd', vals: ['غير مخصصة', '—'] }, { t: 'المجاورة', k: 'nb' }] },
    { t: 'المساحة', ch: [{ t: 'بعد التقنين', k: 'area' }, { t: 'الأصل', k: 'ao' }] },
    { t: 'الفلوس', ch: [{ t: 'المطلوب', k: 'paid' }, { t: 'التصنيف', k: 'pc' }, { t: 'السعر الكلي', k: 'price' }, { t: 'المتبقي', k: 'rem' }, { t: 'سعر المتر', k: 'ppm' }] },
    { t: 'الشغل', ch: [{ t: 'الحالة', k: 'st' }, { t: 'عند مين', k: 'hold' }, { t: 'موثقة', k: 'ver' }, { t: 'البيانات', k: 'miss' }, { t: 'الطلبات', k: 'reqs' }] },
    { t: 'المخطط', ch: [{ t: 'البطاقة', k: 'ms' }, { t: 'الفئة', k: 'cat' }, { t: 'مميزة', k: 'pts' }, { t: 'المميزات', k: 'trs' }, { t: 'قدامها', k: 'view' }, { t: 'الواجهة', k: 'facade' }] },
    { t: 'المصدر والتواريخ', ch: [{ t: 'المصدر', k: 'src' }, { t: 'النوع', k: 'typ' }, { t: 'اتضافت', k: 'cr' }, { t: 'اتنشرت', k: 'pub' }] },
    { t: 'الملفات', ch: [{ t: 'الإخطار', k: 'lnl' }, { t: 'الصورة', k: 'lnp' }] },
  ];
  (function ids(ns, p) { ns.forEach((n, i) => { n.id = p + i; if (n.ch) ids(n.ch, n.id + '.'); }); })(TREE, 'n');
  const ORD = K.ORD || { paid: PB_R, price: PB_R, ppm: PPM_R, ao: AO_R, rem: REM_R };
  function allVals(k) {
    const s = new Set(); P.forEach((x) => vals(CK[k], x).forEach((v) => s.add(v)));
    let a = [...s];
    if (ORD[k]) { const o = ORD[k].map((r) => r[2]); a.sort((p, q) => (o.indexOf(p) + 1 || 99) - (o.indexOf(q) + 1 || 99)); }
    else if (k === 'area') a.sort((p, q) => (parseInt(p) || 9999) - (parseInt(q) || 9999));
    else if (k === 'nb') a.sort((p, q) => (parseInt(p.replace(/\D/g, '')) || 999) - (parseInt(q.replace(/\D/g, '')) || 999));
    else if (k === 'cr' || k === 'pub') a.sort((p, q) => (DAYS.indexOf(p) + 1 || 99) - (DAYS.indexOf(q) + 1 || 99));
    else if (k === 'st') { const o = Object.values(ST).map((s) => s[0]); a.sort((p, q) => o.indexOf(p) - o.indexOf(q)); }
    else a.sort((p, q) => P.filter((x) => vals(CK[k], x).includes(q)).length - P.filter((x) => vals(CK[k], x).includes(p)).length);
    return a;
  }
  const AV = {};
  const leavesOf = (n) => (n.k ? (n.vals || (AV[n.k] = AV[n.k] || allVals(n.k))).map((v) => ({ k: n.k, v })) : n.ch.flatMap(leavesOf));

  // ---------- state ----------
  const MQ = matchMedia('(max-width: 699px)');
  let mob = MQ.matches;
  const S = {
    q: '', F: {}, QF: new Set(), sorts: K.sort0 || [{ k: 'cr', d: -1 }], G: [], gdef: 'shut', tog: new Set(), fold: new Set(), xc: new Set(K.xc0 || ['paid']), xr: new Set(), hide: new Set(HIDE0),
    cg: CG0(), autoG: true, cmark: new Set(), short: true, gs: { by: 'name', d: 1 }, last: null, mode: 'pages', size: 50, page: 1, shown: 100, sel: new Set(), zoom: mob ? 0.9 : 1, pan: !mob, po: new Set(['n0', 'n1', 'n1.0']), ps: new Set(['sort', 'filter']), psq: '',
    mg: new Map(), mgs: [],
  };
  const can = (a) => api.can ? api.can(a) : (a === 'del' ? !api.ro && api.canDel : !api.ro);

  // ---------- pipeline ----------
  function pass(x, skip) {
    if (S.q) { const q = normQ(S.q); if (q && !(K.q ? K.q(x) : [x.code, ZN[x.z], dName(x), x.src, x.hn, ST[x.st][0], x.nb && 'مجاورة ' + x.nb, x.view, S.mg.get(x.id), x.q, (x.trs || []).join(' ')]).some((v) => v && String(v).toLowerCase().includes(q))) return false; }
    for (const k of S.QF) if (skip !== 'q:' + k && !QK.find((q) => q[0] === k)[2](x)) return false;
    for (const k in S.F) { if (skip === 'f:' + k || !S.F[k].size) continue; if (!vals(CK[k], x).some((v) => S.F[k].has(v))) return false; }
    return true;
  }
  const rowsNow = () => P.filter((x) => pass(x));
  function facet(k) { const m = new Map(); P.forEach((x) => { if (!pass(x, 'f:' + k)) return; vals(CK[k], x).forEach((v) => m.set(v, (m.get(v) || 0) + 1)); }); return m; }
  function cmp(c, p, q, d) { const g = c.sv || ((x) => vals(c, x)[0]); let x = g(p), y = g(q); if (x == null || x === '' || x === '—') return 1; if (y == null || y === '' || y === '—') return -1; if (x instanceof Date) { x = +x; y = +y; } return (x > y ? 1 : x < y ? -1 : 0) * d; }
  const sortRows = (a) => a.sort((p, q) => { for (const s of S.sorts) { const r = cmp(CK[s.k], p, q, s.d); if (r) return r; } return p.id - q.id; });
  function visCols() {
    const out = [CK.code];
    S.cg.forEach((g) => {
      const ks = g.cols.filter((k) => !S.hide.has(k)); if (!ks.length) return;
      if (S.fold.has(g.id)) { out.push(CK[ks[0]]); return; } // a folded title keeps its first column only
      ks.forEach((k) => { const c = CK[k]; out.push(c); if (S.xc.has(k) && c.subs) c.subs.forEach((s) => { if (!S.hide.has(s)) out.push(CK[s]); }); });
    });
    return out;
  }
  function groupSort(k, a) {
    const av = AV[k] || (AV[k] = allVals(k));
    if (S.gs.by === 'count') return a.sort((p, q) => (p[1].length - q[1].length) * S.gs.d);
    const so = S.sorts.find((x) => x.k === k), gd = so && !S.G.length ? so.d : S.gs.d;
    return a.sort((p, q) => gd * (k === '_mg' ? (p[0] === 'من غير مجموعة') - (q[0] === 'من غير مجموعة') || S.mgs.indexOf(p[0]) - S.mgs.indexOf(q[0]) : k === 'd' ? CK.d.sv(p[1][0]) - CK.d.sv(q[1][0]) : av.indexOf(p[0]) - av.indexOf(q[0])));
  }
  function buildItems(rows) {
    const out = [];
    const lvl = (rs, depth, path) => {
      const G = effG(); if (depth >= G.length) { rs.forEach((x) => { out.push({ x, depth }); if (S.xr.has(x.id)) out.push({ det: x, depth }); }); return; }
      const k = G[depth], m = new Map();
      rs.forEach((x) => { const v = vals(CK[k], x)[0]; if (!m.has(v)) m.set(v, []); m.get(v).push(x); });
      groupSort(k, [...m.entries()]).forEach(([v, a]) => { const id = path + '/' + k + ':' + v; out.push({ g: depth, k, v, id, rows: a }); if (isOpen(id)) lvl(a, depth + 1, id); });
    };
    lvl(rows, 0, ''); return out;
  }
  function allGroupIds() { const ids = [], G = effG(); const walk = (rows, depth, path) => { if (depth >= G.length) return; const m = new Map(); rows.forEach((x) => { const v = vals(CK[G[depth]], x)[0]; if (!m.has(v)) m.set(v, []); m.get(v).push(x); }); m.forEach((a, v) => { const id = path + '/' + G[depth] + ':' + v; ids.push(id); walk(a, depth + 1, id); }); }; walk(rowsNow(), 0, ''); return ids; }
  function agg(c, a, tot) {
    if (!c.agg) return '';
    if (c.agg === 'cnt') { const n = a.filter((x) => x[c.k]).length; return `${n}<small>${c.cnt || (c.k === 'ver' ? 'موثقة' : 'ناقصة')}</small>`; }
    const v = a.map((x) => c.sv(x)).filter((v) => v != null); if (!v.length) return '';
    const s = v.reduce((p, q) => p + q, 0);
    const F = c.m ? money : fmt;
    return c.agg === 'sum' ? `${F(s)}<small>مجموع</small>` : `${F(s / v.length)}${tot ? '<small>متوسط</small>' : ''}`;
  }

  // which tab is on: a group whose statuses are all or part of the filter, or 'mix' when the panel picked across groups
  function curTG() {
    const s = S.F.st; if (!s || !s.size) return 'all';
    const g = TG.find((g) => g[2] && [...s].every((v) => g[2].some((k) => stName(k) === v)));
    return g ? g[0] : 'mix';
  }
  // ---------- render ----------
  function render() { renderTop(); renderPanel(); renderTable(); renderBulk(); }
  function renderTop() {
    const fst = facet('st'), stSel = S.F.st || new Set(), tg = curTG();
    const gN = (g) => (g[2] ? g[2].reduce((a, k) => a + (fst.get(stName(k)) || 0), 0) : [...fst.values()].reduce((a, b) => a + b, 0));
    $('#tabs').innerHTML = TG.map((g) => { const n = gN(g); return `<button class="tb ${tg === g[0] ? 'on' : ''} ${n ? '' : 'zero'}" style="--c:${g[3]}" data-tg="${g[0]}"><b class="num">${n}</b>${g[1]}${g[2] && g[2].length > 1 ? '<i class="dv">▾</i>' : ''}</button>`; }).join('');
    const G2 = TG.find((g) => g[0] === tg);
    $('#tabs2').hidden = !(G2 && G2[2] && G2[2].length > 1);
    if (!$('#tabs2').hidden) $('#tabs2').innerHTML = `<span class="lv">جوّه "${G2[1]}":</span><button class="t2 ${stSel.size === G2[2].length ? 'on' : ''}" data-tg="${tg}">الكل <b class="num">${gN(G2)}</b></button>` + G2[2].map((k) => { const n = fst.get(stName(k)) || 0; return `<button class="t2 ${stSel.size === 1 && stSel.has(stName(k)) ? 'on' : ''} ${n ? '' : 'z'}" style="--c:${ST[k][1]}" data-tab="${stName(k)}">${stName(k)} <b class="num">${n}</b></button>`; }).join('');
    $('#qk').innerHTML = QK.map(([k, t, fn, c]) => { const n = P.filter((x) => pass(x, 'q:' + k) && fn(x)).length; return `<button class="qc ${S.QF.has(k) ? 'on' : ''} ${n ? '' : 'z'}" style="--c:${c}" data-qk="${k}"><b class="num">${n}</b>${t}</button>`; }).join('');
    const nf = Object.values(S.F).reduce((a, s) => a + s.size, 0);
    $('#fcnt').hidden = !nf; $('#fcnt').textContent = nf; $('#pbtn').classList.toggle('on', S.pan);
    $('#zv').textContent = Math.round(S.zoom * 100) + '%';
    $('#nfmt').innerHTML = `<button dir="ltr" data-nf="s" class="${S.short ? 'on' : ''}">2.345._</button><button dir="ltr" data-nf="f" class="${S.short ? '' : 'on'}">2.345.116</button>`;
    $('#xpc').textContent = S.sel.size ? S.sel.size : '';
    WRAP.style.setProperty('--z', S.zoom);
    $('#mode').innerHTML = `<button data-mode="pages" class="${S.mode === 'pages' ? 'on' : ''}">صفحات</button><button data-mode="list" class="${S.mode === 'list' ? 'on' : ''}">تحت بعض</button>`;
    const ch = [];
    const used = new Set();
    (function walk(ns) { ns.forEach((n) => { if (!n.vals && !n.ch) return; const L = leavesOf(n); if (n.vals && L.length > 1 && L.every((l) => S.F[l.k] && S.F[l.k].has(l.v)) && !L.some((l) => used.has(l.k + '|' + l.v))) { L.forEach((l) => used.add(l.k + '|' + l.v)); ch.push(`<button class="chip" data-unn="${n.id}">${n.t} كلها ${ico('x')}</button>`); } else if (n.ch) walk(n.ch); }); })(TREE);
    for (const k in S.F) { if (k === 'st' && tg !== 'mix') continue; S.F[k].forEach((v) => { if (used.has(k + '|' + v)) return; ch.push(`<button class="chip" data-unf="${k}|${esc(v)}">${v.startsWith(CK[k].t) ? '' : CK[k].t + ': '}${esc(v)} ${ico('x')}</button>`); }); }
    if (ch.length > 1) ch.push('<button class="chip clr" data-a="clear">امسح الفلاتر</button>');
    $('#chips').innerHTML = ch.join('');
    const all = rowsNow(), ppm = all.filter((x) => x.ppm);
    $('#sum').innerHTML = `${K.sum ? K.sum(all, { money, fmt }) : `<span><b class="num">${all.length}</b> قطعة</span><span>مجموع المطلوب <b class="num">${money(all.reduce((a, x) => a + (x.paid || 0), 0))}</b></span><span>متوسط المتر <b class="num">${ppm.length ? fmt(ppm.reduce((a, x) => a + x.ppm, 0) / ppm.length) : '—'}</b></span>`}
    <span>الصفوف مترتبة: <b style="font:600 11px var(--fb)">${S.sorts.map((s) => CK[s.k].t + (s.d > 0 ? ' ▲ تصاعدي' : ' ▼ تنازلي')).join(' ثم ') || '—'}</b></span><button class="flip" data-a="flip" title="اعكس الترتيب كله بدوسة">⇅ اعكس</button><span class="sp"></span>
    ${(() => { const A = autoG(), G = effG(); if (!G.length) return S.autoG ? '' : `<button class="lnk" data-a="autog">رجّع التجميع التلقائي</button>`; return `<span class="gnow">${ico('grp')}مجمّعة${S.G.length ? '' : ' تلقائي'}: <b style="font:600 11px var(--fb)">${G.map((k) => (k === 'paid' || k === 'price' ? 'شرايح ' + CK[k].t + ' (كل نص مليون)' : CK[k].t)).join(' ← ')}</b>${S.G.length ? '' : `<button class="x0" data-a="autog" title="بطّل التجميع التلقائي">${ico('x')}</button>`}</span><button class="lnk" data-a="openall">افرد الكل</button><button class="lnk" data-a="closeall">اطوي الكل</button>`; })()}
    ${S.G.length ? `<span class="gsw">المجموعات:<button data-gsb="name" class="${S.gs.by === 'name' ? 'on' : ''}">بالاسم</button><button data-gsb="count" class="${S.gs.by === 'count' ? 'on' : ''}">بالعدد</button><button class="dir" data-a="gsd">${S.gs.d > 0 ? '▲ تصاعدي' : '▼ تنازلي'}</button></span>` : ''}`;
  }

  // side panel: sort, filter tree (checkboxes), grouping, columns — every section folds
  function nodeHTML(n, depth) {
    const L = leavesOf(n), F = (k) => S.F[k] || new Set();
    const on = L.filter((l) => F(l.k).has(l.v)).length;
    const fc = n.k ? facet(n.k) : null;
    const cnt = n.k ? L.reduce((a, l) => a + (fc.get(l.v) || 0), 0) : L.reduce((a, l) => a + ((facets[l.k] || (facets[l.k] = facet(l.k))).get(l.v) || 0), 0);
    const op = S.po.has(n.id);
    let h = `<div class="nd l${depth} ${cnt ? '' : 'z'}"><button class="tg ${op ? 'op' : ''}" data-po="${n.id}">${ico('chev')}</button><label><input type="checkbox" data-nck="${n.id}" ${on && on === L.length ? 'checked' : ''} ${on && on < L.length ? 'data-ind="1"' : ''}><span>${n.t}</span></label><em class="num">${cnt}</em></div>`;
    if (op) {
      h += '<div class="kids">';
      if (n.ch) h += n.ch.map((c) => nodeHTML(c, depth + 1)).join('');
      else h += L.map((l) => { const c = fc.get(l.v) || 0; return `<div class="nd ${c ? '' : 'z'}"><span class="tg no"></span><label><input type="checkbox" data-lf="${l.k}|${esc(l.v)}" ${F(l.k).has(l.v) ? 'checked' : ''}><span>${esc(l.v === '—' ? 'من غير' : l.v)}</span></label><em class="num">${c}</em></div>`; }).join('');
      h += '</div>';
    }
    return h;
  }
  let facets = {};
  const NIDX = {}; (function walk(ns) { ns.forEach((n) => { NIDX[n.id] = n; if (n.ch) walk(n.ch); }); })(TREE);
  function sec(k, t, body, badge) { const op = S.ps.has(k); return `<div class="sec"><button class="sech ${op ? 'op' : ''}" data-ps="${k}"><span class="cv">${ico('chev')}</span>${t}${badge ? `<em class="num">${badge}</em>` : ''}</button>${op ? `<div class="secb">${body()}</div>` : ''}</div>`; }
  // the titles editor: every title with its columns under it. Mark columns and put them under a title (new or old)
  function colsHTML() {
    const colRow = (k) => { const c = CK[k], g = gOf(k), gi = g.cols.indexOf(k), hid = S.hide.has(k);
      return `<div class="nd cr ${hid ? 'hid' : ''}"><label class="mk"><input type="checkbox" data-cmark="${k}" ${S.cmark.has(k) ? 'checked' : ''}></label>${c.subs ? `<button class="tg ${S.xc.has(k) ? 'op' : ''}" data-xc="${k}" title="العواميد الفرعية">${ico('chev')}</button>` : '<span class="tg no"></span>'}<span class="cn">${c.t}${HIDE0.includes(k) || c.subs && c.subs.some((s) => HIDE0.includes(s)) ? '' : ''}</span><button class="eye ${hid ? '' : 'on'}" data-colv="${k}" data-tog="1" title="${hid ? 'اظهره' : 'اخفيه'}">${ico(hid ? 'hide' : 'eye')}</button><button class="gf" data-mv="${k}|-1" ${gi || S.cg.indexOf(g) ? '' : 'disabled'}>${ico('up')}</button><button class="gf" data-mv="${k}|1">${ico('down')}</button></div>${c.subs && S.xc.has(k) ? `<div class="kids">${c.subs.map((x) => `<div class="nd cr ${S.hide.has(x) ? 'hid' : ''}"><span class="tg no"></span><span class="cn">↳ ${CK[x].t}${HIDE0.includes(x) ? ' <small class="mut">(ملهاش لازمة)</small>' : ''}</span><button class="eye ${S.hide.has(x) ? '' : 'on'}" data-colv="${x}" data-tog="1">${ico(S.hide.has(x) ? 'hide' : 'eye')}</button></div>`).join('')}</div>` : ''}`; };
    const n = S.cmark.size;
    return `<div class="slab" style="font-weight:400">علّم كذا عمود ودوس "جمّعهم تحت عنوان". أو في الجدول: اسحب العمود وحطه على العنوان اللي فوق.</div>
    ${n ? `<div class="cbar"><b class="num">${n}</b> معلّمة<button class="a" data-a="cnew">جمّعهم تحت عنوان جديد</button><select data-cto="">${'<option value="">أو حطهم تحت…</option>' + S.cg.map((g) => `<option value="${g.id}">${esc(g.t || 'من غير عنوان')}</option>`).join('')}</select><button class="gf" data-a="cunmark">${ico('x')}</button></div>` : ''}
    ${S.cg.map((g, i) => `<div class="cgb ${S.fold.has(g.id) ? 'fo' : ''}"><div class="cgh"><button class="gx2" data-fold="${g.id}" title="${S.fold.has(g.id) ? 'افرد' : 'اطوي'} العنوان">${S.fold.has(g.id) ? '+' : '−'}</button><input data-gname="${g.id}" value="${esc(g.t)}" placeholder="من غير عنوان"><em class="num">${g.cols.length}</em><button class="gf" data-gmv="${g.id}|-1" ${i ? '' : 'disabled'}>${ico('up')}</button><button class="gf" data-gmv="${g.id}|1" ${i < S.cg.length - 1 ? '' : 'disabled'}>${ico('down')}</button><button class="gf" data-gdel="${g.id}" title="فك العنوان (العواميد تفضل)">${ico('x')}</button></div><div class="kids">${g.cols.map(colRow).join('') || '<div class="slab" style="font-weight:400">فاضي · حط فيه عواميد</div>'}</div></div>`).join('')}
    <button class="addl" data-a="gadd">+ عنوان جديد فاضي</button><button class="addl" data-a="colsreset">رجّع العناوين والعواميد زي الأول</button>`;
  }
  function renderPanel() {
    facets = {};
    const pan = $('#pan'), sb = pan.querySelector('.pb'), st = sb ? sb.scrollTop : 0;
    pan.classList.toggle('shut', !S.pan); $('#handle').classList.toggle('shut', !S.pan); $('#handle').innerHTML = ico(S.pan ? 'right' : 'left');
    const sortable = [CK.code].concat(C.filter((c) => !c.hidden && !c.fix && c.k !== 'files'));
    const nf = Object.values(S.F).reduce((a, s) => a + s.size, 0);
    let body;
    if (S.psq.trim()) {
      const q = S.psq.trim(), hits = [];
      (function walk(ns, path) { ns.forEach((n) => { const p = path.concat(n.t); if (n.ch) walk(n.ch, p); else leavesOf(n).forEach((l) => { if (l.v.includes(q) || p.join(' ').includes(q)) hits.push([p, l]); }); }); })(TREE, []);
      body = `<div class="slab">${hits.length} نتيجة</div>` + hits.slice(0, 80).map(([p, l]) => { const c = (facets[l.k] || (facets[l.k] = facet(l.k))).get(l.v) || 0; return `<div class="nd ${c ? '' : 'z'}"><span class="tg no"></span><label><input type="checkbox" data-lf="${l.k}|${esc(l.v)}" ${(S.F[l.k] || new Set()).has(l.v) ? 'checked' : ''}><span>${esc(l.v)} <small class="mut">· ${p.join(' › ')}</small></span></label><em class="num">${c}</em></div>`; }).join('');
    } else {
      body = sec('sort', 'الفرز', () => S.sorts.map((s, i) => `<div class="srt"><b>${i + 1}</b><select data-sk="${i}">${sortable.map((c) => `<option value="${c.k}" ${c.k === s.k ? 'selected' : ''}>${c.t}</option>`).join('')}</select><button data-sd="${i}">${s.d > 0 ? '▲ تصاعدي' : '▼ تنازلي'}</button><button data-sx="${i}">${ico('x')}</button></div>`).join('') + (S.sorts.length < 3 ? `<button class="addl" data-a="addsort">+ ضيف مستوى ترتيب</button>` : ''), S.sorts.length)
        + sec('filter', 'الفلتر', () => TREE.map((n) => nodeHTML(n, 0)).join(''), nf)
        + sec('group', 'التجميع (الصفوف)', () => `<label class="aut"><input type="checkbox" data-a="autog" ${S.autoG ? 'checked' : ''}><span><b>تجميع تلقائي</b><small>لما تفلتر بكذا حي: كل حي لوحده. ولما ترتب بالمطلوب أو السعر الكلي: شرايح كل نص مليون (لحد مليون، مليون ونص، 2 مليون…)</small></span></label><div class="slab">أو جمّع بنفسك حسب</div><div class="gopt"><button class="${S.G.length ? '' : 'on'}" data-g1="">من غير</button>${(S.mgs.length ? [['_mg', 'مجموعاتي']] : []).concat(GOPT).map(([k, t]) => `<button class="${S.G[0] === k ? 'on' : ''}" data-g1="${k}">${t}</button>`).join('')}</div>
          ${S.G.length ? `<div class="slab">وجوّاها حسب</div><div class="gopt"><button class="${S.G[1] ? '' : 'on'}" data-g2="">لأ</button>${GOPT.filter(([k]) => k !== S.G[0]).map(([k, t]) => `<button class="${S.G[1] === k ? 'on' : ''}" data-g2="${k}">${t}</button>`).join('')}</div>` : ''}
          <div class="slab">مجموعاتي (علّم صفوف من الجدول ودوس "جمّعهم")</div>${S.mgs.length ? S.mgs.map((n) => `<div class="nd"><span class="tg no"></span><label><span>${esc(n)}</span></label><em class="num">${[...S.mg.values()].filter((v) => v === n).length}</em><button class="gf" data-mgx="${esc(n)}" title="فك المجموعة">${ico('x')}</button></div>`).join('') : '<div class="slab" style="font-weight:400">لسه مفيش</div>'}`, S.G.length)
        + sec('cols', 'العواميد والعناوين', colsHTML, S.cmark.size || '');
    }
    pan.innerHTML = `<div class="ph"><b>فرز وفلتر</b><button class="x" data-a="panel">${ico('x')}</button></div><label class="psr">${ico('srch')}<input id="psq" placeholder="${K.noun ? 'دوّر في الفلاتر…' : 'دوّر في الفلاتر: 9، لقطة، تليجرام…'}" value="${esc(S.psq)}"></label><div class="pb">${body}</div><div class="pf"><button class="b" data-a="clear">امسح الكل</button><button class="a" data-a="panel">اعرض ${rowsNow().length} ${K.noun || 'قطعة'}</button></div>`;
    pan.querySelectorAll('input[data-ind]').forEach((i) => (i.indeterminate = true));
    pan.querySelector('.pb').scrollTop = st;
  }

  function renderTable() {
    const cols = visCols(), rows = sortRows(rowsNow()), sel = can('bulk');
    // outline header: consecutive runs of the same group, with − / +
    let h = '<thead><tr class="g"><th class="sk fc"></th>';
    for (let i = 1; i < cols.length;) {
      const g = gOf(cols[i].k); let n = 0;
      while (i + n < cols.length && gOf(cols[i + n].k) === g) n++;
      const f = S.fold.has(g.id);
      h += `<th colspan="${n}" class="gh ${f ? 'col' : ''} ${g.t ? '' : 'nt'}" data-gdrop="${g.id}" draggable="true" data-gdrag="${g.id}"><span class="ghb"><button data-fold="${g.id}" style="color:inherit;font-weight:700" title="${f ? 'افرد' : 'اطوي'} العنوان"><span class="gx">${f ? '+' : '−'}</span>${esc(g.t || '·')}${f ? `<small class="fn">${g.cols.filter((k) => !S.hide.has(k)).length} عواميد</small>` : ''}</button><button class="gm" data-gmenu="${g.id}">${ico('dots')}</button></span></th>`; i += n;
    }
    h += '</tr><tr class="c">';
    cols.forEach((c) => {
      const si = S.sorts.findIndex((s) => s.k === c.k), s = S.sorts[si], fl = S.F[c.k] && S.F[c.k].size;
      const ar = s ? `<span class="ar">${s.d > 0 ? '▲' : '▼'}${S.sorts.length > 1 ? `<sup>${si + 1}</sup>` : ''}</span>` : '<span class="ar0">⇅</span>';
      if (c.fix) h += `<th class="sk fc"><div class="hb">${sel ? `<span class="fcw"><input type="checkbox" data-a="selall" ${rows.length && rows.every((x) => S.sel.has(x.id)) ? 'checked' : ''}></span>` : ''}<button class="hl" data-sort="code">${K.codeT || 'كود'} ${ar}</button><button class="cpall" data-a="copycodes" title="انسخ أكواد ${S.sel.size ? 'المختارة' : 'كل اللي ظاهر'}">${ico('copy')}</button></div></th>`;
      else h += `<th class="${c.sub ? 'sub' : ''}" ${c.sub ? '' : `draggable="true" data-drag="${c.k}"`} style="${c.num ? 'text-align:end' : ''}"><div class="hb">${c.subs && !S.fold.has(gOf(c.k).id) ? `<button class="xp" data-xc="${c.k}" title="العواميد الفرعية">${S.xc.has(c.k) ? '‹' : '›'}${S.xc.has(c.k) ? '' : c.subs.length}</button>` : ''}<button class="hl" data-sort="${c.k}" title="دوسة: تصاعدي ↔ تنازلي">${c.sub ? '↳ ' : ''}${c.t}${c.u ? `<small>(${c.u})</small>` : ''} ${ar}</button>${fl ? '<span class="fd"></span>' : ''}<button class="mn" data-menu="${c.k}">${ico('dots')}</button></div></th>`;
    });
    h += '</tr></thead><tbody>';
    let items = buildItems(rows); const total = items.length;
    if (S.mode === 'pages') { const pg = Math.max(1, Math.ceil(total / S.size)); S.page = Math.min(S.page, pg); items = items.slice((S.page - 1) * S.size, S.page * S.size); } else items = items.slice(0, S.shown);
    items.forEach((it) => {
      if (it.rows) {
        const op = isOpen(it.id), allSel = it.rows.every((x) => S.sel.has(x.id));
        h += `<tr class="gr ${it.g ? 'l2' : ''} ${it.k === '_mg' ? 'mg' : ''}"><td class="sk fc"><span class="gb">${'<span class="ind"></span>'.repeat(it.g)}${sel ? `<span class="fcw"><input type="checkbox" data-gsel="${esc(it.id)}" ${allSel ? 'checked' : ''}></span>` : ''}<button class="pm" data-grp="${esc(it.id)}">${op ? '−' : '+'}</button><span>${esc(it.v)}</span><span class="gc num">${it.rows.length}</span>${it.g === 0 && it === items.find((i) => i.rows) ? `<button class="gsd" data-a="gsd" title="رتّب المجموعات تصاعدي ↔ تنازلي">${S.gs.d > 0 ? '▲' : '▼'}</button>` : ''}<button class="gf" title="اعرض دول بس" data-gfilt="${it.k}|${esc(it.v)}">${ico('funnel')}</button></span></td>`;
        cols.slice(1).forEach((c) => (h += `<td class="agg ${c.sub ? 'sub' : ''}">${c.k === it.k && !c.num ? '' : agg(c, it.rows)}</td>`));
        h += '</tr>';
      } else if (it.det) {
        h += `<tr class="det"><td colspan="${cols.length}">${detHTML(it.det, it.depth)}</td></tr>`;
      } else {
        const x = it.x, xo = S.xr.has(x.id);
        h += `<tr class="dr ${S.sel.has(x.id) ? 'sel' : ''}" data-row="${x.id}"><td class="sk fc"><span class="fcw">${'<span class="ind"></span>'.repeat(it.depth)}${sel ? `<input type="checkbox" data-sel="${x.id}" ${S.sel.has(x.id) ? 'checked' : ''}>` : ''}<button class="rx ${xo ? 'op' : ''}" data-a="rowx" data-id="${x.id}" title="الصفوف الفرعية">${ico('chev')}</button><button class="code" data-a="copy1" data-cm="${x.id}" data-id="${x.id}" title="${x.code} · دوسة = نسخ · مطوّل أو كليك يمين = نسخ جزئي">${K.C ? esc(x.code) : `<i style="--c:${x.z === 'Q' ? '#B7791F' : x.z === 'A' ? '#2F6B47' : '#6B7385'}">${x.z}</i>${esc(x.code.split('-')[1] || x.code)}`}</button></span></td>`;
        cols.slice(1).forEach((c) => { const v = c.f ? c.f(x, { money, fmt }) : esc(vals(c, x)[0] === '—' ? '' : vals(c, x)[0]); h += `<td class="${c.num ? 'n' : ''} ${c.sub ? 'sub' : ''}" data-ck="${c.k}">${v}</td>`; });
        h += '</tr>';
      }
    });
    if (!rows.length) h += `<tr><td colspan="${cols.length}" style="text-align:center;height:100px;color:var(--mut)">مفيش ${K.none || 'قطع'} بالفلتر ده · <button class="lnk" data-a="clear">امسح الفلاتر</button></td></tr>`;
    h += `<tr class="tot"><td class="sk fc">الكل <span class="num">${rows.length}</span></td>` + cols.slice(1).map((c) => `<td class="n">${agg(c, rows, 1)}</td>`).join('') + '</tr></tbody>';
    $('#tbl').innerHTML = h;
    if (S.mode === 'pages') {
      const pg = Math.max(1, Math.ceil(total / S.size)), p = S.page;
      const nums = [...new Set([1, p - 1, p, p + 1, pg])].filter((n) => n >= 1 && n <= pg).sort((a, b) => a - b);
      let ph = `<button data-pg="${p - 1}" ${p <= 1 ? 'disabled' : ''}>›</button>`;
      nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) ph += '<span>…</span>'; ph += `<button data-pg="${n}" class="${n === p ? 'on' : ''}">${n}</button>`; });
      ph += `<button data-pg="${p + 1}" ${p >= pg ? 'disabled' : ''}>‹</button><span>· في الصفحة</span>${[25, 50, 100].map((n) => `<button data-size="${n}" class="${S.size === n ? 'on' : ''}">${n}</button>`).join('')}`;
      $('#pager').innerHTML = ph;
    } else $('#pager').innerHTML = total > S.shown ? `<button class="more" data-a="more">اعرض ${Math.min(100, total - S.shown)} كمان · فاضل ${total - S.shown}</button>` : '<span>ده كل حاجة</span>';
  }
  function detHTML(x, depth) {
    if (K.det) return `<div class="dbox" style="padding-inline-start:${30 + depth * 14}px">${K.det(x)}</div>`;
    const kv = [['المنطقة', ZN[x.z]], ['المجاورة', x.nb || '—'], ['الأصل', x.ao ? x.ao + ' م²' : '—'], ['المتبقي', x.rem ? money(x.rem, 1) : '—'], ['التصنيف', x.pc ? PC[x.pc][0] : '—'], ['موثقة', x.ver ? 'أيوه' : 'لأ'], ['البيانات', x.miss ? 'ناقصة' : 'كاملة'], ['الفئة', x.cat === 'main' ? 'رئيسي' : x.cat === 'in' ? 'داخلي' : '—'], ['قدامها', x.view || '—'], ['المصدر', x.src], ['اتنشرت', dd(x.pub) || '—']];
    let lines = '';
    if (x.hn) lines += `<button class="ln" style="--c:#B7791F" data-a="hold" data-id="${x.id}"><b>${x.hk === 'verify' ? 'توثيق' : 'عرض بائع'}</b><span>مفتوح · عند ${esc(x.hn)}</span>${ico('chev')}</button>`;
    api.reqsOf(x.id).forEach((r) => (lines += `<button class="ln" style="--c:${r.open ? '#15213B' : '#A7A08F'}" data-a="req" data-rid="${r.id}"><b>${esc(r.t)}</b><span>${esc(r.s)}</span>${ico('chev')}</button>`));
    return `<div class="dbox" style="padding-inline-start:${30 + depth * 14}px">${kv.map(([k, v]) => `<span class="dk"><small>${k}</small><b>${esc(v)}</b></span>`).join('')}${lines ? `<div class="dsub">${lines}</div>` : '<span class="dk"><small>الطلبات</small><b>مفيش</b></span>'}</div>`;
  }
  function renderBulk() {
    const b = $('#bulk'); if (!S.sel.size || !can('bulk')) { b.hidden = true; return; }
    b.hidden = false;
    b.innerHTML = `<b class="num">${S.sel.size}</b><span>مختارة</span><button class="hi" data-bulk="grp">${ico('grp')}جمّعهم</button>${(K.acts || [['hide', 'إخفاء', 'hide'], ['pub', 'انشرها', 'pub'], ['sold', 'اتباعت', 'sold']]).filter((a) => can(a[0])).map((a) => `<button data-bulk="${a[0]}">${ico(a[2])}${a[1]}</button>`).join('')}<button class="hi" data-bulk="copy">${ico('copy')}انسخ</button><button data-bulk="codes">${ico('copy')}الأكواد</button><button data-bulk="xl">${ico('dl')}Excel</button>${can('del') ? `<button data-bulk="del" style="color:#F3B8A5">${ico('del')}امسح</button>` : ''}<button class="x" data-bulk="none">${ico('x')}</button>`;
  }

  // ---------- popups ----------
  let POP = null; const STACK = [];
  function closePop() { if (POP) { POP.remove(); POP = null; } }
  function colMenu(k, el) {
    closePop(); const c = CK[k], r = el.getBoundingClientRect(), O = orderNow(), i = O.indexOf(k), main = !c.sub, g = main ? gOf(k) : null;
    POP = document.createElement('div'); POP.className = 'pop';
    POP.innerHTML = `<div class="row"><button class="mi" data-sort1="${k}|1">▲ تصاعدي</button><button class="mi" data-sort1="${k}|-1">▼ تنازلي</button></div>
    <button class="mi" data-sortadd="${k}">+ ضيفه ترتيب تاني</button><hr>
    ${main ? `<div class="row"><button class="mi" data-mv="${k}|-1" ${i ? '' : 'disabled'}>${ico('right')} حرّكه يمين</button><button class="mi" data-mv="${k}|1" ${i < O.length - 1 ? '' : 'disabled'}>حرّكه شمال ${ico('left')}</button></div>` : ''}
    ${main ? `<div class="mlab">تحت عنوان:</div><div class="cw">${S.cg.map((x) => `<button class="mi ${x === g ? 'on' : ''}" data-cto1="${k}|${x.id}">${esc(x.t || 'من غير عنوان')}</button>`).join('')}<button class="mi" data-cnew1="${k}">+ جديد</button></div><hr>` : ''}
    ${c.subs ? `<button class="mi" data-xc="${k}">${S.xc.has(k) ? '‹ اقفل' : '› افتح'} العواميد الفرعية (${c.subs.map((s) => CK[s].t).join('، ')})</button>` : ''}
    ${c.grp ? `<button class="mi ${S.G[0] === k ? 'on' : ''}" data-g1="${k}">${ico('grp')} جمّع الصفوف بيه</button>` : ''}
    ${TREE.some((n) => leavesOf(n).some((l) => l.k === k)) ? `<button class="mi" data-ffocus="${k}">${ico('funnel')} فلتر بيه (في اللوحة)</button>` : ''}
    <button class="mi" data-copycol="${k}">${ico('copy')} انسخ العمود ده</button>
    <button class="mi" data-colv="${k}" data-off="1">${ico('hide')} اخفي العمود</button>`;
    WRAP.appendChild(POP);
    const w = POP.offsetWidth; POP.style.top = Math.min(r.bottom + 4, innerHeight - POP.offsetHeight - 8) + 'px'; POP.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  }
  function gMenu(id, el) {
    closePop(); const g = S.cg.find((x) => x.id === id), i = S.cg.indexOf(g), r = el.getBoundingClientRect(), rest = MAINS.filter((k) => !g.cols.includes(k));
    POP = document.createElement('div'); POP.className = 'pop';
    POP.innerHTML = `<div class="mlab">العنوان: ${esc(g.t || 'من غير عنوان')} · ${g.cols.length} عواميد</div>
    <button class="mi" data-gren="${id}">${ico('pen')} غيّر الاسم</button>
    <button class="mi" data-fold="${id}">${S.fold.has(id) ? '+ افرده' : '− اطويه في عمود واحد'}</button>
    <div class="row"><button class="mi" data-gmv="${id}|-1" ${i ? '' : 'disabled'}>${ico('right')} حرّكه يمين</button><button class="mi" data-gmv="${id}|1" ${i < S.cg.length - 1 ? '' : 'disabled'}>حرّكه شمال ${ico('left')}</button></div><hr>
    <div class="mlab">ضيف تحته عمود:</div><div class="cw">${rest.map((k) => `<button class="mi" data-cto1="${k}|${id}">${CK[k].t}</button>`).join('')}</div><hr>
    <button class="mi" data-gdel="${id}">${ico('x')} فك العنوان (العواميد تفضل)</button>`;
    WRAP.appendChild(POP);
    const w = POP.offsetWidth; POP.style.top = Math.min(r.bottom + 4, innerHeight - POP.offsetHeight - 8) + 'px'; POP.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  }
  // column-title helpers
  const gById = (id) => S.cg.find((g) => g.id === id);
  function colTo(k, id, before) { const g = gById(id); if (!g) return; S.cg.forEach((x) => (x.cols = x.cols.filter((c) => c !== k))); const j = before ? g.cols.indexOf(before) : -1; j >= 0 ? g.cols.splice(j, 0, k) : g.cols.push(k); tidyG(); }
  function newG(t, ks, at) { const g = { id: 'u' + ++GID, t, cols: [] }; const i = at != null ? at : S.cg.length; S.cg.splice(i, 0, g); ks.forEach((k) => colTo(k, g.id)); return g; }
  // empty untitled groups go away; a title with no columns stays (so it can receive)
  function tidyG() { S.cg = S.cg.filter((g) => g.cols.length || g.t); }
  const byId = (id) => P.find((x) => x.id === +id);
  const normQ = (s) => String(s || '').trim().toLowerCase().replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  const selTxt = () => { const r = SR.getSelection ? SR.getSelection() : document.getSelection(); return r ? r.toString() : ''; };
  const toast = (t) => api.toast(t);
  // ---------- copy & export: what's selected, or everything showing; the visible columns; full numbers ----------
  const scope = () => { const r = sortRows(rowsNow()); return S.sel.size ? r.filter((x) => S.sel.has(x.id)) : r; };
  const scopeTxt = () => (S.sel.size ? `${S.sel.size} مختارة` : `${rowsNow().length} ظاهرة`);
  const expCols = () => visCols().filter((c) => c.k !== 'files');
  function rawVal(c, x) {
    if (c.k === 'code') return x.code;
    if (c.m) { const v = c.sv(x); return v == null ? '' : Math.round(v * 1000); }
    if (c.k === 'band') return x.bmax ? (x.bmin ? x.bmin * 1000 + ' - ' : '≤ ') + x.bmax * 1000 : '';
    if (c.k === 'ppm') return x.ppm ? Math.round(x.ppm) : '';
    if (['area', 'ao', 'nb', 'reqs'].includes(c.k)) { const v = c.sv(x); return v == null ? '' : v; }
    if (c.k === 'cr' || c.k === 'pub') { const d = c.sv(x); return d ? d.toLocaleDateString('en-GB') : ''; }
    if (c.k === 'pts') return x.pts == null ? '' : (x.top ? '★ ' : '') + x.pts;
    if (c.k === 'hold') return x.hn ? (x.hk === 'verify' ? 'توثيق · ' : 'عرض · ') + x.hn : '';
    const v = vals(c, x)[0]; return v === '—' ? '' : v;
  }
  function tableData(rows) { const cols = expCols(); return { head: cols.map((c) => c.t), body: rows.map((x) => cols.map((c) => rawVal(c, x))) }; }
  async function clip(text, html) {
    try {
      if (html && window.ClipboardItem && navigator.clipboard.write) { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]); return true; }
      await navigator.clipboard.writeText(text); return true;
    } catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); return ok;
    }
  }
  const done = (ok, msg) => toast(ok ? msg : 'المتصفح منع النسخ هنا · جرّب "نزّل ملف Excel"');
  function copyTable(rows) {
    const { head, body } = tableData(rows), all = [head, ...body];
    const html = '<table border="1">' + all.map((r, i) => '<tr>' + r.map((v) => `<${i ? 'td' : 'th'}>${esc(v)}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>';
    clip(all.map((r) => r.join('\t')).join('\n'), html).then((ok) => done(ok, `✓ اتنسخ ${rows.length} صف × ${head.length} عمود · الصقه في Excel أو جوجل شيت`));
  }
  const waLine = (x) => K.waLine ? K.waLine(x) : [x.code, dName(x) + (x.al ? ' ' + ZN[x.z] : ''), x.area ? x.area + ' م²' : '', x.paid ? 'المطلوب ' + money(x.paid, 1) : '', x.price ? 'الكلي ' + money(x.price, 1) : ''].filter(Boolean).join(' · ');
  const copyWa = (rows) => clip(rows.map(waLine).join('\n')).then((ok) => done(ok, `✓ اتنسخ ${rows.length} ${K.noun || 'قطعة'} · سطر لكل ${K.noun || 'قطعة'}، جاهز للواتساب`));
  const copyCodes = (rows, part) => clip(rows.map((x) => (part === 'num' ? x.code.split('-')[1] : part === 'mid' ? x.code.slice(1) : x.code)).join('\n')).then((ok) => done(ok, rows.length === 1 ? `✓ اتنسخ ${part === 'num' ? rows[0].code.split('-')[1] : part === 'mid' ? rows[0].code.slice(1) : rows[0].code}` : `✓ اتنسخ ${rows.length} كود · كل كود في سطر`));
  function dlCsv(rows) {
    const { head, body } = tableData(rows), q = (v) => { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const data = '\ufeff' + [head, ...body].map((r) => r.map(q).join(',')).join('\r\n'), filename = `${K.file || 'بنك-القطع'}-${rows.length}.csv`, ok = () => toast(`✓ نزل ملف Excel فيه ${rows.length} ${K.noun || 'قطعة'} × ${head.length} عمود`);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' })); a.download = filename; WRAP.appendChild(a); a.click(); a.remove(); ok();
  }
  function popAt(el, html, cls) {
    closePop(); const r = el.getBoundingClientRect(); POP = document.createElement('div'); POP.className = 'pop ' + (cls || ''); POP.innerHTML = html; WRAP.appendChild(POP);
    const w = POP.offsetWidth; POP.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - POP.offsetHeight - 8)) + 'px'; POP.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  }
  function expMenu(el) {
    popAt(el, `<div class="xh">${ico('copy')}<span>هيتنسخ: <b>${scopeTxt()}</b> · العواميد الظاهرة (${expCols().length})${S.sel.size ? '' : '<small>علّم صفوف عشان تنسخ دول بس</small>'}</span></div>
    <button class="mi big" data-x="tbl">${ico('copy')}<span>انسخ كجدول<small>يتلصق في Excel وجوجل شيت بعواميده، والأرقام كاملة</small></span><kbd>Ctrl C</kbd></button>
    <button class="mi big" data-x="wa">${ico('wa')}<span>انسخ للواتساب<small>سطر لكل ${K.noun || 'قطعة'}: الكود · الحي · المساحة · المطلوب · الكلي</small></span></button>
    <button class="mi big" data-x="codes">${ico('copy')}<span>انسخ الأكواد بس<small>كل كود في سطر</small></span></button>
    <hr><button class="mi big" data-x="csv">${ico('dl')}<span>نزّل ملف Excel<small>نفس العواميد والترتيب والفلتر</small></span></button>
    <button class="mi big" data-x="prn">${ico('prn')}<span>اطبع أو احفظ PDF</span></button>`, 'xp');
  }
  function codeMenu(id, el) {
    if (K.codeMenu) { const x = byId(id); return popAt(el, `<div class="xh"><b class="num" style="font-size:14px">${esc(x.code)}</b></div><button class="mi" data-a="copy1" data-id="${id}">${ico('copy')} انسخ</button><hr><button class="mi" data-a="plot" data-id="${id}">${ico('right')} ${K.codeMenu}</button>`); }
    const x = byId(id), [mid, num] = [x.code.slice(1), x.code.split('-')[1]];
    popAt(el, `<div class="xh"><b class="num" style="font-size:14px">${x.code}</b></div>
    <button class="mi" data-cp="${id}|full">${ico('copy')} انسخ الكود كامل <small class="num">${x.code}</small></button>
    <button class="mi" data-cp="${id}|num">${ico('copy')} انسخ الرقم بس <small class="num">${num}</small></button>
    <button class="mi" data-cp="${id}|mid">${ico('copy')} من غير حرف المنطقة <small class="num">${mid}</small></button>
    <button class="mi" data-cp="${id}|line">${ico('wa')} انسخ سطر القطعة</button>
    <button class="mi" data-cp="${id}|link">${ico('web')} انسخ لينك القطعة</button>
    ${S.sel.size > 1 ? `<hr><button class="mi" data-cp="${id}|sel">${ico('copy')} انسخ أكواد المختارة (${S.sel.size})</button>` : ''}
    <hr><button class="mi" data-a="plot" data-id="${id}">${ico('right')} افتح القطعة</button>`);
  }
  const vPlot = (id, pt) => { closePop(); api.open(+id, pt); };

  // ---------- events ----------
  SR.addEventListener('click', (e) => {
    if (LP) { LP = 0; return; }
    const b = e.target.closest('button,input'); if (POP && !e.target.closest('.pop')) closePop();
    if (!b) { const tr = e.target.closest('tr[data-row]'); if (tr && !selTxt()) vPlot(tr.dataset.row); return; }
    const d = b.dataset;
    if (d.tg) { const g = TG.find((t) => t[0] === d.tg); if (g[2]) S.F.st = new Set(g[2].map(stName)); else delete S.F.st; S.page = 1; return render(); }
    if (d.nf) { S.short = d.nf === 's'; return render(); }
    if (d.gsb) { S.gs.by = d.gsb; return render(); }
    if (d.x) { const r = scope(); closePop(); return d.x === 'tbl' ? copyTable(r) : d.x === 'wa' ? copyWa(r) : d.x === 'codes' ? copyCodes(r) : d.x === 'csv' ? dlCsv(r) : window.print(); }
    if (d.cp) { const [id, k] = d.cp.split('|'), x = byId(id); closePop(); if (k === 'line') return clip(waLine(x)).then((ok) => done(ok, '✓ اتنسخ سطر ' + x.code)); if (k === 'link') return clip(api.site + '/plot/' + x.code).then((ok) => done(ok, '✓ اتنسخ لينك ' + x.code)); if (k === 'sel') return copyCodes(scope()); return copyCodes([x], k); }
    if (d.copycol) { const c = CK[d.copycol], r = scope(); closePop(); return clip(r.map((x) => rawVal(c, x)).join('\n')).then((ok) => done(ok, `✓ اتنسخ عمود "${c.t}" (${r.length} قيمة)`)); }
    if (d.tab != null) { if (d.tab) S.F.st = new Set([d.tab]); else delete S.F.st; S.page = 1; return render(); }
    if (d.qk) { S.QF.has(d.qk) ? S.QF.delete(d.qk) : S.QF.add(d.qk); S.page = 1; return render(); }
    if (d.unn) { leavesOf(NIDX[d.unn]).forEach((l) => S.F[l.k] && S.F[l.k].delete(l.v)); return render(); }
    if (d.unf) { const i = d.unf.indexOf('|'); S.F[d.unf.slice(0, i)].delete(d.unf.slice(i + 1)); return render(); }
    if (d.z) { const i = ZOOMS.indexOf(S.zoom); S.zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? 3 : i) + +d.z))]; return renderTop(); }
    if (d.mode) { S.mode = d.mode; S.page = 1; S.shown = 100; return render(); }
    if (d.pg) { S.page = +d.pg; renderTable(); $('#tw').scrollTop = 0; return; }
    if (d.size) { S.size = +d.size; S.page = 1; return renderTable(); }
    if (d.fold) { S.fold.has(d.fold) ? S.fold.delete(d.fold) : S.fold.add(d.fold); closePop(); return render(); }
    if (d.gmenu) { e.stopPropagation(); return gMenu(d.gmenu, b); }
    if (d.gren) { const g = gById(d.gren), t = prompt('اسم العنوان؟', g.t); closePop(); if (t == null) return; g.t = t.trim(); tidyG(); return render(); }
    if (d.gmv) { const [id, dir] = d.gmv.split('|'), i = S.cg.findIndex((g) => g.id === id), j = i + +dir; if (j >= 0 && j < S.cg.length) [S.cg[i], S.cg[j]] = [S.cg[j], S.cg[i]]; closePop(); return render(); }
    if (d.gdel) { const g = gById(d.gdel); g.t = ''; S.fold.delete(g.id); tidyG(); closePop(); toast('اتفك العنوان · العواميد فضلت مكانها'); return render(); }
    if (d.cto1) { const [k, id] = d.cto1.split('|'); colTo(k, id); closePop(); return render(); }
    if (d.cnew1) { const t = prompt('اسم العنوان الجديد؟ (مثلًا: الفلوس كلها)'); closePop(); if (!t || !t.trim()) return; newG(t.trim(), [d.cnew1], S.cg.indexOf(gOf(d.cnew1)) + 1); return render(); }
    if (d.cmark) { S.cmark.has(d.cmark) ? S.cmark.delete(d.cmark) : S.cmark.add(d.cmark); return renderPanel(); }
    if (d.xc) { S.xc.has(d.xc) ? S.xc.delete(d.xc) : S.xc.add(d.xc); closePop(); return render(); }
    if (d.menu) { e.stopPropagation(); return colMenu(d.menu, b); }
    if (d.sort) { const k = d.sort, s = S.sorts[0]; if (e.shiftKey && !S.sorts.some((x) => x.k === k)) S.sorts.push({ k, d: 1 }); else if (s && s.k === k) s.d = -s.d; else S.sorts = [{ k, d: 1 }]; return render(); }
    if (d.sort1) { const [k, dir] = d.sort1.split('|'); S.sorts = [{ k, d: +dir }]; closePop(); return render(); }
    if (d.sortadd) { if (!S.sorts.some((s) => s.k === d.sortadd)) S.sorts.push({ k: d.sortadd, d: 1 }); S.pan = true; S.ps.add('sort'); closePop(); return render(); }
    if (d.sd) { S.sorts[+d.sd].d *= -1; return render(); }
    if (d.sx) { S.sorts.splice(+d.sx, 1); return render(); }
    if (d.mv) { // inside its title; past the edge it moves into the next title
      const [k, dir] = d.mv.split('|'), g = gOf(k), gi = S.cg.indexOf(g), i = g.cols.indexOf(k), j = i + +dir;
      if (j >= 0 && j < g.cols.length) [g.cols[i], g.cols[j]] = [g.cols[j], g.cols[i]];
      else { const n = S.cg[gi + +dir]; if (n) { g.cols.splice(i, 1); +dir < 0 ? n.cols.push(k) : n.cols.unshift(k); tidyG(); } }
      closePop(); return render(); }
    if (d.colv) { const k = d.colv; if (d.tog) S.hide.has(k) ? S.hide.delete(k) : S.hide.add(k); else if (d.off) S.hide.add(k); else b.checked ? S.hide.delete(k) : S.hide.add(k); closePop(); return render(); }
    if (d.ffocus) { const k = d.ffocus; S.pan = true; S.ps.add('filter'); (function walk(ns) { ns.forEach((n) => { if (leavesOf(n).some((l) => l.k === k)) { S.po.add(n.id); if (n.ch) walk(n.ch); } }); })(TREE); closePop(); return render(); }
    if (d.grp) { S.tog.has(d.grp) ? S.tog.delete(d.grp) : S.tog.add(d.grp); return renderTable(); }
    if (d.gfilt) { const i = d.gfilt.indexOf('|'), k = d.gfilt.slice(0, i); S.F[k] = new Set([d.gfilt.slice(i + 1)]); S.G = S.G.filter((g) => g !== k); return render(); }
    if (d.gsel) { const it = buildItems(sortRows(rowsNow())).find((i) => i.id === d.gsel); if (it) { const all = it.rows.every((x) => S.sel.has(x.id)); it.rows.forEach((x) => (all ? S.sel.delete(x.id) : S.sel.add(x.id))); } return render(); }
    if (d.sel) { const id = +d.sel, on = !S.sel.has(id);
      if (e.shiftKey && S.last != null) { const r = sortRows(rowsNow()).map((x) => x.id), i = r.indexOf(S.last), j = r.indexOf(id); if (i >= 0 && j >= 0) r.slice(Math.min(i, j), Math.max(i, j) + 1).forEach((k) => S.sel.add(k)); }
      else on ? S.sel.add(id) : S.sel.delete(id);
      S.last = id; return render(); }
    if (d.po) { S.po.has(d.po) ? S.po.delete(d.po) : S.po.add(d.po); return renderPanel(); }
    if (d.ps) { S.ps.has(d.ps) ? S.ps.delete(d.ps) : S.ps.add(d.ps); return renderPanel(); }
    if (d.nck) { const L = leavesOf(NIDX[d.nck]), all = L.every((l) => S.F[l.k] && S.F[l.k].has(l.v)); L.forEach((l) => { S.F[l.k] = S.F[l.k] || new Set(); all ? S.F[l.k].delete(l.v) : S.F[l.k].add(l.v); }); S.po.add(d.nck); S.page = 1; return render(); }
    if (d.lf) { const i = d.lf.indexOf('|'), k = d.lf.slice(0, i), v = d.lf.slice(i + 1); S.F[k] = S.F[k] || new Set(); S.F[k].has(v) ? S.F[k].delete(v) : S.F[k].add(v); S.page = 1; return render(); }
    if (d.g1 != null) { S.G = d.g1 ? [d.g1] : []; S.gdef = 'shut'; S.tog.clear(); S.page = 1; closePop(); return render(); }
    if (d.g2 != null) { S.G = [S.G[0]].concat(d.g2 ? [d.g2] : []); S.gdef = 'shut'; S.tog.clear(); return render(); }
    if (d.mgx) { [...S.mg].forEach(([id, n]) => n === d.mgx && S.mg.delete(id)); S.mgs = S.mgs.filter((n) => n !== d.mgx); if (!S.mgs.length) S.G = S.G.filter((g) => g !== '_mg'); return render(); }
    if (d.bulk) {
      if (d.bulk === 'none') { S.sel.clear(); return render(); }
      if (d.bulk === 'copy') return copyTable(scope());
      if (d.bulk === 'codes') return copyCodes(scope());
      if (d.bulk === 'xl') return dlCsv(scope());
      if (d.bulk === 'grp') { const n = prompt('اسم المجموعة؟', 'مجموعة ' + (S.mgs.length + 1)); if (!n) return; if (!S.mgs.includes(n)) S.mgs.push(n); S.sel.forEach((id) => S.mg.set(id, n)); S.sel.clear(); S.G = ['_mg'].concat(S.G.filter((g) => g !== '_mg')).slice(0, 2); if (!isOpen('/_mg:' + n)) S.tog.add('/_mg:' + n); S.ps.add('group'); return render(); }
      if ((K.acts ? K.acts.map((a) => a[0]).concat('del') : ['hide', 'pub', 'sold', 'del']).includes(d.bulk) && can(d.bulk)) return api.bulk(d.bulk, [...S.sel]);
      return;
    }
    switch (d.a) {
      case 'panel': S.pan = !S.pan; return render();
      case 'clear': S.F = {}; S.QF.clear(); S.q = ''; $('#q').value = ''; return render();
      case 'openall': S.gdef = 'open'; S.tog.clear(); return renderTable();
      case 'closeall': S.gdef = 'shut'; S.tog.clear(); return renderTable();
      case 'autog': S.autoG = !S.autoG; S.gdef = 'shut'; S.tog.clear(); S.page = 1; return render();
      case 'cnew': { const t = prompt('اسم العنوان الجديد؟ (مثلًا: الفلوس كلها)'); if (!t || !t.trim()) return; const ks = orderNow().filter((k) => S.cmark.has(k)); newG(t.trim(), ks, S.cg.indexOf(gOf(ks[0]))); S.cmark.clear(); toast(`✓ ${ks.length} عواميد بقت تحت "${t.trim()}"`); return render(); }
      case 'cunmark': S.cmark.clear(); return renderPanel();
      case 'gadd': newG('عنوان جديد', []); S.pan = true; S.ps.add('cols'); render(); { const i = $('#pan').querySelectorAll('input[data-gname]'); const l = i[i.length - 1]; l && (l.focus(), l.select()); } return;
      case 'more': S.shown += 100; return renderTable();
      case 'addsort': { const used = new Set(S.sorts.map((s) => s.k)); const k = (K.addsort || ['d', 'paid', 'area', 'ppm', 'cr']).find((k) => !used.has(k)); if (k) S.sorts.push({ k, d: 1 }); return render(); }
      case 'colsreset': S.cg = CG0(); S.hide = new Set(HIDE0); S.cmark.clear(); S.fold.clear(); S.xc = new Set(['paid']); return render();
      case 'selall': { const r = rowsNow(), all = r.every((x) => S.sel.has(x.id)); r.forEach((x) => (all ? S.sel.delete(x.id) : S.sel.add(x.id))); return render(); }
      case 'rowx': { const id = +d.id; S.xr.has(id) ? S.xr.delete(id) : S.xr.add(id); return renderTable(); }
      case 'plot': return vPlot(d.id);
      case 'letter': case 'photo': case 'card': return vPlot(d.id, 'info');
      case 'site': { const x = byId(d.id); return window.open(api.site + '/plot/' + encodeURIComponent(x.code), '_blank', 'noopener'); }
      case 'hold': { const x = byId(d.id); closePop(); return x.hrid && api.openReq(x.hrid); }
      case 'req': closePop(); return api.openReq(+d.rid);
      case 'prc': return api.goReviews();
      case 'export': return expMenu(b);
      case 'copy1': return copyCodes([byId(d.id)]);
      case 'copycodes': return copyCodes(scope());
      case 'flip': S.sorts.forEach((s) => (s.d *= -1)); if (S.G.length) S.gs.d *= -1; return render();
      case 'gsd': S.gs.d *= -1; return render();
    }
  });
  SR.addEventListener('change', (e) => {
    const d = e.target.dataset;
    if (d.sk != null) { S.sorts[+d.sk].k = e.target.value; render(); }
    if (d.gname) { gById(d.gname).t = e.target.value.trim(); tidyG(); render(); }
    if (d.cto != null && e.target.value) { const ks = orderNow().filter((k) => S.cmark.has(k)), g = gById(e.target.value); ks.forEach((k) => colTo(k, g.id)); S.cmark.clear(); toast(`✓ ${ks.length} عواميد بقت تحت "${g.t || 'من غير عنوان'}"`); render(); }
  });
  SR.addEventListener('input', (e) => {
    if (e.target.id === 'q') { S.q = e.target.value; S.page = 1; renderTop(); renderTable(); renderBulk(); }
    if (e.target.id === 'psq') { S.psq = e.target.value; renderPanel(); const i = $('#psq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  });
  // right-click / long-press: code → partial-copy menu; any cell → copy its value
  let LP = 0, LPT = null;
  SR.addEventListener('contextmenu', (e) => {
    const cm = e.target.closest('[data-cm]'); if (cm) { e.preventDefault(); return codeMenu(cm.dataset.cm, cm); }
    const td = e.target.closest('td[data-ck]'); if (td) { e.preventDefault(); const x = byId(td.parentNode.dataset.row), c = CK[td.dataset.ck], v = rawVal(c, x); if (v === '') return; clip(String(v)).then((ok) => done(ok, `✓ اتنسخ ${c.t}: ${v}`)); }
  });
  SR.addEventListener('touchstart', (e) => { const cm = e.target.closest('[data-cm]'); if (!cm) return; LPT = setTimeout(() => { LP = 1; codeMenu(cm.dataset.cm, cm); }, 480); }, { passive: true });
  ['touchend', 'touchmove'].forEach((t) => SR.addEventListener(t, () => clearTimeout(LPT), { passive: true }));
  // Ctrl/Cmd + C with no text selected copies the rows as a table
  onKey((e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'c' || inField(e) || selTxt()) return;
    e.preventDefault(); copyTable(scope());
  });
  // drag: a column onto a column (moves before it, under its title) or onto a title (goes under it); a title onto a title (reorders)
  let DRAG = null;
  SR.addEventListener('dragstart', (e) => { const th = e.target.closest('th[data-drag],th[data-gdrag]'); if (!th) return; DRAG = th.dataset.drag ? { k: th.dataset.drag } : { g: th.dataset.gdrag }; th.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text', '.'); });
  const dropAt = (e) => (DRAG && DRAG.k ? e.target.closest('th[data-drag],th[data-gdrop]') : DRAG && DRAG.g ? e.target.closest('th[data-gdrop]') : null);
  SR.addEventListener('dragover', (e) => { const th = dropAt(e); if (!th) return; e.preventDefault(); SR.querySelectorAll('th.over').forEach((t) => t.classList.remove('over')); th.classList.add('over'); });
  SR.addEventListener('drop', (e) => { const th = dropAt(e); if (!th) return; e.preventDefault();
    if (DRAG.k) { if (th.dataset.drag) { if (th.dataset.drag !== DRAG.k) colTo(DRAG.k, gOf(th.dataset.drag).id, th.dataset.drag); } else { colTo(DRAG.k, th.dataset.gdrop); toast(`✓ "${CK[DRAG.k].t}" بقى تحت "${gById(th.dataset.gdrop).t || 'من غير عنوان'}"`); } }
    else { const a = S.cg.findIndex((g) => g.id === DRAG.g), b = S.cg.findIndex((g) => g.id === th.dataset.gdrop); if (a !== b) { const [g] = S.cg.splice(a, 1); S.cg.splice(b, 0, g); } }
    DRAG = null; render(); });
  SR.addEventListener('dragend', () => { DRAG = null; SR.querySelectorAll('th.drag,th.over').forEach((t) => t.classList.remove('drag', 'over')); });
  // zoom: Ctrl + wheel, and two-finger pinch on the table
  $('#tw').addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); const i = ZOOMS.indexOf(S.zoom); S.zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + (e.deltaY < 0 ? 1 : -1)))]; renderTop(); }, { passive: false });
  let PINCH = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  $('#tw').addEventListener('touchstart', (e) => { if (e.touches.length === 2) PINCH = { d: dist(e.touches), z: S.zoom }; }, { passive: true });
  $('#tw').addEventListener('touchmove', (e) => { if (!PINCH || e.touches.length !== 2) return; e.preventDefault(); const z = Math.max(0.7, Math.min(1.5, PINCH.z * dist(e.touches) / PINCH.d)); S.zoom = Math.round(z * 20) / 20; WRAP.style.setProperty('--z', S.zoom); $('#zv').textContent = Math.round(S.zoom * 100) + '%'; }, { passive: false });
  $('#tw').addEventListener('touchend', () => { PINCH = null; });


  // ---------- look 1 (the approved mock): grouped quick filters, quick filters inside the panel, a jump strip, keys ----------
  IC.sort = '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>';
  IC.cols = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>';
  IC.bolt = '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>';
  IC.scale = '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>';
  const QG = K.QG || [['السعر', ['top', 'deal', 'over']], ['ناقصها حاجة', ['miss', 'unver', 'noltr']], ['الشغل والمخطط', ['reqs', 'card']]];
  function groupQK() {
    const qk = $('#qk'), btn = (k) => qk.querySelector(`[data-qk="${k}"]`);
    const box = QG.map(([t, ks]) => { const g = document.createElement('div'); g.className = 'qg'; g.innerHTML = `<span class="qgt">${t}</span><div class="qgb"></div>`; ks.forEach((k) => { const b = btn(k); if (b) g.lastChild.appendChild(b); }); return g; });
    qk.replaceChildren(...box);
  }
  S.ps.add('quick');
  function quickSec() {
    const n = (k, fn) => P.filter((x) => pass(x, 'q:' + k) && fn(x)).length;
    return sec('quick', 'الفلاتر السريعة', () => QG.map(([t, ks]) => `<div class="pqg"><span class="qgt">${t}</span><div class="pqb">${ks.map((k) => { const q = QK.find((z) => z[0] === k), c = n(k, q[2]); return `<button class="qc ${S.QF.has(k) ? 'on' : ''} ${c ? '' : 'z'}" style="--c:${q[3]}" data-qk="${k}"><b class="num">${c}</b>${q[1]}</button>`; }).join('')}</div></div>`).join(''), S.QF.size || '');
  }
  let CUR = 'filter';
  const nfN = () => Object.values(S.F).reduce((a, s) => a + s.size, 0) + S.QF.size;
  const navItems = () => [['quick', 'السريعة', 'bolt', S.QF.size], ['sort', 'الفرز', 'sort', S.sorts.length], ['filter', 'الفلتر', 'funnel', nfN()], ['group', 'التجميع', 'grp', effG().length], ['cols', 'العواميد', 'cols', S.hide.size || '', S.hide.size ? S.hide.size + ' عمود مخفي' : '']];
  const navBtn = ([k, t, ic, n, tip]) => `<button data-jump="${k}"${tip ? ` title="${tip}"` : ''} class="${S.pan && CUR === k ? 'on' : ''}">${ico(ic)}<span>${t}</span>${n ? `<i class="num">${n}</i>` : ''}</button>`;
  function jump(k) {
    CUR = k; S.pan = true; S.ps.add(k); S.psq = ''; render();
    const h = $(`#pan [data-ps="${k}"]`), pb = $('#pan .pb'); if (h && pb) pb.scrollTo({ top: pb.scrollTop + h.closest('.sec').getBoundingClientRect().top - pb.getBoundingClientRect().top - 6, behavior: 'smooth' });
  }
  const _top = renderTop;
  renderTop = function () {
    _top(); groupQK();
    $('#q').placeholder = K.ph ? K.ph : mob ? 'دوّر: كود، حي، بائع، مصدر…' : 'دوّر: كود، حي، اسم البائع أو رقمه، مصدر…   (اضغط / عشان تدوّر)';
    const n = api.reviews(), pg = $('#prcgo'); pg.hidden = !n;
    if (n) pg.innerHTML = `${ico('scale')}<span><b>قطع مستنية مراجعة السعر · <span class="num">${n}</span></b><small>افتح "مراجعة السعر" وقرّر: قنبلة ولا أرشيف</small></span>${ico('left').replace('class="ic"', 'class="ic ch"')}`;
  };
  const _pan = renderPanel;
  renderPanel = function () {
    _pan();
    const pb = $('#pan .pb'); if (pb && !S.psq.trim()) { const st = pb.scrollTop; pb.insertAdjacentHTML('afterbegin', quickSec()); pb.scrollTop = st; }
    if (pb) pb.insertAdjacentHTML('beforebegin', `<div class="jmp">${navItems().map(navBtn).join('')}</div>`);
  };
  SR.addEventListener('click', (e) => { const b = e.target.closest('[data-jump]'); if (b) jump(b.dataset.jump); });
  onKey((e) => {
    if (e.key === '/' && !inField(e)) { e.preventDefault(); $('#q').focus(); return; }
    if (e.key !== 'Escape') return;
    if (POP) return closePop();
    if (inField(e)) return e.composedPath()[0].blur();
    if (S.pan) { S.pan = false; render(); }
  });
  // remember the table's look on this device (sorting, columns, titles, zoom, numbers, paging)
  const KEEP = K.keep || 'telad.bank';
  function keep() {
    try { localStorage.setItem(KEEP, JSON.stringify({ sorts: S.sorts, hide: [...S.hide], cg: S.cg, fold: [...S.fold], xc: [...S.xc], zoom: S.zoom, short: S.short, mode: S.mode, size: S.size, autoG: S.autoG, gs: S.gs, pan: mob ? undefined : S.pan })); } catch (e) { /* full or blocked */ }
  }
  (function restoreKeep() {
    let k; try { k = JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch (e) { k = null; }
    if (!k) return;
    const known = new Set(MAINS);
    if (Array.isArray(k.cg) && k.cg.every((g) => g && Array.isArray(g.cols) && g.cols.every((c) => known.has(c))) && MAINS.every((c) => k.cg.some((g) => g.cols.includes(c)))) { S.cg = k.cg; GID = S.cg.length + 1; S.cg.forEach((g) => { if (String(g.id).startsWith('u')) GID = Math.max(GID, +String(g.id).slice(1) + 1 || 0); }); }
    if (Array.isArray(k.sorts) && k.sorts.every((s) => CK[s.k] && (s.d === 1 || s.d === -1))) S.sorts = k.sorts.slice(0, 3);
    if (Array.isArray(k.hide)) S.hide = new Set(k.hide.filter((c) => CK[c]));
    if (Array.isArray(k.fold)) S.fold = new Set(k.fold);
    if (Array.isArray(k.xc)) S.xc = new Set(k.xc.filter((c) => CK[c]));
    if (ZOOMS.includes(k.zoom)) S.zoom = k.zoom;
    if (typeof k.short === 'boolean') S.short = k.short;
    if (k.mode === 'pages' || k.mode === 'list') S.mode = k.mode;
    if ([25, 50, 100].includes(k.size)) S.size = k.size;
    if (typeof k.autoG === 'boolean') S.autoG = k.autoG;
    if (k.gs && (k.gs.by === 'name' || k.gs.by === 'count')) S.gs = k.gs;
    if (!mob && typeof k.pan === 'boolean') S.pan = k.pan;
  })();
  const _render = render;
  render = function () { _render(); keep(); };
  // phone ↔ computer
  MQ.addEventListener('change', () => { mob = MQ.matches; WRAP.classList.toggle('mob', mob); S.pan = !mob; render(); });
  WRAP.classList.toggle('mob', mob);

  let saved = null;
  return {
    el: host,
    setData(rows) {
      P = rows.map(prep);
      for (const k in AV) delete AV[k];
      const ids = new Set(P.map((x) => x.id));
      [...S.sel].forEach((id) => ids.has(id) || S.sel.delete(id));
      [...S.xr].forEach((id) => ids.has(id) || S.xr.delete(id));
      render();
    },
    clearSel() { S.sel.clear(); render(); },
    save() { const tw = $('#tw'), pb = $('#pan .pb'); saved = { t: tw.scrollTop, l: tw.scrollLeft, p: pb ? pb.scrollTop : 0 }; },
    restore() { if (!saved) return; const tw = $('#tw'), pb = $('#pan .pb'); tw.scrollTop = saved.t; tw.scrollLeft = saved.l; if (pb) pb.scrollTop = saved.p; },
    destroy() { kc.abort(); closePop(); },
  };
}
