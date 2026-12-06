// Styles for the team desk (lib/desk-ui.js), scoped inside its shadow root.
// Layout: one calm column (max 560px), sticky header + tabs, bottom sheets stacked one over another.
export const DESK_CSS = String.raw`
:host{display:block;
  --bg:#F5F1E8; --card:#FFFFFF; --ink:#15213B; --muted:#5D6578; --line:#E7DFD0; --soft:#F1ECE3;
  --gold:#F0A63A; --gold-bg:#FDF3E1;
  --ok:#2F6B47; --ok-bg:#E8F3EC; --warn:#8A5A0E; --warn-bg:#FDF0DA; --bad:#B4441F; --bad-bg:#FBE9E1; --blue:#22335A; --blue-bg:#E8EEF8;
  --fd:var(--font-display),Tahoma,sans-serif; --fb:var(--font-body),Tahoma,sans-serif;
  color-scheme:light;
}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
.dkr{color:var(--ink);font-family:var(--fb);font-size:14.5px;line-height:1.55;direction:rtl;-webkit-tap-highlight-color:transparent;background:var(--bg);min-height:100vh}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0;padding:0;text-align:inherit}
a{color:inherit}
:focus-visible{outline:2.5px solid var(--gold);outline-offset:2px}
h1,h2,h3,p{margin:0}
h1,h2,h3{font-family:var(--fd);font-weight:700;text-wrap:balance}
svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.num{font-variant-numeric:tabular-nums}
.app{max-width:560px;margin:0 auto;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}

/* header: navy with a faint gold weave, gold rule under it (شكل ٢، 15/11) */
.hd{position:relative;background:#15213B;color:#F5E9D3;border-bottom:3px solid var(--gold);overflow:hidden}
.hd::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(240,166,58,.06) 0 2px,transparent 2px 14px);pointer-events:none}
.hd>*{position:relative}
.hd-in{display:flex;align-items:center;gap:8px;padding-top:max(12px,env(safe-area-inset-top,0px));padding-bottom:6px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.brand{font-family:var(--fd);font-size:24px;font-weight:800;color:var(--gold)}
.me{flex:1;min-width:0;display:grid;line-height:1.3}
.me b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#FFFFFF}
.me span{font-size:12px;color:#C9BFA9}
.ib{position:relative;min-width:42px;height:42px;border-radius:10px;border:1px solid rgba(240,166,58,.4);color:#F5E9D3;display:grid;place-items:center;padding:0 8px;font-size:12.5px;font-weight:600}
.ib b{position:absolute;top:-6px;left:-6px;min-width:20px;height:20px;border-radius:99px;background:#E0532B;color:#FFFFFF;font-size:11px;display:grid;place-items:center;padding:0 5px}
.actas{display:flex;align-items:center;gap:8px;margin:4px 16px 0;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.07);font-size:12.5px;color:#C9BFA9}
.actas.on{background:rgba(240,166,58,.2);color:#FFD08A;font-weight:600}
.actas select{flex:1;min-width:0;min-height:36px;border:0;border-radius:8px;background:#FFFFFF;padding:0 8px;font-size:13.5px;font-weight:600;color:var(--ink)}
.hello{font-family:var(--fd);font-size:20px;font-weight:700;color:#FFFFFF;padding:10px max(16px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px))}
.hello small{display:block;font-family:var(--fb);font-size:13px;font-weight:400;color:#C9BFA9}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px 16px 16px}
.stat{border:1px solid rgba(240,166,58,.35);border-radius:12px;padding:8px 12px;display:grid}
.stat b{font-family:var(--fd);font-size:24px;line-height:1.15;color:var(--gold)}
.stat.bad b{color:#FF9C7E}
.stat span{font-size:12px;color:#E4D8C0}
/* big tabs: an icon strip, the open one underlined in gold; sticks on top while scrolling */
.tabs{position:sticky;top:0;z-index:5;display:flex;overflow-x:auto;scrollbar-width:none;background:var(--card);border-bottom:1px solid var(--line);padding-left:max(6px,env(safe-area-inset-left,0px));padding-right:max(6px,env(safe-area-inset-right,0px))}
.tabs::-webkit-scrollbar{display:none}
.tab{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:62px;padding:11px 10px 8px;border-bottom:3px solid transparent;font-family:var(--fd);font-weight:600;font-size:13px;color:#7A8296}
.tab svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.tab i{position:absolute;top:5px;left:4px;font-style:normal;font-family:var(--fb);font-size:10.5px;font-weight:700;background:#EFE8DA;color:var(--ink);border-radius:99px;padding:0 6px;line-height:17px}
.tab.on{color:var(--ink);border-bottom-color:var(--gold)}
.tab.on svg{color:#C9822B}
.tab.on i{background:var(--gold)}

/* page */
.pg{display:flex;flex-direction:column;gap:10px;padding-block:14px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.flt{display:flex;gap:6px;flex-wrap:wrap}
.fc{min-height:36px;padding:0 13px;border-radius:99px;border:1.5px solid var(--line);background:var(--card);font-size:13px;font-weight:600}
.fc.on{background:var(--ink);border-color:var(--ink);color:#FFFFFF}
.sortr{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted)}
.sortr select{min-height:38px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);padding:0 8px;font-size:13.5px;font-weight:600;color:var(--ink)}
.empty{text-align:center;color:var(--muted);padding:36px 12px}
.sub{font-size:12.5px;color:var(--muted)}
.sec-t{font-size:14px;color:var(--muted);font-family:var(--fb);font-weight:600;margin-top:4px}

/* request card */
.rc{display:grid;gap:6px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.rc:hover{border-color:#D6CAB3}
.rc.late{border-color:#EDBBA6}
.rc-top{display:flex;align-items:baseline;gap:8px}
.rc-top b{font-family:var(--fd);font-size:16px}
.code{margin-inline-start:auto;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.chips{display:flex;gap:6px;flex-wrap:wrap}
button.chip{border:1px solid var(--line);cursor:pointer;font-family:inherit;padding:5px 11px}
.chip{display:inline-flex;align-items:center;gap:4px;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600;background:var(--soft);color:var(--ink);white-space:nowrap}
.c-me{background:var(--gold-bg);color:var(--warn)}
.c-ok{background:var(--ok-bg);color:var(--ok)} .c-warn{background:var(--warn-bg);color:var(--warn)} .c-bad{background:var(--bad-bg);color:var(--bad)} .c-blue{background:var(--blue-bg);color:var(--blue)}
.task{display:grid;gap:8px;background:var(--bad-bg);border:1px solid #EDBBA6;border-radius:14px;padding:12px 14px}

/* sheet */
.ov{position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center}
.scrim{position:absolute;inset:0;background:rgba(21,33,59,.42)}
.sheet{position:relative;width:100%;max-width:560px;max-height:calc(92% - env(safe-area-inset-top,0px));background:var(--card);border-radius:20px 20px 0 0;display:flex;flex-direction:column;animation:up .22s ease-out}
.sheet.lvl2{box-shadow:0 -10px 30px rgba(21,33,59,.18)}
.peek{position:absolute;inset:auto 0 100%;margin:0 auto 6px;width:calc(100% - 36px);max-width:520px;height:10px;border-radius:12px 12px 0 0;background:#E5DED2}
@keyframes up{from{transform:translateY(24px);opacity:.6}}
.sh-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line)}
.sh-h h2{flex:1;min-width:0;font-size:17px}
.x{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;color:var(--muted)}
.x:hover{background:var(--soft)}
.sh-b{overflow-y:auto;overscroll-behavior:contain;padding-block:14px;display:flex;flex-direction:column;gap:14px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.sh-b>*{flex-shrink:0}
.sh-f{border-top:1px solid var(--line);padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:8px}
.sh-f .btn{flex:1}
.btn{min-height:46px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);font-family:var(--fd);font-weight:700;font-size:14.5px;display:inline-flex;align-items:center;justify-content:center;padding:0 12px;text-decoration:none}
.btn.pri{background:var(--gold);border-color:var(--gold)}
.btn.dark{background:var(--ink);border-color:var(--ink);color:#FFFFFF}
.btn.red{color:var(--bad)}
.btn.wa{background:#E9FBF0;border-color:#BDEFD0;color:#146C3A}
.sh-f .btn.ghost{flex:0 0 auto;color:var(--muted)}
.btn.sm{min-height:40px;font-size:13px}
.btn:disabled{opacity:.45;cursor:not-allowed}
.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pushb{display:grid;gap:6px;background:var(--card);border:1.5px dashed var(--gold);border-radius:14px;padding:12px;margin:0 0 12px}
.pushb b{font-family:var(--fd);font-size:15px}
.seen{color:var(--muted)}
.bdrow{display:grid;grid-template-columns:auto 1fr 1fr auto;gap:6px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--line)}
.bdrow b{font-size:13px;white-space:nowrap}.bdrow small{color:var(--muted);font-weight:400}
.bdrow input{min-width:0;width:100%;padding:7px 8px;border:1px solid var(--line);border-radius:8px;font:inherit;font-variant-numeric:tabular-nums}
.seen.on{color:var(--ok);font-weight:600}
.bcnt{display:inline-block;min-width:22px;text-align:center;background:var(--gold-bg);color:var(--ink);border-radius:8px;padding:0 6px;font-size:12px}
.lg.sub1{padding-inline-start:18px;font-size:13px;opacity:.9}

.blk{display:grid;gap:8px}
.blk>h3{font-size:14px;color:var(--muted);font-family:var(--fb);font-weight:600}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.facts div{background:var(--card);padding:8px 12px;display:grid;min-width:0}
.facts div.w{grid-column:1/-1}
.facts span{font-size:12px;color:var(--muted)} .facts b{font-variant-numeric:tabular-nums;overflow-wrap:anywhere;font-weight:600}
.photo{width:100%;max-width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;background:var(--soft);display:block}

/* path stepper */
.path{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:relative}
.path::before{content:"";position:absolute;top:13px;right:12.5%;left:12.5%;height:2px;background:var(--line)}
.pn{position:relative;display:grid;justify-items:center;gap:3px;text-align:center;min-width:0}
.pn i{width:28px;height:28px;border-radius:50%;background:var(--card);border:2px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700;color:var(--muted)}
.pn b{font-size:12px} .pn span{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.pn.done i{background:var(--ink);border-color:var(--ink);color:#FFFFFF}
.pn.now i{background:var(--gold);border-color:var(--gold);color:var(--ink);box-shadow:0 0 0 4px var(--gold-bg)}
.pn.fyi i{border-style:dashed}
.dir{font-size:12.5px;color:var(--muted);text-align:center}

/* statuses */
.sts{display:grid;gap:6px}
.st{display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 10px;border:1.5px solid var(--line);border-radius:12px;width:100%}
.st i{width:22px;height:22px;border-radius:7px;border:2px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:13px;flex:none}
.st.on{border-color:#BFDCCB;background:var(--ok-bg)} .st.on i{background:var(--ok);border-color:var(--ok);color:#FFFFFF}
.st small{margin-inline-start:auto;font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.st:disabled{cursor:default}

/* log */
.log{display:grid}
.lg{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:8px 0;border-bottom:1px dashed var(--line);width:100%}
.lg:last-child{border:0}
.lg::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--line);margin-top:8px;grid-row:span 3}
.lg.new::before{background:var(--bad)}
.lg b{font-weight:600} .lg time{font-size:11.5px;color:var(--muted)}
.lg q{display:block;quotes:none;background:var(--soft);border-radius:8px;padding:6px 10px;font-size:13.5px}
.lg q.instr{background:var(--gold-bg)}

/* forms */
.fld{display:grid;gap:6px}
.fld>span{font-size:13px;font-weight:600}
textarea,input[type=text],input[type=tel]{width:100%;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card);font-size:15px}
textarea{min-height:84px;resize:vertical}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;background:var(--soft);padding:4px;border-radius:12px}
.seg button{min-height:38px;border-radius:9px;font-size:13px;font-weight:600;color:var(--muted)}
.seg button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 4px rgba(21,33,59,.1)}
.pick{display:grid;gap:6px}
.opt{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px}
.opt.on{border-color:var(--gold);background:var(--gold-bg)}
.opt .rd{width:20px;height:20px;border-radius:50%;border:2px solid var(--line);flex:none}
.opt.on .rd{border:6px solid var(--ink)}
.opt .tx{display:grid;flex:1;min-width:0} .opt .tx span{font-size:12.5px;color:var(--muted)}
.opt:disabled{opacity:.5;cursor:not-allowed}
.tag-s{font-size:11px;font-weight:700;background:var(--ok-bg);color:var(--ok);border-radius:99px;padding:1px 8px}

/* mirror + reports */
.team{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.team header{display:flex;align-items:baseline;gap:8px;padding:10px 14px;background:var(--soft)}
.team header b{font-family:var(--fd);font-size:15px}
.mr{display:flex;align-items:center;gap:10px;width:100%;padding:10px 14px;border-top:1px solid var(--line)}
.team header+.mr{border-top:0}
.av{width:34px;height:34px;border-radius:50%;background:var(--blue-bg);color:var(--blue);display:grid;place-items:center;font-weight:700;flex:none;position:relative}
.av.on::after,.av.off::after{content:"";position:absolute;bottom:-1px;left:-1px;width:11px;height:11px;border-radius:50%;border:2px solid var(--card)}
.av.on::after{background:#3AA167} .av.off::after{background:#B9B2A5}
.mr .nm{flex:1;min-width:0;display:grid} .mr .nm span{font-size:12px;color:var(--muted)}
.mr .ct{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tl{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;display:grid}
.tl b{font-family:var(--fd);font-size:22px;font-variant-numeric:tabular-nums}
.tl span{font-size:12px;color:var(--muted)}
.tl.bad b{color:var(--bad)} .tl.ok b{color:var(--ok)}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:grid;gap:10px}
.card h3{font-size:15px}
.bar{display:grid;grid-template-columns:92px 1fr auto;gap:10px;align-items:center;font-size:13px}
.bar div{height:10px;border-radius:99px;background:var(--soft);overflow:hidden}
.bar div i{display:block;height:100%;background:var(--ink);border-radius:99px}
.bar b{font-variant-numeric:tabular-nums;font-size:12.5px;min-width:64px;text-align:left}
.tbl{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
th{font-weight:600;color:var(--muted);font-size:12px;text-align:right;padding:6px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:9px 6px;border-bottom:1px solid var(--line);white-space:nowrap}
tbody tr:last-child td{border:0}
tbody tr{cursor:pointer} tbody tr:hover td{background:#FBF8F3}
td .r{font-size:11.5px;color:var(--muted);display:block}
.kv{display:grid;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.kv div{display:flex;gap:8px;padding:9px 12px;border-top:1px solid var(--line);font-size:13.5px}
.kv div:first-child{border-top:0}
.kv span{color:var(--muted)} .kv b{margin-inline-start:auto;font-variant-numeric:tabular-nums;text-align:left}
.sw{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 4px}
.tg{width:44px;height:26px;border-radius:99px;background:#CFC8BB;position:relative;flex:none;transition:background .15s}
.tg::after{content:"";position:absolute;top:3px;right:3px;width:20px;height:20px;border-radius:50%;background:#FFFFFF;transition:right .15s}
.tg.on{background:#3AA167} .tg.on::after{right:21px}

/* team admin */
.rch{display:flex;flex-wrap:wrap;gap:6px}
.rch button{border:1.5px solid var(--line);background:var(--card);border-radius:99px;padding:6px 12px;min-height:38px;font-size:13px}
.rch button.on{background:var(--ink);border-color:var(--ink);color:#FFFFFF}
.bigcode{font-family:var(--fd);font-size:40px;letter-spacing:6px;direction:ltr;text-align:center}

.dkr.chat-on .toast{bottom:calc(96px + env(safe-area-inset-bottom,0px))}
.ib b.cat{background:var(--gold);color:var(--ink)}
.toast{position:fixed;z-index:40;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom,0px));width:min(520px,calc(100% - 32px));background:var(--ink);color:#FFFFFF;border-radius:14px;padding:12px 14px;font-size:13.5px;box-shadow:0 8px 24px rgba(21,33,59,.25)}
@media (max-width:380px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
/* folding groups: the title opens/closes; a line comes down from it with a curved branch to each item */
.grp,.card.grp,.team.grp,.blk.grp{background:#FBF6EC;border:1.5px solid #EEDFC2;border-radius:20px;padding:10px;display:grid;gap:0;overflow:visible}
.grp-h{display:flex;align-items:center;gap:8px;width:100%;text-align:right;background:var(--card);border:2px dashed var(--gold);border-radius:14px;padding:10px 14px;min-height:48px;cursor:pointer}
.grp-t{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;flex:1;min-width:0;font-family:var(--fd);font-weight:700;font-size:15px;color:var(--ink)}
.grp-t b{font:inherit}
.grp-t .sub{font-family:var(--fb);font-weight:400;font-size:12px;color:var(--muted)}
.grp-h .chev{flex:none;width:9px;height:9px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:translateY(-2px) rotate(45deg);transition:transform .15s}
.grp.shut .grp-h .chev{transform:rotate(135deg)}
.grp.shut .grp-b{display:none}
.grp-b{display:grid;gap:10px;padding:10px 26px 2px 0}
.br{position:relative;background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:10px 12px;display:grid;gap:8px;min-width:0}
.br::before{content:"";position:absolute;right:-18px;top:-12px;width:14px;height:min(calc(50% + 12px),40px);border-right:3px solid #D9C69B;border-bottom:3px solid #D9C69B;border-bottom-right-radius:12px;pointer-events:none}
.br:not(:last-child)::after{content:"";position:absolute;right:-18px;top:-12px;bottom:-11px;border-right:3px solid #D9C69B;pointer-events:none}
.br>.mr{border-top:0;padding:0}
.br>.rc{border:0;padding:0;background:none}
.rmi{display:grid;gap:4px}
.rmi .g2,.rmi>.btn{margin-top:6px}
.btn.red{color:var(--bad);border-color:#EDBBA6}
.srch{width:100%;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card);font-size:15px}
.vlist{display:grid;gap:6px}
.vrow{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1.5px solid var(--line);border-radius:12px;background:var(--card)}
.vrow input{width:20px;height:20px;flex:none;accent-color:var(--ink)}
.vrow>span{flex:1;min-width:0;display:grid}
label.btn{cursor:pointer}
/* list tabs: "الكل" as a title with its count, the minor filters under it, sort and filter */
.scope{display:grid}
.all{display:flex;align-items:center;gap:10px;width:100%;border-bottom:1px solid #E2D6BE;padding:2px 2px 10px;text-align:right}
.all b{font-family:var(--fd);font-size:20px}
.all.on b{text-decoration:underline;text-decoration-color:var(--gold);text-decoration-thickness:3px;text-underline-offset:7px}
.all small{color:var(--muted);font-size:12px}
.all .n{font-family:var(--fd);font-size:28px;font-weight:800;margin-inline-start:auto;color:#C9822B}
.minor{display:flex;flex-wrap:wrap;gap:6px;padding-top:10px}
.mn{font-size:13px;font-weight:600;color:#5C6478;padding:4px 11px;border-radius:8px;border:1px solid #DCCFB5;background:transparent;min-height:34px}
.mn em{font-style:normal;color:var(--ink);margin-inline-start:5px}
.mn.on{background:var(--ink);border-color:var(--ink);color:#F5E9D3}
.mn.on em{color:var(--gold)}
.mn.bad em{color:var(--bad)}
.ltools{display:flex;align-items:center;gap:8px}
.ltools select{border-radius:8px;border-color:#DCCFB5}
.fbtn{margin-inline-start:auto;display:flex;align-items:center;gap:6px;min-height:38px;border:1px solid #DCCFB5;border-radius:8px;padding:0 12px;background:var(--card);font-weight:600;font-size:13px}
.fbtn svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.fbtn.on{border-color:var(--ink)}
.fbtn b{background:var(--gold);border-radius:99px;padding:0 7px;font-size:11px}
.lcnt{font-size:12px;color:var(--muted)}
#llist{display:grid;gap:10px}
/* card: a thin colored bar on top for the deadline, a navy square with the holder's first letter, one status line, one quiet line */
.rc.ca{position:relative;overflow:hidden;display:flex;align-items:flex-start;gap:12px;border-radius:8px;padding:14px 14px 12px;text-align:right}
.rc.ca::before{content:"";position:absolute;top:0;right:0;left:0;height:3px;background:var(--st)}
.cav{flex:none;width:38px;height:38px;border-radius:8px;background:var(--ink);color:var(--gold);display:grid;place-items:center;font-family:var(--fd);font-weight:700;font-size:15px;margin-top:2px}
.cav svg{width:19px;height:19px}
.cb{flex:1;min-width:0;display:grid;gap:4px}
.ca .rc-top b{font-size:16.5px}
.ca .cw{display:flex;align-items:center;gap:8px;font-size:13px;flex-wrap:wrap}
.ca .who{font-weight:600}
.ca .who .me{color:var(--warn)}
.ca .who .rl{color:var(--muted);font-weight:400}
.ca .tm{margin-inline-start:auto;display:inline-flex;align-items:center;gap:5px;font-weight:700;font-size:12px;color:var(--ok);border:1px solid currentColor;border-radius:6px;padding:2px 8px;white-space:nowrap}
.ca .tm.bad{color:var(--bad)}.ca .tm.warn{color:var(--warn)}
.ca .tm.plain{color:var(--muted);font-weight:600;border:0;padding:0}
.ca .cx{font-size:12px;color:var(--muted)}
.rbad{color:var(--bad);font-weight:700}
.wac{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;display:grid;gap:10px;margin-top:10px}
.wac.off{opacity:.55}
.wahd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.wahd b{flex:1;min-width:0}.wahd input{width:20px;height:20px;accent-color:var(--ink)}
.waimgs{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.wath{display:grid;gap:3px;justify-items:center;font-size:11px;color:var(--muted)}
.wath img,.wath i{width:96px;height:96px;object-fit:cover;border-radius:10px;border:1px solid var(--line);background:var(--soft);display:grid;place-items:center;font-style:normal}
.watx{white-space:pre-wrap;font:inherit;font-size:12.5px;background:var(--soft);border-radius:10px;padding:8px 10px;margin:6px 0 0;max-height:260px;overflow:auto}
.walo{display:flex;gap:10px;align-items:center}.walo select{flex:1;min-width:0}
.wapk{border:1px solid var(--line);cursor:pointer}.wapk.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.hint{margin:0 0 10px;padding:8px 10px;border-radius:10px;background:#FDF3E1;border:1px solid #F3D9A8;font-size:12.5px;line-height:1.6;color:#15213B}
.wanote{background:var(--bad-bg);color:var(--bad);border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600}
.rwarn{color:var(--warn);font-weight:700}
.kv.calc div{align-items:center} .kv small.r{display:block;font-size:11.5px;color:var(--muted);font-weight:400;margin-top:2px} .kv div.hl{background:#FBF5EA} .kv div.hl span{color:var(--ink);font-weight:700}
.kv b small{font-size:11px;color:var(--muted);font-weight:400}
.rok{color:var(--ok);font-weight:700}
.mapw{border-radius:12px;overflow:hidden;border:1px solid var(--line);background:#FBF8F2;margin-bottom:10px}.mapw svg{display:block;width:100%;height:auto}
/* 3/12: the desk's icon rule (svg{stroke:currentColor;stroke-width:2}) must not reach the plan maps: it drew the labels as blobs and thickened every outline */
.pmap{stroke:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter}.pmap text{stroke:none}
.pmap .sl{font:600 3.2px var(--fb,sans-serif);fill:#5D6578;text-anchor:middle}.pmap .wl{font:700 3.4px var(--fd,sans-serif);fill:#F0A63A;text-anchor:middle}.pmap .nl{font:700 3.2px var(--fd,sans-serif);fill:#15213B;text-anchor:middle}.pmap .fl{font:700 3.5px var(--fb,sans-serif);fill:#fff;text-anchor:middle}
.facts div.upl{background:var(--gold-bg)}.facts div.upl b{color:var(--warn)}
.br>.rc.ca{padding:0}.br>.rc.ca::before{display:none}

/* ---- بنك القطع (2/12، موكب): icon tabs, quick chips, sheets inside sheets, date groups, 3 views ---- */
.bi{width:18px;height:18px;flex:none}.bi.big{width:40px;height:40px;stroke-width:1.5}
@keyframes bkRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes bkPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
@keyframes bkGrow{from{transform:scaleY(0)}}
.bk-tabs{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;margin:0 -2px;scrollbar-width:none;scroll-snap-type:x proximity}.bk-tabs::-webkit-scrollbar{display:none}
.bk-tb{flex:none;scroll-snap-align:start;min-width:88px;display:grid;justify-items:start;gap:2px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 11px 8px;box-shadow:0 3px 10px rgba(21,33,59,.06);transition:transform .2s,background .2s,color .2s}
.bk-tb:active{transform:scale(.95)}
.bk-ti{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,#fff);color:var(--c);transition:.2s}
.bk-tt{font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap}.bk-tb b{font:800 19px/1 var(--fd)}
.bk-tb.on{background:var(--ink);color:#fff;border-color:var(--ink);transform:translateY(-2px)}.bk-tb.on .bk-ti{background:var(--gold);color:var(--ink)}.bk-tb.on .bk-tt{color:#C9D0E0}
.bk-bar{padding:8px 0 6px;margin-top:2px}
.bk-srch{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 12px;transition:box-shadow .2s,border-color .2s}
.bk-srch:focus-within{border-color:var(--gold);box-shadow:0 0 0 4px var(--gold-bg)}.bk-srch .bi{color:var(--muted)}
.bk-srch input{flex:1;min-width:0;border:0;outline:0;background:none;padding:11px 0;font-size:14px}
.bk-ctl{display:flex;gap:8px;margin-top:8px;align-items:center}
.bk-cb{display:inline-flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:7px 11px;font-weight:600;font-size:13px;position:relative;transition:transform .15s;white-space:nowrap}
.bk-cb:active{transform:scale(.95)}.bk-cb b{position:absolute;top:-7px;left:-7px;min-width:20px;height:20px;border-radius:99px;background:var(--gold);color:var(--ink);display:grid;place-items:center;font:800 11px var(--fd);animation:bkPop .35s}
.bk-vsw{margin-inline-start:auto;display:flex;background:#ECE6DA;border-radius:12px;padding:3px}
.bk-vsw button{width:36px;height:30px;border-radius:9px;display:grid;place-items:center;color:var(--muted);transition:.2s}.bk-vsw button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(21,33,59,.15)}
.bk-q{display:flex;gap:6px;overflow-x:auto;margin-top:8px;scrollbar-width:none}.bk-q::-webkit-scrollbar{display:none}.bk-q:empty{display:none}
.bk-qk{flex:none;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-size:12.5px;font-weight:600;color:var(--muted);transition:.2s}
.bk-qk .bi{width:15px;height:15px}.bk-qk b{font:700 11px var(--fd);background:var(--soft);border-radius:99px;padding:0 6px}
.bk-qk.on{background:var(--gold-bg);border-color:var(--gold);color:var(--ink)}.bk-qk.on b{background:var(--gold)}
.bk-act{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.bk-ac{display:inline-flex;align-items:center;gap:4px;background:var(--ink);color:#fff;border-radius:99px;padding:4px 6px 4px 11px;font-size:12.5px;font-weight:600;animation:bkPop .3s}.bk-ac .bi{width:14px;height:14px}
.bk-ac.clr{background:none;color:var(--bad);border:1px dashed var(--bad)}
.bk-cnt{color:var(--muted);font-size:13px;margin:6px 2px 0}.bk-cnt>b{color:var(--ink);font:700 15px var(--fd)}
.bk-dh{position:sticky;top:calc(var(--tabs-h,64px) + 6px);z-index:3;display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;font-size:14px}
.bk-dh span{display:inline-flex;align-items:center;gap:6px;background:var(--ink);color:#fff;border-radius:99px;padding:3px 12px 3px 14px}.bk-dh span .bi{width:15px;height:15px;color:var(--gold)}
.bk-dh em{font-style:normal;color:var(--muted);font:600 12px var(--fd)}
.bkc{display:grid;gap:7px;width:100%;text-align:start;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:11px 14px 9px;margin-bottom:10px;position:relative;overflow:hidden;animation:bkRise .4s both;transition:transform .15s,box-shadow .2s}
.bkc::before{content:"";position:absolute;inset:0 0 0 auto;width:4px;background:var(--c)}
.bkc:active{transform:scale(.985)}@media(hover:hover){.bkc:hover{box-shadow:0 6px 18px rgba(21,33,59,.08)}}
.bkc-h{display:flex;align-items:center;justify-content:space-between;gap:8px}.bkc-h .code{font:700 15px var(--fd)}
.stc{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border-radius:99px;padding:2px 9px;white-space:nowrap;max-width:68%;overflow:hidden;text-overflow:ellipsis}.stc .bi{width:14px;height:14px}
.bkc-m{display:flex;align-items:flex-end;justify-content:space-between;gap:8px}
.bkc-big{display:grid}.bkc-big small{color:var(--muted);font-size:11.5px}.bkc-big b{font:800 21px/1.15 var(--fd)}.bkc-big em{font-style:normal;color:var(--muted);font:500 11.5px var(--fd)}
.bkc-sq{display:grid;place-items:center;min-width:58px;height:50px;border-radius:12px;background:var(--soft);border:1px solid var(--line)}.bkc-sq b{font:800 17px/1 var(--fd)}.bkc-sq small{font-size:10px;color:var(--muted)}
.bkc-t{display:flex;flex-wrap:wrap;gap:5px}.bkc-t span{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:600;color:var(--muted);background:var(--soft);border-radius:8px;padding:2px 7px}.bkc-t .bi{width:13px;height:13px}
.bkc-t .t-gold{background:var(--gold);color:var(--ink)}.bkc-t .t-nv{background:var(--ink);color:#fff}.bkc-t .t-warn{background:var(--warn-bg);color:var(--warn)}.bkc-t .t-bad{background:var(--bad-bg);color:var(--bad)}.bkc-t .t-fire{background:#FDEBE3;color:#C0512C}
.bkc-f{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--muted);border-top:1px dashed var(--line);padding-top:6px}.bkc-f .bi{width:14px;height:14px}
.bkc-f i{margin-inline-start:auto;display:inline-flex;align-items:center;gap:3px;font-style:normal;color:var(--ok);font-weight:700}
.bk-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
.bkt{display:grid;gap:2px;text-align:start;background:var(--card);border:1px solid var(--line);border-top:4px solid var(--c);border-radius:14px;padding:10px;animation:bkRise .4s both}
.bkt-a{display:flex;align-items:baseline;gap:3px}.bkt-a b{font:800 23px/1 var(--fd)}.bkt-a small{color:var(--muted);font-size:11px}.bkt-a .bi{margin-inline-start:auto;color:var(--gold);width:16px;height:16px}
.bkt-d{font-weight:700;font-size:13px;display:flex;gap:5px;align-items:baseline}.bkt-d small{color:var(--muted);font-weight:500}
.bkt-p{font:700 16px var(--fd)}.bkt-s{font-size:11.5px;color:var(--c);font-weight:700}.bkt-w{font-size:11px;color:var(--muted)}
.bk-tr{display:grid;grid-template-columns:52px 1fr;gap:6px;position:relative}
.bk-tr::before{content:"";position:absolute;top:0;bottom:0;right:25px;width:2px;background:var(--line)}
.bk-dot{position:absolute;right:20px;top:18px;width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px var(--bg)}
.bk-tm{white-space:nowrap;font:600 10.5px var(--fd);color:var(--muted);padding-top:36px;text-align:center}
.bk-empty{display:grid;justify-items:center;gap:10px;padding:36px 10px;color:var(--muted);text-align:center}.bk-empty b{color:var(--ink)}.bk-empty.sm{padding:18px}
.bk-opts{display:grid;gap:6px}
.bk-opt{display:flex;align-items:center;gap:10px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:9px 12px;font-weight:600;text-align:start;transition:.2s}
.bk-opt.on{border-color:var(--gold);background:var(--gold-bg)}.bk-opt em{margin-inline-start:auto;font-style:normal;color:var(--muted);font:600 12px var(--fd)}.bk-opt .ok{color:var(--ok)}.bk-opt.on em{margin:0}.bk-opt.on .ok{margin-inline-start:auto}
.bk-oi{width:34px;height:34px;border-radius:10px;background:var(--soft);display:grid;place-items:center;flex:none}.bk-opt.on .bk-oi{background:var(--gold)}
.bk-hint{display:flex;gap:6px;align-items:center;color:var(--muted);font-size:12.5px}.bk-hint .bi{width:15px;height:15px;color:var(--gold)}
.bk-sec{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px 12px}
.bk-sec h4{display:flex;align-items:center;gap:6px;margin:0 0 8px;font:700 14px var(--fd)}.bk-sec h4 .bi{color:var(--gold)}
.bk-pls{display:flex;flex-wrap:wrap;gap:6px}
.bk-pl{padding:6px 12px;border-radius:99px;border:1px solid var(--line);background:var(--soft);font-size:13px;font-weight:600;transition:.2s}.bk-pl:active{transform:scale(.94)}.bk-pl.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.bk-row{display:flex;align-items:center;gap:10px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 12px;text-align:start}
.bk-rt{flex:1;display:grid;min-width:0}.bk-rt small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bk-row .ch{color:var(--muted)}
.bk-live{display:flex;align-items:center;justify-content:center;gap:6px;color:var(--muted);font-size:13px}.bk-live b{color:var(--ink);font:800 18px var(--fd)}.bk-live .bi{color:var(--gold)}
.bk-dg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.bk-dc{display:grid;place-items:center;padding:8px 0;border-radius:12px;border:1px solid var(--line);background:var(--soft);transition:.2s}.bk-dc b{font:800 18px/1.1 var(--fd)}.bk-dc small{font-size:10.5px;color:var(--muted)}
.bk-dc.on{background:var(--ink);color:#fff;border-color:var(--ink)}.bk-dc.on small{color:#C9D0E0}.bk-dc.none{opacity:.5}
.bk-rng{display:flex;align-items:center;gap:6px}.bk-arr{color:var(--muted)}
.bk-db{flex:1;display:grid;grid-template-columns:1fr auto;align-items:center;text-align:start;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:7px 12px}
.bk-db small{grid-column:1;color:var(--muted);font-size:11.5px}.bk-db b{grid-column:1;font-size:14px}.bk-db .bi{grid-row:1/3;grid-column:2;color:var(--gold)}.bk-db.set{border-color:var(--gold);background:var(--gold-bg)}
.bk-sp{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px}.bk-sp small{color:var(--muted);font-size:12px}
.bk-bars{display:flex;align-items:flex-end;gap:3px;height:70px;margin-top:8px;direction:ltr}
.bk-b{flex:1;height:100%;display:flex;align-items:flex-end}.bk-b i{display:block;width:100%;height:max(4px,var(--h));background:#E3D9C6;border-radius:4px 4px 2px 2px;transform-origin:bottom;animation:bkGrow .6s both}
.bk-b.on i{background:var(--gold)}.bk-b.z i{background:#F0EAE0}
.bk-bx{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px;direction:ltr}
.bk-ch{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.bk-ch b{font:700 16px var(--fd)}
.bk-ch button{width:38px;height:38px;border-radius:50%;background:var(--card);border:1px solid var(--line);display:grid;place-items:center}.bk-ch button:disabled{opacity:.35}
.bk-cw,.bk-cg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}.bk-cw span{font-size:12px;color:var(--muted);font-weight:700}
.bk-cd{aspect-ratio:1;min-width:0;border-radius:12px;background:var(--card);border:1px solid var(--line);display:grid;place-content:center;justify-items:center;transition:.15s}
.bk-cd b{font:700 15px/1 var(--fd)}.bk-cd i{font:700 10px/1 var(--fd);font-style:normal;color:#fff;background:var(--gold);border-radius:99px;padding:1px 5px;margin-top:3px}
.bk-cd.td{border-color:var(--ink)}.bk-cd.rng{background:var(--gold-bg)}.bk-cd.sel{background:var(--ink);color:#fff;transform:scale(1.06)}.bk-cd:disabled{opacity:.3}
.bk-cal{display:grid;gap:6px}
.bk-ph{background:var(--ink);color:#fff;border-radius:18px;padding:12px 14px;position:relative;overflow:hidden}
.bk-ph::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(240,166,58,.1) 0 1px,transparent 1px 12px);pointer-events:none}
.bk-pht{position:relative;display:flex;justify-content:space-between;align-items:center;gap:8px}.bk-pht>b{font:800 19px var(--fd);color:var(--gold)}.bk-ph .stc{background:#fff}
.bk-phm{position:relative;display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px;margin-top:10px}
.bk-phm span{display:grid;background:rgba(255,255,255,.07);border:1px solid rgba(240,166,58,.25);border-radius:12px;padding:6px 10px;min-width:0}.bk-phm small{font-size:11px;color:#A9B3C9}.bk-phm b{font:800 16px var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bk-phw{position:relative;display:flex;align-items:center;gap:5px;margin-top:8px;font-size:12px;color:#C9D0E0}.bk-phw .bi{width:14px;height:14px;color:var(--gold)}
.bk-acts{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.bk-ab{flex:1;min-width:64px;display:grid;justify-items:center;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:9px 4px 7px;font-size:12px;font-weight:700;transition:transform .15s}
.bk-ab .bi{width:22px;height:22px}.bk-ab:active{transform:scale(.92)}.bk-ab.red{color:var(--bad)}.bk-ab:disabled{opacity:.5}
.bk-ptabs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);background:#ECE6DA;border-radius:14px;padding:4px}
.bk-ptabs button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:5px;min-height:38px;font-weight:700;font-size:13.5px;color:var(--muted);transition:color .25s}.bk-ptabs button.on{color:var(--ink)}
.bk-ptabs .ink{position:absolute;top:4px;bottom:4px;width:calc((100% - 8px)/3);right:calc(4px + var(--x)*(100% - 8px)/3);background:var(--card);border-radius:11px;box-shadow:0 1px 4px rgba(21,33,59,.15);transition:right .35s cubic-bezier(.2,.8,.2,1)}
.bk-pb{display:flex;flex-direction:column;gap:14px;animation:bkRise .3s both}
.bk-log{list-style:none;margin:0;padding:0 4px;display:grid}
.bk-log li{position:relative;padding:0 22px 16px 0;display:grid}.bk-log li::before{content:"";position:absolute;right:5px;top:6px;bottom:-6px;width:2px;background:var(--line)}.bk-log li:last-child::before{display:none}
.bk-log li i{position:absolute;right:0;top:5px;width:12px;height:12px;border-radius:50%;background:var(--c)}.bk-log small{color:var(--muted)}
.crumbs{display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding:6px 16px 0;font-size:12px;color:var(--muted)}.crumbs i{font-style:normal;opacity:.6}.crumbs b{color:var(--warn)}
.peek.p2{width:calc(100% - 72px);max-width:480px;margin-bottom:18px;background:#D9D1C2}
@media (prefers-reduced-motion:reduce){.bkc,.bkt,.bk-b i,.bk-pb,.bk-ac,.bk-cb b{animation:none}.bk-ptabs .ink{transition:none}}

/* 2/12: the plot card big with zoom (from "مراجعة السعر"), and the full-height sheet */
.sheet.full{height:calc(100% - env(safe-area-inset-top,0px) - 8px);max-height:none}
.bk-zbtn{display:flex;align-items:center;gap:10px;width:100%;text-align:start;background:var(--ink);color:#fff;border-radius:16px;padding:11px 14px}
.bk-zbtn>.bi{width:26px;height:26px;color:var(--gold)}.bk-zbtn>span{flex:1;display:grid}.bk-zbtn small{color:#C9D0E0;font-size:12px}.bk-zbtn .ch{color:#C9D0E0}
.bk-mz{overflow:auto;border-radius:16px;border:1px solid var(--line);background:#FBF8F2;height:min(62vh,560px);-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.bk-mzw{transition:width .25s}.bk-mzw svg path,.bk-mzw svg circle{vector-effect:non-scaling-stroke}.bk-mzw svg{display:block;width:100%;height:auto}
.bk-zc{display:flex;align-items:center;justify-content:center;gap:14px}.bk-zc button{width:46px;height:46px;border-radius:50%;background:var(--card);border:1px solid var(--line);font:700 24px/1 var(--fd)}.bk-zc button:disabled{opacity:.35}.bk-zc span{min-width:52px;text-align:center;font-weight:700}
.bk-prc{margin-bottom:10px;background:#5B3A93}.bk-prc>.bi{color:#F6E3B8}
.bk-ab.gold{background:var(--gold);border-color:var(--gold)}
.bkc-t .t-ok{background:var(--ok-bg);color:var(--ok)}
.bk-sm{font:500 11.5px var(--fb);color:var(--muted);margin-inline-start:4px}
.stx summary{list-style:none;cursor:pointer;display:grid;gap:6px;padding:4px 2px;min-height:44px}.stx summary::-webkit-details-marker{display:none}
.stx .stl{font-size:13px;color:var(--muted)}.stx .stl b{color:var(--ink)}.stx[open] summary{margin-bottom:8px}
.stbar{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px}.stbar i{height:6px;border-radius:3px;background:var(--line)}.stbar i.on{background:var(--ok)}.stbar i.lt{background:var(--bad)}
/* 3/12: the tools row never gets wider than the screen (it pushed the page sideways on narrow phones) */
.bk-ctl{min-width:0}.bk-cb.srt{min-width:0;flex:0 1 auto}.bk-cb.srt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.bk-vsw{flex:none}
.app{overflow-x:clip}
/* 3/12: مسار العملاء */
.fn .flt{margin-bottom:8px}
.fng{display:grid;gap:4px;padding-top:8px;border-top:1px dashed var(--line);margin-top:8px}.fng h4{margin:0 0 2px;font:700 14px var(--fd)}.fng h4 small{font:400 12px var(--fb);color:var(--muted)}
.fnr{display:grid;grid-template-columns:minmax(0,1fr) 64px 40px 34px;grid-template-areas:"l b n p" "e e e e";align-items:center;column-gap:8px;min-height:44px;padding:4px 6px;border-radius:10px;text-align:start;width:100%}
.fnr:not(:disabled):active{background:var(--soft)}.fnr:disabled{opacity:.5}
.fnl{grid-area:l;font-size:13px;font-weight:600}.fnb{grid-area:b;height:8px;border-radius:4px;background:var(--soft);overflow:hidden}.fnb i{display:block;height:100%;background:var(--gold);border-radius:4px}
.fnr b{grid-area:n;font:700 16px var(--fd);text-align:left}.fnr small{grid-area:p;font-size:11px;color:var(--muted);text-align:left}.fnr em{grid-area:e;font-style:normal;font-size:11px;color:var(--muted)}
.fnes{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:6px;margin-top:4px}
.fne{display:grid;justify-items:center;padding:6px 4px;min-height:52px;border-radius:10px;background:var(--soft);border:1px solid var(--line)}.fne b{font:800 18px/1.1 var(--fd)}.fne span{font-size:11px;font-weight:600;text-align:center}.fne:disabled{opacity:.45}
.fne.ok{background:var(--ok-bg);border-color:#BFD9C7}.fne.ok b{color:var(--ok)}.fne.bad{background:var(--bad-bg);border-color:#F0C9BA}.fne.bad b{color:var(--bad)}.fne.warn{background:var(--warn-bg);border-color:#F1D9A8}.fne.warn b{color:var(--warn)}
.fnp{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;align-items:start;width:100%;text-align:start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px}
.fnp .cav{width:36px;height:36px;border-radius:10px;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:700}.fnpb{display:grid;gap:1px;min-width:0}.fnpb b{font-size:13px}.fnp time{font-size:11px;color:var(--muted)}
.story{display:grid;gap:0;border-inline-start:2px solid var(--line);margin-inline-start:12px}
.sr{position:relative;display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:6px;align-items:start;padding:6px 0 10px 0;padding-inline-start:10px;text-align:start;width:100%;background:none;border:0}
.sr>i{font-style:normal;position:relative;inset-inline-start:-23px;width:24px;height:24px;display:grid;place-items:center;background:var(--card);border-radius:50%;font-size:13px;margin-inline-end:-18px}
.sr.site span{color:var(--muted)}.sr time{font-size:11px;color:var(--muted);white-space:nowrap}button.sr{cursor:pointer}button.sr span b{text-decoration:underline dotted}
/* 5/12: بنك القطع كجدول: full width, the table under the sticky tabs (lib/bank-ui.js, its own shadow root) */
.app.wide{max-width:none}
.app.wide .pg{padding:0;gap:0}
.app.wide .pg>:not(#bankhost){margin:12px 16px 0}
.app.wide .lx{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}.app.wide .lx>.btn{align-self:flex-start}
#bankhost{display:block;position:relative;z-index:4}
`;
