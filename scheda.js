'use strict';
/* ════════════════════════════════════════════════════════════
   SCHEDA PDF DELL'ESPOSITORE (sezione Espositori → "Scheda PDF")
   A4 orizzontale: in alto il render dell'espositore intero (three.js, luce e ombre), a destra i dati (espositore, codice, cliente, misure, campioni); sotto tutti i prodotti che contiene.
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#schPrint { display: none; }
@media print {
  body.sch-printing > *:not(#schPrint) { display: none !important; }
  body.sch-printing { background: #fff !important; }
  #schPrint { display: block !important; }
}
#schPrint { font-family: Inter, Arial, sans-serif; color: #18181b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#schPrint .sch-page { height: 209mm; padding: 9mm 10mm 8mm; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; }
#schPrint .top { display: grid; grid-template-columns: 46mm 1fr; gap: 5mm; height: 34mm; margin-bottom: 3mm; flex: none; }
#schPrint .rn { border-radius: 2mm; overflow: hidden; background: linear-gradient(180deg, #f7f6f3, #ecebe7); }
#schPrint .rn img { width: 100%; height: 100%; object-fit: contain; display: block; }
#schPrint .info { display: grid; grid-template-columns: 1.25fr 1fr 1.25fr; gap: 6mm; align-items: start; min-height: 0; }
#schPrint .info > div { min-height: 0; overflow: hidden; }
#schPrint .info .k { font: 700 6.5pt Inter, Arial; letter-spacing: .2em; text-transform: uppercase; color: #b0101a; }
#schPrint .info h1 { font: 700 14pt/1.08 'Inter Tight', Inter, Arial; letter-spacing: -.02em; margin: 1.2mm 0 .6mm; }
#schPrint .info .cm { font-size: 8.5pt; color: #555; }
#schPrint .info .big { display: flex; gap: 6mm; margin-top: 2.5mm; }
#schPrint .info .big b { display: block; font: 700 13pt/1 'Inter Tight', Inter, Arial; }
#schPrint .info .big span { font-size: 6.8pt; color: #777; }
#schPrint .info dl { display: grid; grid-template-columns: 15mm 1fr; gap: .9mm 2.5mm; margin: 0; font-size: 7.6pt; border-left: .3mm solid #e2dfd8; padding-left: 4mm; }
#schPrint .info dt { color: #8a857c; }
#schPrint .info dd { margin: 0; font-weight: 600; }
#schPrint .info .ser { border-left: .3mm solid #e2dfd8; padding-left: 4mm; font-size: 7pt; line-height: 1.5; max-height: 34mm; }
#schPrint .info .ser h5 { margin: 0 0 1mm; font: 700 6.3pt Inter, Arial; letter-spacing: .14em; text-transform: uppercase; color: #8a857c; }
#schPrint .info .ser span { display: inline-block; background: #f3f1ec; border-radius: 1.1mm; padding: .3mm 1.4mm; margin: 0 .9mm .9mm 0; white-space: nowrap; }
#schPrint .info .ser span b { color: #b0101a; }
#schPrint .hd { display: flex; align-items: baseline; gap: 4mm; border-bottom: .45mm solid #18181b; padding-bottom: 1mm; margin-bottom: 3mm; font: 700 10pt 'Inter Tight', Inter, Arial; flex: none; }
#schPrint .hd span { font: 500 8pt Inter, Arial; color: #777; }
#schPrint .grid { display: grid; gap: var(--gy) var(--gx); align-content: start; }
#schPrint .it { break-inside: avoid; page-break-inside: avoid; font-size: var(--f); line-height: 1.22; min-width: 0; }
#schPrint .it .im { position: relative; aspect-ratio: 1; border-radius: 1.6mm; overflow: hidden; background: #ddd; }
#schPrint .it .im img { width: 100%; height: 100%; object-fit: cover; display: block; }
#schPrint .it .pos { position: absolute; left: 1mm; top: 1mm; background: rgba(17,17,17,.85); color: #fff; font: 700 calc(var(--f) * .9) Inter, Arial; padding: .3mm 1.1mm; border-radius: .8mm; }
#schPrint .it .cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 2.4mm 1.3mm 1mm; color: #fff;
  background: linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.5) 55%, rgba(0,0,0,0)); }
#schPrint .it .cap > div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#schPrint .it .b { font: 700 calc(var(--f) * .78) Inter, Arial; letter-spacing: .08em; text-transform: uppercase; color: #ffb3b8; }
#schPrint .it .s { font-weight: 700; font-size: calc(var(--f) * 1.08); white-space: normal !important; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
#schPrint .it .z { color: rgba(255,255,255,.85); }
#schPrint .sch-page:not(.real) .it .cap .z { white-space: normal; }   /* più finiture: va a capo invece di tagliarsi */
#schPrint .it .cd { font-weight: 700; letter-spacing: .02em; }
#schPrint .foot { font-size: 6.5pt; color: #999; text-align: center; margin-top: auto; padding-top: 2mm; flex: none; }
#schPrint .sch-page.real { width: 210mm; height: 296mm; padding: 10mm; }
#schPrint .rg { display: grid; align-content: start; }
#schPrint .rh { display: flex; gap: 3mm; align-items: stretch; min-width: 0; overflow: hidden; }
#schPrint .rh .rn { width: 30mm; flex: none; border-radius: 2mm; overflow: hidden; background: linear-gradient(180deg, #f7f6f3, #ecebe7); }
#schPrint .rh .rn img { width: 100%; height: 100%; object-fit: contain; display: block; }
#schPrint .rh .k { font: 700 6pt Inter, Arial; letter-spacing: .18em; text-transform: uppercase; color: #b0101a; }
#schPrint .rh h1 { font: 700 13pt/1.08 'Inter Tight', Inter, Arial; letter-spacing: -.02em; margin: 1mm 0 .5mm; }
#schPrint .rh .cm { font-size: 7.5pt; color: #555; }
#schPrint .rh .big { display: flex; gap: 5mm; margin-top: 2mm; }
#schPrint .rh .big b { display: block; font: 700 12pt/1 'Inter Tight', Inter, Arial; }
#schPrint .rh .big span { font-size: 6pt; color: #777; }
#schPrint .real .it { position: relative; overflow: visible; }
/* mattonelle sovrapposte: ognuna continua 2 mm sotto la successiva, così negli angoli smussati si vede il bordo scuro di quella sotto (niente bianco) */
#schPrint .real .it .im { aspect-ratio: auto; height: 100%; width: calc(100% + 2mm); border-radius: 1.6mm 0 0 1.6mm; background: none; }
#schPrint .real .it .im.np { background: #d9d6d0; }
#schPrint .real .it.end .im { width: 100%; }
#schPrint .real .it .im::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: var(--sh); }
#schPrint .real .it.end .im::after { background: linear-gradient(to right, rgba(0,0,0,0) 52%, rgba(0,0,0,.10) 72%, rgba(0,0,0,.26) 88%, rgba(0,0,0,.46) 100%); }
#schPrint .real .it .cap { position: absolute; left: 0; right: 0; top: calc(100% + .9mm); padding: 0 .6mm; background: none; color: #18181b; font-size: var(--f); line-height: 1.15; }
#schPrint .real .it .cap > div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#schPrint .real .it .cap .s { font-weight: 700; font-size: var(--f); white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
#schPrint .real .it .cap .p { color: #b0101a; }
#schPrint .real .it .cap .z { color: #666; }
#schPrint .real .it .cap .cd { font-weight: 700; letter-spacing: .02em; }
#schPrint .rh { padding-right: 3mm; }
/* posto vuoto (se scelto nelle impostazioni): quadratino chiaro tratteggiato con scritto "spazio vuoto" */
#schPrint .it .im.vuoto { background: #f5f3ef !important; border: .35mm dashed #b8b1a5; box-sizing: border-box; display: flex; align-items: center; justify-content: center; }
#schPrint .real .it .im.vuoto { width: 100%; border-radius: 1.6mm; }
#schPrint .it .im.vuoto .vt { font: 600 var(--f) Inter, Arial; color: #8a857c; text-align: center; padding: 0 1mm; line-height: 1.2; }
#schPrint .sch-page:not(.real) .it .im.vuoto .vt { font-size: calc(var(--f) * 1.15); }
/* più espositori nella stessa pagina: un render per ciascuno (numerati), legenda 1 / 2 */
#schPrint .rns { display: flex; gap: 3mm; min-width: 0; height: 100%; }
#schPrint .rns .rn { flex: 1; min-width: 0; height: 100%; }
#schPrint .rn .rnb { position: absolute; left: 1.4mm; top: 1.4mm; background: #1d1d20; color: #fff; font: 700 7pt Inter, Arial; line-height: 1; padding: .7mm 1.5mm; border-radius: 1mm; }
#schPrint h1 small { font-size: .62em; color: #8a857c; font-weight: 600; }
#schPrint .lg { display: flex; flex-wrap: wrap; gap: .6mm 3mm; font-size: 6.6pt; color: #555; margin-top: 1mm; }
#schPrint .lg b { display: inline-block; background: #1d1d20; color: #fff; border-radius: .8mm; padding: 0 1.1mm; margin-right: .6mm; font-size: 6pt; }
#schPrint .rh.wide { flex-direction: column; gap: 2mm; }
#schPrint .rh.wide .rn { width: 100%; height: auto; }
#schPrint .real .it { height: 100%; }
#schPrint .real .it .im.turn img { position: absolute; left: 50%; top: 50%; width: var(--ch); height: var(--cw); transform: translate(-50%, -50%) rotate(90deg); object-fit: cover; }
#schPrint .ph { position: absolute; inset: 0; background: center / cover no-repeat; }
#schPrint .rn { position: relative; }
#schPrint .ph.rnph { background-size: contain; }
/* file PDF: le foto le mette il PDF a piena risoluzione; la "foto" della pagina porta solo scritte, ombre e cornici, sopra */
#schPrint.pdfpass, #schPrint.pdfpass .sch-page { background: transparent !important; }
#schPrint.pdfpass .ph { visibility: hidden; }
#schPrint.pdfpass .it .im:not(.np), #schPrint.pdfpass .rn { background: none; }
#schPrint.pdfpass .real .it .im::after { display: none; }   /* l'ombra è già dentro la foto del PDF */
#schPrint.pdfpass .real .it .im.np { width: 100%; }        /* senza foto: non deve coprire la mattonella dopo (questo strato sta sopra) */
#schPrint.notext, #schPrint.notext * { color: transparent !important; }   /* le scritte le mette il PDF come testo */
#schPrint .real .it .im.turn .ph { inset: auto; left: 50%; top: 50%; width: var(--ch); height: calc(var(--cw) + 2mm); transform: translate(-50%, -50%) rotate(90deg); }
#schAsk .sch-t { font: 700 11px var(--font-body); letter-spacing: .1em; text-transform: uppercase; color: var(--mid); margin-top: 2px; }
#schAsk .sch-list { display: flex; flex-direction: column; gap: 5px; max-height: 34vh; overflow: auto; }
#schAsk .sch-list label { display: flex; gap: 10px; align-items: center; border: 1px solid var(--border); border-radius: 10px; padding: 7px 10px; cursor: pointer; font-size: 13px; background: #fff; }
#schAsk .sch-list label:has(input:checked) { border-color: var(--red); background: #fff5f5; }
#schAsk .sch-list.picking label:has(input:checked) { border-color: #1f5fbf; background: #eef4ff; }
#schAsk .sch-list.picking input { accent-color: #1f5fbf; }
#schAsk .sch-list input { width: 18px; height: 18px; accent-color: var(--red); flex: none; }
#schAsk .sch-grp { border: 2px dashed #1f5fbf; border-radius: 12px; padding: 6px; display: flex; flex-direction: column; gap: 5px; background: #f6f9ff; }
#schAsk .sch-grp .gh { display: flex; align-items: center; justify-content: space-between; font: 700 11.5px var(--font-body); color: #1f5fbf; padding: 0 4px; }
#schAsk .sch-grp .gh .btn { padding: 3px 9px; font-size: 11.5px; }
#schAsk .sch-pick { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
#schAsk .sch-pick > span:first-child { flex: 1 1 100%; color: #1f5fbf; }
#schAsk small { color: var(--mid); font-size: 11.5px; }
#schAsk .sch-pages { font-size: 12.5px; font-weight: 700; color: var(--red); margin-left: auto; }
#schAsk .sch-row > span:nth-child(2) { flex: 1; min-width: 0; }
#schAsk .sch-vu { display: inline-flex; align-items: center; gap: 5px; flex: none; border: 1px solid var(--border); border-radius: 14px; padding: 4px 9px; font: 600 11.5px var(--font-body); color: var(--mid); background: #fff; white-space: nowrap; }
#schAsk .sch-vu input { width: 15px !important; height: 15px !important; accent-color: #1d1d20 !important; }
#schAsk .sch-vu.on { border-color: #1d1d20; color: #1d1d20; background: #f1efeb; }
#schAsk .sch-one { display: flex; gap: 10px; align-items: flex-start; border: 1px solid var(--border); border-radius: 10px; padding: 9px 10px; cursor: pointer; font-size: 13px; background: #f8f7f4; }
#schAsk .sch-one input { width: 18px; height: 18px; accent-color: var(--red); flex: none; margin-top: 2px; }
#schAsk .sch-in { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; font: inherit; font-size: 14px; background: #fff; }
/* presentazione del pacchetto (prima delle schede): copertina e riepilogo degli espositori */
#schPrint .pkp-top { display: flex; align-items: center; justify-content: space-between; flex: none; font-size: 8.5pt; color: #777; }
#schPrint .pkp-top img { height: 11mm; display: block; }
#schPrint .pkp-k { font: 700 8pt Inter, Arial; letter-spacing: .24em; text-transform: uppercase; color: #b0101a; margin-top: 8mm; flex: none; }
#schPrint .pkp-h { font: 700 30pt/1.04 'Inter Tight', Inter, Arial; letter-spacing: -.03em; margin: 2.5mm 0 1.5mm; flex: none; }
#schPrint .pkp-for { font-size: 13pt; color: #555; flex: none; }
#schPrint .pkp-for b { color: #18181b; }
#schPrint .pkp-hero { flex: 1; min-height: 0; display: grid; gap: 4mm; margin: 7mm 0 6mm; }
#schPrint .pkp-hero .rn, #schPrint .pkp-row .rn { border-radius: 3mm; min-height: 0; }
#schPrint .pkp-kpi { display: flex; gap: 12mm; border-top: .45mm solid #18181b; padding-top: 3.5mm; flex: none; }
#schPrint .pkp-kpi b { display: block; font: 700 22pt/1 'Inter Tight', Inter, Arial; }
#schPrint .pkp-kpi span { font-size: 8pt; color: #777; }
#schPrint .pkp-list { display: grid; gap: 4mm 6mm; flex: none; }
#schPrint .pkp-row { display: grid; gap: 4mm; min-height: 0; overflow: hidden; border-bottom: .3mm solid #e2dfd8; padding-bottom: 3mm; }
#schPrint .pkp-row .k { font: 700 6.3pt Inter, Arial; letter-spacing: .16em; text-transform: uppercase; color: #b0101a; }
#schPrint .pkp-row h2 { font: 700 12pt/1.1 'Inter Tight', Inter, Arial; letter-spacing: -.02em; margin: 1mm 0 .4mm; }
#schPrint .pkp-row .cm { font-size: 7.6pt; color: #555; margin-bottom: 1.6mm; }
#schPrint .pkp-row dl { display: grid; grid-template-columns: 16mm 1fr; gap: .7mm 2.5mm; margin: 0 0 1.6mm; font-size: 7.4pt; }
#schPrint .pkp-row dt { color: #8a857c; }
#schPrint .pkp-row dd { margin: 0; font-weight: 600; }
#schPrint .pkp-chips { font-size: 7pt; line-height: 1.55; }
#schPrint .pkp-chips span { display: inline-block; background: #f3f1ec; border-radius: 1.1mm; padding: .3mm 1.4mm; margin: 0 .9mm .9mm 0; white-space: nowrap; }
#schPrint .pkp-chips span b { color: #b0101a; }
#schPrint .pkp-tot { margin-top: 4mm; flex: none; }
#schPrint .pkp-tot .br { display: grid; grid-template-columns: 26mm 1fr; gap: 2mm; margin-bottom: 1mm; }
#schPrint .pkp-tot .br > b { font: 700 7.4pt Inter, Arial; letter-spacing: .12em; text-transform: uppercase; padding-top: .5mm; }
#schPrint .pkp-note { margin-top: 3mm; font-size: 8pt; line-height: 1.45; white-space: pre-line; border-left: .6mm solid #b0101a; padding-left: 3mm; flex: none; }
/* esportazione approfondita (dopo le schede): tabella delle serie esposte, poi ogni serie completa con evidenziati i colori esposti.
   Ogni blocco ha l'altezza fissa (le pagine si dividono prima, con i millimetri) */
#schPrint .dp-kpi { display: flex; gap: 12mm; align-items: flex-end; height: 15mm; margin-bottom: 4mm; flex: none; }
#schPrint .dp-kpi b { display: block; font: 700 18pt/1 'Inter Tight', Inter, Arial; }
#schPrint .dp-kpi span { font-size: 7.5pt; color: #777; }
#schPrint .dp-tr { display: grid; align-items: center; column-gap: 3mm; border-bottom: .25mm solid #e2dfd8; font-size: 7.2pt; line-height: 1.25; flex: none; box-sizing: border-box; overflow: hidden; }
#schPrint .dp-tr > div { min-width: 0; overflow: hidden; }
#schPrint .dp-tr.th { font: 700 6pt Inter, Arial; letter-spacing: .14em; text-transform: uppercase; color: #8a857c; border-bottom: .35mm solid #18181b; align-items: end; padding-bottom: 1mm; }
#schPrint .dp-tr.br { display: flex; align-items: flex-end; padding-bottom: 1mm; border-bottom: 0; font: 700 7pt Inter, Arial; letter-spacing: .16em; text-transform: uppercase; color: #b0101a; }
#schPrint .dp-tr .sn { font: 700 9pt/1.15 'Inter Tight', Inter, Arial; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .dp-tr .q { display: flex; align-items: center; gap: 2mm; white-space: nowrap; }
#schPrint .dp-tr .q b { font-size: 8.4pt; color: #b0101a; }
#schPrint .dp-tr .mu { color: #555; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .dp-tr .n { text-align: center; font-weight: 700; }
#schPrint .dp-bar { display: block; height: 1.6mm; border-radius: .8mm; background: #ebe7df; overflow: hidden; flex: none; }
#schPrint .dp-bar i { display: block; height: 100%; background: #b0101a; border-radius: .8mm; }
/* le serie complete come la pagina della collezione sul sito Emilgroup: il nome con «By marchio», «Formati e colori» con i formati
   per spessore in etichette grigie, poi la cartella colori (o i gruppi con i riquadri quadrati e il nome sotto) */
#schPrint .ds-h { display: flex; align-items: flex-end; justify-content: space-between; gap: 6mm; flex: none; box-sizing: border-box; padding-bottom: 2mm; overflow: hidden; }
#schPrint .ds-h h1 { font: 400 21pt/1.05 Inter, Arial; letter-spacing: -.01em; margin: 0; white-space: nowrap; color: #18181b; }
#schPrint .ds-h h1 small { font-size: 8pt; color: #8a857c; margin-left: 2mm; }
#schPrint .ds-h .by { font: 400 8.5pt Inter, Arial; color: #6b6b6b; margin-top: 1.4mm; }
#schPrint .ds-h .r { display: flex; flex-direction: column; align-items: flex-end; gap: 1mm; font-size: 7.6pt; color: #555; white-space: nowrap; }
#schPrint .ds-h .r b { font: 700 11pt Inter, Arial; color: #b0101a; }
#schPrint .ds-ft { flex: none; display: flex; align-items: flex-end; box-sizing: border-box; padding-bottom: 2mm; font: 400 13pt Inter, Arial; color: #18181b; }
#schPrint .ds-tz { display: grid; flex: none; align-items: start; overflow: hidden; }
#schPrint .ds-ti { min-width: 0; }
#schPrint .ds-ti .t { display: flex; align-items: center; gap: 2mm; height: 7mm; font: 400 10pt Inter, Arial; color: #18181b; white-space: nowrap; }
#schPrint .ds-ic { position: relative; display: block; width: 6.4mm; height: 4.2mm; flex: none; }
#schPrint .ds-ic::before, #schPrint .ds-ic::after { content: ''; position: absolute; left: .3mm; border-left: 1.2mm solid transparent; border-right: 1.2mm solid transparent; }
#schPrint .ds-ic::before { top: 0; border-top: 1.1mm solid #c8c4bc; }
#schPrint .ds-ic::after { bottom: 0; border-bottom: 1.1mm solid #c8c4bc; }
#schPrint .ds-ic i { position: absolute; left: 0; right: 0; top: 1.45mm; height: 1.3mm; background: #d9d6cf; }
#schPrint .ds-ln { display: flex; gap: 1.5mm; height: 5.6mm; }
#schPrint .ds-ln + .ds-ln { margin-top: 1.5mm; }
#schPrint .ds-bd { flex: none; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center; background: #f6f6f6; border-radius: 1.4mm; font: 400 7.5pt Inter, Arial; color: #18181b; white-space: nowrap; overflow: hidden; }
#schPrint .ds-bd.on { background: #b0101a; color: #fff; font-weight: 700; }
#schPrint .ds-gh { flex: none; display: flex; align-items: flex-end; gap: 2.4mm; box-sizing: border-box; padding-bottom: 2mm; font: 400 11pt Inter, Arial; color: #18181b; white-space: nowrap; overflow: hidden; }
#schPrint .ds-gh span { font: 700 7pt Inter, Arial; color: #b0101a; padding-bottom: .3mm; }
#schPrint .ds-gh span.z { color: #a39d92; font-weight: 400; }
#schPrint .ds-gt { box-sizing: border-box; display: flex; align-items: flex-end; gap: 1.6mm; height: 100%; padding-bottom: 1.4mm; font: 400 8.5pt Inter, Arial; color: #18181b; overflow: hidden; white-space: nowrap; min-width: 0; }
#schPrint .ds-gt span { font: 700 6.5pt Inter, Arial; color: #b0101a; }
#schPrint .ds-gt span.z { color: #a39d92; font-weight: 400; }
/* cartella colori: i nomi dei colori in cima alle colonne, il nome del gruppo a sinistra della riga */
#schPrint .ds-ch { display: grid; flex: none; align-items: end; overflow: hidden; }
#schPrint .ds-ch > div { font: 400 7.5pt/1.15 Inter, Arial; color: #18181b; padding-bottom: 1.2mm; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .ds-cr { display: grid; flex: none; align-items: start; overflow: hidden; }
#schPrint .ds-cr .l { align-self: center; font: 400 8pt/1.2 Inter, Arial; color: #18181b; padding-right: 1mm; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .ds-ce { height: var(--tw); background: #f7f6f3; }
#schPrint .ds-lanes { display: flex; flex: none; align-items: flex-start; }
#schPrint .ds-lanes > div { display: flex; flex-direction: column; flex: none; }
#schPrint .dp-row { display: grid; flex: none; box-sizing: border-box; align-content: start; overflow: hidden; }
#schPrint .dp-t { min-width: 0; }
#schPrint .dp-t .im { position: relative; height: var(--tw); overflow: hidden; background: #e6e1d8; }
#schPrint .dp-t .im.np { background: #f2efe9; }
#schPrint.pdfpass .dp-t .im:not(.np) { background: none; }
#schPrint .dp-t .fr { position: absolute; inset: 0; border: .8mm solid #b0101a; }
#schPrint .dp-t .es { position: absolute; left: 0; right: 0; bottom: 0; background: #b0101a; color: #fff; font: 700 4.8pt/1 Inter, Arial; letter-spacing: .14em; text-align: center; padding: .8mm 0 .7mm; }
#schPrint .dp-t .nf { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 400 6pt Inter, Arial; color: #a39d92; text-align: center; }
#schPrint .dp-t .nm { margin-top: 1.4mm; font: 400 7.2pt/1.2 Inter, Arial; color: #18181b; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .dp-t.on .nm { color: #18181b; font-weight: 700; }
#schPrint .dp-t .zz { margin-top: .3mm; font: 400 6pt/1.3 Inter, Arial; color: #8a857c; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
#schPrint .dp-t .zz b { color: #b0101a; font-weight: 700; }
#schPrint .dp-t .es { white-space: nowrap; overflow: hidden; }
#schPrint .big .dp-t .es { font-size: 6pt; padding: 1.1mm 0 1mm; }
#schPrint .big .dp-t .fr { border-width: 1mm; }
.sch-wait { position: fixed; inset: 0; z-index: 600; background: rgba(10,10,12,.82); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 15px; }
/* anteprima del PDF sul computer, prima di scaricarlo */
.pdf-prev { position: fixed; inset: 0; z-index: 700; background: rgba(10,10,12,.82); display: flex; padding: 24px; }
.pdf-prev-box { flex: 1; display: flex; flex-direction: column; background: #fff; border-radius: 14px; overflow: hidden; max-width: 1280px; margin: 0 auto; }
.pdf-prev-top { display: flex; align-items: center; gap: 8px; padding: 12px 14px 12px 20px; border-bottom: 1px solid #e7e4dd; }
.pdf-prev-top .t { flex: 1; min-width: 0; display: flex; flex-direction: column; font-family: var(--font-body); }
.pdf-prev-top .t b { font: 700 17px var(--font-display); color: #1a1a1c; }
.pdf-prev-top .t span { font-size: 12.5px; color: #777; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pdf-prev iframe { flex: 1; width: 100%; border: 0; background: #525659; }
</style>`);

/* due render dell'espositore da due angolazioni (davanti-sinistra e davanti-destra), con luce e ombre.
   opt: bg = sfondo (bianco: a terra solo l'ombra), size = [larghezza, altezza] in px, marks = dove mettere i numeri delle
   superfici del box (out.marks: per ogni vista [{ s posto, x, y }] in frazioni dell'immagine, in un punto che si vede),
   probes = punti del modello [{ k, x, y, z }] (px come le transform del modello) da ritrovare nelle immagini (out.probes: per ogni
   vista { k: { x, y } }, per le quote), hq = qualità da progetto: foto originali, piastrelle con la luce e le ombre vere,
   ao = strisce d'ombra morbida negli angoli [{ a, b, w }] (spigolo da a a b e verso dove sfuma, in px del modello) */
async function renderDisplayViews(c, views, opt = {}) {
  await loadThree();
  const T = window.THREE;
  const it = { id: 'sch_' + c.id, comp: c.id, disp: c.disp, x: 0, z: 0, rot: 0 };
  const m = roomModel(it);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-30000px;top:0;width:0;height:0;pointer-events:none';
  host.innerHTML = `<div class="room-scene"><div class="ritem">${m.html}</div></div>`;
  const root = host.firstChild;
  (m.pose || []).forEach(([sel, tf]) => { const el = root.querySelector(sel); if (el) { el.style.transition = 'none'; el.style.transform = tf; } });   // posa da catalogo (Megastone: una lastra fuori)
  (opt.probes || []).forEach(p => root.querySelector('.ritem').insertAdjacentHTML('beforeend', `<div class="bx" data-probe="${p.k}" style="width:0;height:0;transform:translate3d(${p.x}px,${p.y}px,${p.z}px)"></div>`));   // senza misura: non diventano pezzi
  document.body.appendChild(host);
  try {
    const FLIP = new DOMMatrix().scale(1, -1, 1);
    const scene = new T.Scene(); scene.background = new T.Color(opt.bg || '#f3f2ef');
    const imgs = {}, pending = [];
    const loadImg = url => imgs[url] || (imgs[url] = new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = url; }));
    const rev = {}; [window.FOTO_ROOM, window.FOTO_GAL, window.FOTO_MINI].forEach(mp => Object.entries(mp || {}).forEach(([o, v]) => { rev[v] = o; }));
    const phone = typeof RGL_PHONE !== 'undefined' && RGL_PHONE;   // telefono: foto medie e ombre più leggere (la memoria)
    const orig = o => opt.hq && !phone && ((typeof AVIF_OK !== 'undefined' && AVIF_OK) || !/\.avif$/i.test(o)) ? o : FOTO_MED[o] || o;   // hq: la foto originale
    const bigOf = url => { const i = url.indexOf('foto/'); if (i < 0) return url; const rel = decodeURI(url.slice(i)), o = rev[rel] || rev[url.slice(i)]; return o ? new URL(encodeURI(orig(o)), location.href).href : url; };
    for (const el of root.querySelectorAll('*')) {
      const w = el.offsetWidth, h = el.offsetHeight; if (w < 0.05 || h < 0.05) continue;
      if (el.classList.contains('empty')) continue;
      const cs = getComputedStyle(el); if (cs.display === 'none') continue;
      const bi = cs.backgroundImage; let url = (bi.match(/url\("?([^")]+)"?\)/) || [])[1];
      let ccol = cssColor(cs.backgroundColor);
      if ((!ccol || ccol.a === 0) && bi && bi !== 'none' && !url) { const fc = firstColor(bi); if (fc) ccol = cssColor(fc); }
      if (!url && (!ccol || ccol.a === 0)) continue;
      const face = !!url && !/retro_/.test(url);
      // davanti delle piastrelle: la foto com'è, con i suoi colori (niente luci che la sbiadiscono); hq: con la luce e le ombre
      const mat = face && !opt.hq ? new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, toneMapped: false })
        : new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.3 });
      if (url) {
        const retro = !face; if (!retro) url = bigOf(url);
        const sz = cs.backgroundSize.split(',').pop().trim().split(/\s+/);
        let rx = 1, ry = 1; if (/%$/.test(sz[0]) && /%$/.test(sz[1] || '')) { rx = 100 / parseFloat(sz[0]); ry = 100 / parseFloat(sz[1]); }
        const cover = sz[0] === 'cover';
        pending.push(loadImg(url).then(im => {
          if (!im) return;
          const t = new T.Texture(im); t.encoding = T.sRGBEncoding; t.anisotropy = 16; t.needsUpdate = true;
          if (rx > 1.02 || ry > 1.02) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); }
          else if (rx < 0.98 || ry < 0.98) { t.repeat.set(rx, ry); t.offset.set(0, 1 - ry); }   // pezzo tagliato (box in posa)
          else if (cover) { const pa = w / h, ia = im.width / im.height; let sx = 1, sy = 1; if (ia > pa) sx = pa / ia; else sy = ia / pa; t.repeat.set(sx, sy); t.offset.set((1 - sx) / 2, (1 - sy) / 2); }
          mat.map = t; mat.needsUpdate = true;
        }));
        if (retro && ccol) { const c2 = ccol.c.clone(); c2.lerp(new T.Color(1, 1, 1), 0.45); mat.color = c2; }
        mat.roughness = opt.hq && face ? 0.62 : 0.4; if (opt.hq && face) mat.envMapIntensity = 0.1;
      } else {
        mat.color = ccol.c; const l = ccol.c.r + ccol.c.g + ccol.c.b, sat = Math.max(ccol.c.r, ccol.c.g, ccol.c.b) - Math.min(ccol.c.r, ccol.c.g, ccol.c.b);
        if (l < 0.5 && sat < 0.03) { mat.color = new T.Color(0x232327).convertSRGBToLinear(); mat.roughness = 0.85; mat.envMapIntensity = 0.12; }   // metallo nero opaco (solo grigi scuri e nero: il noce resta noce)
        if (opt.hq && /^(#dfe7ea|#f4f7f8|rgb\(223, 231, 234\)|rgb\(244, 247, 248\))$/i.test(firstColor(bi) || '')) { mat.color = new T.Color(0xd6dee1).convertSRGBToLinear(); mat.metalness = 1; mat.roughness = 0.1; mat.envMapIntensity = 1; }   // specchio del lavabo: riflette
        if (ccol.a < 1) { mat.transparent = true; mat.opacity = ccol.a; }
      }
      const zf = face ? 0.08 : 0;   // la foto sta sullo stesso piano del pannello sotto: la stacco appena, se no resta coperta
      let g = typeof roundShape === 'function' && roundShape(T, cs, w, h);   // angoli tondi (specchio tondo, lavabo stondato) come in sala mostra
      if (g) g.translate(0, 0, zf);
      else {
        g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([0, 0, zf, w, 0, zf, w, h, zf, 0, h, zf], 3));
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
        g.setIndex([0, 2, 1, 0, 3, 2]);
      }
      g.applyMatrix4(new T.Matrix4().fromArray(FLIP.multiply(relMatrix(el, root)).toFloat32Array()));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    }
    await Promise.all(pending);
    // ombra morbida negli angoli (dove la luce arriva meno): strisce che sfumano dallo spigolo, sopra le piastrelle
    if (opt.ao && opt.ao.length) {
      const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const gx = cv.getContext('2d');
      for (let i = 0; i < 256; i++) { const t = i / 255; gx.fillStyle = `rgba(0,0,0,${(0.5 * Math.pow(1 - t, 2.2)).toFixed(4)})`; gx.fillRect(0, i, 4, 1); }
      const aoMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
      const MW = FLIP.multiply(relMatrix(root.querySelector('.ritem'), root)), W3 = p => { const q = MW.transformPoint(new DOMPoint(p[0], p[1], p[2])); return [q.x, q.y, q.z]; };
      opt.ao.forEach(({ a, b, w }) => {
        const pts = [a, b, b.map((v, i) => v + w[i]), a.map((v, i) => v + w[i])].map(W3), g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
        const mesh = new T.Mesh(g, aoMat); mesh.renderOrder = 5; mesh.userData.ao = true; scene.add(mesh);
      });
    }
    const box = new T.Box3().setFromObject(scene), ctr = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    const R = Math.max(size.x, size.y, size.z);
    // pavimento chiaro con ombra morbida
    const floor = new T.Mesh(new T.PlaneGeometry(R * 12, R * 12), opt.bg ? new T.ShadowMaterial({ opacity: 0.16 }) : new T.MeshStandardMaterial({ color: new T.Color(0xeeece8).convertSRGBToLinear(), roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(ctr.x, box.min.y - 0.2, ctr.z); floor.receiveShadow = true; if (!opt.bg) scene.add(floor);   // su fondo bianco niente ombra a terra (come nei progetti)
    // hq: senza tone mapping, luci che sommate fanno ~1 sulla parete di fondo (la foto col suo colore), le pareti laterali un po'
    // più scure; luce davanti, in alto e un po' a sinistra: i mobili fanno ombra sul muro e a terra
    scene.add(new T.HemisphereLight(0xffffff, 0xb9b4aa, opt.hq ? 0.5 : 0.75));
    const key = new T.DirectionalLight(0xfff6ec, opt.hq ? 0.6 : 0.85);
    if (opt.hq) key.position.set(ctr.x - R * 0.5, ctr.y + R * 1.25, ctr.z + R * 1.5); else key.position.set(ctr.x - R * 0.6, box.max.y + R * 1.6, ctr.z + R * 1.2);
    key.target.position.copy(ctr);
    const sm = opt.hq && !(typeof RGL_PHONE !== 'undefined' && RGL_PHONE) ? 4096 : 2048;
    key.castShadow = true; key.shadow.mapSize.set(sm, sm); key.shadow.radius = 6; key.shadow.bias = -0.0005; key.shadow.normalBias = opt.hq ? 0.4 : 0;
    const sc = key.shadow.camera; sc.left = sc.bottom = -R * 1.4; sc.right = sc.top = R * 1.4; sc.near = 1; sc.far = R * 6;
    scene.add(key, key.target);
    const fill = new T.DirectionalLight(0xffffff, opt.hq ? 0.12 : 0.35); fill.position.set(ctr.x + R, box.max.y + R, ctr.z + R * 1.5); scene.add(fill);
    const [Wpx, Hpx] = opt.size || [1620, 1200];
    const rdr = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    rdr.setPixelRatio(1); rdr.setSize(Wpx, Hpx);
    rdr.shadowMap.enabled = true; rdr.shadowMap.type = T.PCFSoftShadowMap;
    rdr.outputEncoding = T.sRGBEncoding; rdr.toneMapping = opt.hq ? T.NoToneMapping : T.ACESFilmicToneMapping; rdr.toneMappingExposure = 1.15;
    scene.environment = showroomEnv(T, rdr);
    const cam = new T.PerspectiveCamera(28, Wpx / Hpx, 1, R * 40);
    const out = []; out.marks = []; out.probes = [];
    const probes = [...root.querySelectorAll('[data-probe]')].map(el => { const q = FLIP.multiply(relMatrix(el, root)).transformPoint(new DOMPoint(0, 0, 0)); return [el.dataset.probe, new T.Vector3(q.x, q.y, q.z)]; });
    const probeOf = cam => Object.fromEntries(probes.map(([k, v]) => { const q = v.clone().project(cam); return [k, { x: (q.x + 1) / 2, y: (1 - q.y) / 2 }]; }));
    // numeri del box: per ogni superficie posata (anche ogni fascia) alcuni punti, dal preferito (in alto sulle pareti, verso il
    // davanti sul pavimento); si usa il primo che non è coperto da un arredo
    const meshes = scene.children.filter(o => o.isMesh && o !== floor && !o.userData.ao), ray = new T.Raycaster();
    const spots = opt.marks ? [...root.querySelectorAll('[data-slot]')].filter(el => !el.classList.contains('empty') && el.offsetWidth > 1).map(el => {
      const s = +el.dataset.slot, w = el.offsetWidth, h = el.offsetHeight, M = FLIP.multiply(relMatrix(el, root));
      const at = s === 1 ? [[0.5, 0.62], [0.5, 0.82], [0.25, 0.72], [0.75, 0.72], [0.5, 0.4]] : [[0.5, 0.28], [0.5, 0.16], [0.3, 0.28], [0.7, 0.28], [0.5, 0.5]];
      return { s, pts: at.map(([fx, fy]) => { const q = M.transformPoint(new DOMPoint(w * fx, h * fy, 0.1)); return new T.Vector3(q.x, q.y, q.z); }) };
    }) : [];
    const markOf = cam => spots.map(sp => {
      const ok = sp.pts.find(v => { const d = v.distanceTo(cam.position); ray.set(cam.position, v.clone().sub(cam.position).normalize()); const hit = ray.intersectObjects(meshes, false)[0]; return !hit || hit.distance > d - 2; });
      if (!ok) return null;   // coperta o vista da dietro (da fuori del box): niente numero
      const q = ok.clone().project(cam); return { s: sp.s, x: (q.x + 1) / 2, y: (1 - q.y) / 2 };
    }).filter(Boolean);
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new T.Vector3(x, y, z));
    for (const [yaw, pitch, flat] of views) {
      const a = yaw * Math.PI / 180, p = pitch * Math.PI / 180, dir = new T.Vector3(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
      if (flat) {   // vista frontale senza prospettiva (come la foto di catalogo): i campioni in diagonale hanno tutti la stessa angolazione
        const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, R * 40);
        oc.position.copy(ctr).addScaledVector(dir, R * 8); oc.lookAt(ctr); oc.updateMatrixWorld();
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        corners.forEach(c => { const q = c.clone().applyMatrix4(oc.matrixWorldInverse); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
        const hw = (x1 - x0) / 2 * 1.05, hh = (y1 - y0) / 2 * 1.05, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        // immagine con le proporzioni dell'espositore: nel riquadro del PDF viene più grande possibile
        const asp = hw / hh; rdr.setSize(asp >= 1 ? Wpx : Math.round(Wpx * asp), asp >= 1 ? Math.round(Wpx / asp) : Wpx);
        oc.left = cx - hw; oc.right = cx + hw; oc.top = cy + hh; oc.bottom = cy - hh; oc.updateProjectionMatrix();
        rdr.render(scene, oc);
        out.push(rdr.domElement.toDataURL('image/jpeg', opt.hq ? 0.88 : opt.bg ? 0.92 : 0.9)); out.marks.push(markOf(oc)); out.probes.push(probeOf(oc));
        rdr.setSize(Wpx, Hpx);
        continue;
      }
      const place = dist => { cam.position.copy(ctr).addScaledVector(dir, dist); cam.lookAt(ctr); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
      const fits = () => corners.every(c => { const q = c.clone().project(cam); return Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.94 && q.z < 1; });
      let lo = R * 0.3, hi = R * 12;   // distanza minima perché ci stia tutto (niente tagli)
      for (let k = 0; k < 28; k++) { const mid = (lo + hi) / 2; place(mid); if (fits()) hi = mid; else lo = mid; }
      place(hi);
      rdr.render(scene, cam);
      out.push(rdr.domElement.toDataURL('image/jpeg', opt.hq ? 0.88 : opt.bg ? 0.92 : 0.9)); out.marks.push(markOf(cam)); out.probes.push(probeOf(cam));
    }
    rdr.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    try { rdr.forceContextLoss(); } catch (e) { }   // il motore 3D si libera subito (su iPhone se no restano aperti e la memoria finisce)
    return out;
  } finally { host.remove(); }
}

/* colonne e grandezza delle scritte perché TUTTI i prodotti stiano in una pagina (spazio utile ≈ 277 × 130 mm) */
function schFit(n) {
  const W = 277, H = 142, gx = 2.6;
  for (let cols = 1; cols <= 20; cols++) {   // il quadrato più grande che fa stare tutto: pochi prodotti = grandi, tanti = piccoli
    const cw = (W - (cols - 1) * gx) / cols, rows = Math.ceil(n / cols), gy = Math.max(2, Math.min(3.5, cw * 0.08));
    if (rows * cw + (rows - 1) * gy <= H) return { cols, f: Math.max(4.6, Math.min(11, cw / 5.4)), gx, gy };
  }
  return { cols: 20, f: 4.6, gx: 2, gy: 2 };
}
/* una scheda (render + dati + prodotti) per ogni espositore; più espositori = più schede nello stesso PDF */
async function exportSchedaPDF(cid) { const c = cid ? comps[cid] : comp(); schLayoutAsk((lay, o) => exportSchede([c], lay, o), [c], 'uno'); }
async function exportSchedeCliente(clientId) {
  const list = visibleComps(clientId).filter(c => c.slots.some(k => k && SAMPLE[k]));
  if (!list.length) return toast('Nessun espositore con campioni da esportare');
  schLayoutAsk((lay, o) => exportSchede(list.filter(c => o.ids.has(c.id)), lay, o), list, clientId);
}
/* impostazioni prima del PDF: (più espositori) quali esportare e se unire in una pagina quelli uguali non completi;
   poi il layout: Quadrati (A4 orizzontale) o Formato reale (A4 verticale, riquadri con le proporzioni del campione).
   ex (facoltativo): { title, html } = titolo della finestra e campi in più in cima (es. la presentazione del pacchetto) */
function schLayoutAsk(cb, list, key, ex = {}) {
  let m = document.getElementById('schAsk'); if (m) m.remove();
  const cur = ui.schLayout || 'quadrati', many = !!list && list.length > 1, ids = new Set((list || []).map(c => c.id));
  // espositori uniti nella stessa pagina: li scegli tu ("Unisci espositori"); restano ricordati per il cliente
  let merged = many ? ((ui.schGroups || {})[key] || []).map(g => g.filter(id => list.some(c => c.id === id))).filter(g => g.length > 1) : [];
  let picking = false; const pick = new Set();
  // spazi vuoti: per gli espositori scelti i posti liberi compaiono come quadratini "spazio vuoto"
  const hasEmpty = c => c.slots.some(k => !(k && SAMPLE[k])), empty = new Set(((ui.schEmpty || {})[key] || []).filter(id => (list || []).some(c => c.id === id && hasEmpty(c))));
  const opt = (v, t, d, pic) => `<button class="btn${cur === v ? ' on' : ''}" data-v="${v}" style="display:grid;grid-template-columns:54px 1fr;gap:12px;align-items:center;text-align:left;padding:12px;justify-content:stretch">${pic}<span><b style="font-size:14px">${t}</b><br><span style="font-weight:500;color:var(--mid);font-size:12px">${d}</span></span></button>`;
  const picQ = `<svg viewBox="0 0 54 40" width="54" height="40"><rect x="1" y="1" width="52" height="38" rx="3" fill="#fff" stroke="#bbb"/><rect x="4" y="4" width="12" height="9" fill="#999"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${4 + i * 8}" y="17" width="7" height="7" fill="#c9c4bb"/><rect x="${4 + i * 8}" y="27" width="7" height="7" fill="#c9c4bb"/>`).join('')}</svg>`;
  const picR = `<svg viewBox="0 0 40 54" width="40" height="54" style="margin:0 7px"><rect x="1" y="1" width="38" height="52" rx="3" fill="#fff" stroke="#bbb"/><rect x="4" y="4" width="18" height="9" fill="#999"/>${[0, 1].map(i => `<rect x="${24 + i * 7}" y="4" width="6" height="9" fill="#c9c4bb"/>`).join('')}${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(i => `<rect x="${4 + i * 6.6}" y="${16 + r * 9.4}" width="5.8" height="8.6" fill="#c9c4bb"/>`).join('')).join('')}</svg>`;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal open" id="schAsk" style="z-index:280"><div class="mbox" style="max-width:${many ? 520 : 440}px;width:calc(100vw - 32px)">
    <div class="mhead"><h3><svg class="ic"><use href="#i-download"/></svg> ${ex.title || 'Scheda PDF'} · ${many ? 'impostazioni' : 'layout'}</h3></div>
    <div style="padding:6px 18px 18px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 120px);overflow:auto">
      ${ex.html || ''}
      ${many ? `<div class="sch-t">Espositori nel PDF</div><div id="schSet"></div>` : list && hasEmpty(list[0]) ? `<label class="sch-one"><input type="checkbox" id="schVu1"${empty.has(list[0].id) ? ' checked' : ''}>
        <span><b>Mostra gli spazi vuoti</b><br><small>I posti liberi (${list[0].slots.length - filledOf(list[0])}) come quadratini con scritto «spazio vuoto»</small></span></label>` : ''}
      ${list ? `<label class="sch-one"><input type="checkbox" id="schDeep"${ui.schDeep ? ' checked' : ''}>
        <span><b>Esportazione approfondita</b><br><small>Dopo le schede, il resoconto delle serie esposte e ogni serie completa con evidenziati i colori esposti<span id="schDeepN"></span></small></span></label>` : ''}
      <div class="sch-t">Layout · tocca per creare il PDF</div>
      ${opt('quadrati', 'Quadrati', 'A4 orizzontale: render e dati in alto, prodotti in quadrati', picQ)}
      ${opt('reale', 'Formato reale', 'A4 verticale: riquadri con le proporzioni del campione (es. tozzetti 19,5×29,5), anche accanto ai dati', picR)}
      <button class="btn" id="schAskNo">Annulla</button></div></div></div>`);
  m = document.getElementById('schAsk');
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  m.querySelector('#schAskNo').onclick = () => m.remove();
  // approfondita: quante serie e quanti colori esposti (degli espositori spuntati)
  const deep = m.querySelector('#schDeep'), deepN = () => {
    const el = m.querySelector('#schDeepN'); if (!el) return;
    const D = deep.checked ? schDeepData(list.filter(c => ids.has(c.id))) : [];
    el.textContent = D.length ? ` · ${D.length} serie, ${D.reduce((t, g) => t + g.nOwn, 0)} colori esposti su ${D.reduce((t, g) => t + g.tot, 0)}` : '';
  };
  // elenco: spunta = nel PDF; i gruppi uniti stanno in un riquadro "Nella stessa pagina" (con "Separa");
  // "Unisci espositori": tocchi quelli da mettere insieme e premi "Unisci"
  const row = c => `<label class="sch-row${picking && pick.has(c.id) ? ' pk' : ''}"><input type="checkbox" data-id="${c.id}"${(picking ? pick.has(c.id) : ids.has(c.id)) ? ' checked' : ''}>
    <span><b>${esc(c.name)}</b><br><small>${esc(DISP[c.disp].name)} · ${filledOf(c)}/${c.slots.length} campioni</small></span>
    ${!picking && hasEmpty(c) ? `<span class="sch-vu${empty.has(c.id) ? ' on' : ''}" title="Mostra i posti liberi come quadratini «spazio vuoto»"><input type="checkbox" data-vu="${c.id}"${empty.has(c.id) ? ' checked' : ''}> spazi vuoti</span>` : ''}</label>`;
  const draw = () => {
    if (!many) return;
    const done = new Set(); let h = '';
    list.forEach(c => {
      if (done.has(c.id)) return;
      const gi = merged.findIndex(g => g.includes(c.id));
      if (gi < 0) { h += row(c); return; }
      const items = list.filter(x => merged[gi].includes(x.id)); items.forEach(x => done.add(x.id));
      h += `<div class="sch-grp"><div class="gh"><span>Nella stessa pagina</span>${picking ? '' : `<button class="btn" data-split="${gi}">Separa</button>`}</div>${items.map(row).join('')}</div>`;
    });
    const l = list.filter(c => ids.has(c.id)), np = schPageGroups(l, merged).length;
    m.querySelector('#schSet').innerHTML = `<div class="sch-list${picking ? ' picking' : ''}">${h}</div>
      ${picking ? `<div class="sch-pick"><span>Tocca gli espositori da mettere <b>nella stessa pagina</b></span>
          <button class="btn" id="schPickNo">Annulla</button><button class="btn red" id="schPickOk"${pick.size < 2 ? ' disabled' : ''}>Unisci (${pick.size})</button></div>`
        : `<div class="sch-pick"><button class="btn" id="schPickGo"><svg class="ic"><use href="#i-plus"/></svg> Unisci espositori</button>
          <span class="sch-pages">${l.length ? `${l.length} espositori → ${np + (ex.pages || 0)} ${np + (ex.pages || 0) === 1 ? 'pagina' : 'pagine'}${deep && deep.checked ? ' + resoconto' : ''}` : 'Scegli almeno un espositore'}</span></div>`}`;
    deepN();
    m.querySelectorAll('button[data-v]').forEach(b => { b.disabled = picking || !l.length; });
    m.querySelectorAll('#schSet input[data-id]').forEach(x => x.onchange = () => {
      const s = picking ? pick : ids; if (x.checked) s.add(x.dataset.id); else s.delete(x.dataset.id); draw();
    });
    m.querySelectorAll('#schSet input[data-vu]').forEach(x => x.onchange = () => { if (x.checked) empty.add(x.dataset.vu); else empty.delete(x.dataset.vu); draw(); });
    // la scritta "spazi vuoti" sta dentro la riga: il tocco cambia solo lei, non la spunta dell'espositore
    m.querySelectorAll('#schSet .sch-vu').forEach(s => s.onclick = e => {
      if (e.target.tagName === 'INPUT') return e.stopPropagation();
      e.preventDefault(); const i = s.querySelector('input'); i.checked = !i.checked; i.dispatchEvent(new Event('change'));
    });
    m.querySelectorAll('[data-split]').forEach(b => b.onclick = e => { e.preventDefault(); merged.splice(+b.dataset.split, 1); draw(); });
    const go = m.querySelector('#schPickGo'); if (go) go.onclick = () => { picking = true; pick.clear(); draw(); };
    const no = m.querySelector('#schPickNo'); if (no) no.onclick = () => { picking = false; draw(); };
    const ok = m.querySelector('#schPickOk'); if (ok) ok.onclick = () => {
      const sel = list.filter(c => pick.has(c.id));
      if (new Set(sel.map(schFaceKey)).size > 1) return say('Si possono unire solo espositori con campioni della stessa misura (es. due 120×120): i campioni stanno nella stessa griglia.');
      merged = merged.map(g => g.filter(id => !pick.has(id))).filter(g => g.length > 1);   // tolti dai gruppi di prima
      merged.push(sel.map(c => c.id)); sel.forEach(c => ids.add(c.id));
      picking = false; draw();
    };
  };
  draw(); if (!many) deepN();
  if (deep) deep.onchange = () => many ? draw() : deepN();
  const vu1 = m.querySelector('#schVu1'); if (vu1) vu1.onchange = () => { if (vu1.checked) empty.add(list[0].id); else empty.delete(list[0].id); };
  m.querySelectorAll('button[data-v]').forEach(b => b.onclick = () => {
    ui.schLayout = b.dataset.v; ui.schDeep = !!(deep && deep.checked);
    if (many) ui.schGroups = Object.assign({}, ui.schGroups, { [key]: merged });
    if (key) ui.schEmpty = Object.assign({}, ui.schEmpty, { [key]: [...empty] });
    saveUI(); m.remove(); cb(b.dataset.v, { groups: merged, ids, empty, deep: ui.schDeep });
  });
}
/* Formato reale (come l'esempio della mobile teca): riquadri con le proporzioni del campione, ATTACCATI in orizzontale,
   righe distribuite su tutta l'altezza del foglio; la fascia con i dati prende i posti che avanzano nella prima riga
   (teca da 42: 8 per riga, fascia su 6 posti + 2 tozzetti, poi 5 righe da 8). Spazio utile 190 × 276 mm. */
/* misura del testo con le larghezze di Helvetica (Arial ha le stesse), il carattere del PDF; mm per un testo a f pt.
   Arial per prima: su alcuni PC c'è una Helvetica installata solo normale e il grassetto verrebbe misurato come normale */
const SCH_CTX = document.createElement('canvas').getContext('2d');
function schTextW(t, f, bold) { SCH_CTX.font = `${bold ? 'bold ' : ''}100px Arial, Helvetica, sans-serif`; return SCH_CTX.measureText(t).width / 100 * f * 0.3528; }
/* righe che servono a un testo andando a capo tra le parole (larghezza in mm) */
function schLinesOf(t, f, bold, w, measure, indent = 0) {   // indent: spazio già occupato all'inizio della prima riga
  const words = String(t || '').split(/\s+/).filter(Boolean); if (!words.length) return [];
  const lines = []; let cur = '';
  for (const wd of words) { const nx = cur ? cur + ' ' + wd : wd; if (cur && measure(nx, f, bold) > w - (lines.length ? 0 : indent)) { lines.push(cur); cur = wd; } else cur = nx; }
  lines.push(cur); return lines;
}
/* righe di scritte sotto una mattonella: "posto nome colore" (grassetto), "formato · finitura", "codice" */
const schCapLines = (cp, f, w, measure) => schLinesOf(cp.name, f, true, w, measure, measure(cp.p + ' ', f, true)).length
  + schLinesOf(cp.z, f, false, w, measure).length + schLinesOf(cp.cd, f, true, w, measure).length;
function schFitReal(n, a, caps, hdrMin = 84) {   // hdrMin: larghezza minima della fascia dati (più render = più larga)
  const W = 190, H = 276, gx = 0;
  for (let c = 1; c <= 30; c++) {
    const cw = (W - (c - 1) * gx) / c, ch = cw * a;
    const f = Math.max(4, Math.min(6.6, cw / 5.4));   // stessa grandezza per tutte le scritte della pagina
    // spazio sotto le mattonelle per la didascalia più lunga (il nome va a capo, il carattere non si rimpicciolisce)
    const L = Math.max(3, ...(caps || []).map(cp => schCapLines(cp, f, (cw - 1.2) * 0.97, schTextW)));
    const textH = L * f * 0.3528 * 1.2 + 1.1;
    const hcMin = Math.min(c, Math.max(1, Math.ceil(hdrMin / cw)));
    const rows = Math.ceil((n + hcMin) / c), gyMin = textH + 0.8;
    if (rows * ch + (rows - 1) * gyMin + textH > H) continue;
    const hc = Math.min(c, rows * c - n);                                               // la prima riga: fascia + i tozzetti che ci stanno
    const gy = rows > 1 ? Math.max(gyMin, Math.min(18, (H - textH - rows * ch) / (rows - 1))) : gyMin;   // righe su tutta l'altezza
    return { c, cw, ch, hc, hr: 1, gx, gy, f };
  }
  return { c: 30, cw: 6.3, ch: 6.3 * a, hc: 20, hr: 1, gx: 0, gy: 6, f: 4 };
}
async function exportSchede(list, layout, opts = {}) {
  const real = layout === 'reale';
  list = list.filter(c => c && DISP[c.disp] && c.slots.some(k => k && SAMPLE[k]));
  if (!list.length) return toast('Questo espositore è vuoto: metti prima i campioni');
  const wait = document.createElement('div'); wait.className = 'sch-wait'; document.body.appendChild(wait);
  const today = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const photo = s => { const u = IMG[photoKey(s)]; return u ? ((window.FOTO_GAL || {})[u] || FOTO_MED[u] || u) : ''; };
  // nel PDF va la foto originale (fino a 1920 px, Full HD); l'avif solo se il browser lo apre
  const hiRes = s => { const u = IMG[photoKey(s)]; return !u ? '' : ((typeof AVIF_OK !== 'undefined' && AVIF_OK) || !/\.avif$/i.test(u)) ? u : (FOTO_MED[u] || u); };
  // finitura: se non è stata scelta, tutte quelle possibili (nello stesso ordine dei codici), non solo la prima
  const fin = s => s.a4 ? s.v : (FIN_VAR[s.key] ? FIN_VAR[s.key].map(v => v.f[0]) : s.f || []).map(f => f.replace(/\s*Rett\./, '')).join(' / ');
  const pages = [], groups = schPageGroups(list, opts.groups), NP = groups.length, rend = new Map();   // rend: id espositore → render (per la presentazione)
  let nr = 0;
  for (let x = 0; x < NP; x++) {
    // una pagina = un espositore, oppure più espositori uguali non completi messi insieme (campioni di seguito, posti "1·A3", "2·A1")
    // (pacchetto: il cliente è quello scritto per la presentazione)
    const items = groups[x], multi = items.length > 1, c = items[0], d = DISP[c.disp], cl = c.client && clients[c.client] || (opts.forName ? { name: opts.forName } : null);
    const n = items.reduce((t, ci) => t + ci.slots.length, 0), names = items.map(ci => ci.name).join(' + ');
    // tiles: i campioni in ordine di posto e, per gli espositori scelti, anche i posti vuoti (s = null → "spazio vuoto")
    const tiles = items.flatMap((ci, k) => ci.slots.map((kk, i) => [kk && SAMPLE[kk] || null, (multi ? (k + 1) + '·' : '') + slotName(d, i, ci.slots.length, ci), ci])
      .filter(([s]) => s || (opts.empty && opts.empty.has(ci.id))));
    const filled = tiles.filter(([s]) => s);
    // un render per espositore: girevoli dal lato A in diagonale (le piastrelle guardano di lato), gli altri di fronte ai campioni
    // (Megastone: di fronte alle lastre, che stanno a 45°)
    const view = d.mode === 'swing' ? [-58, 14] : d.mode === 'box' ? [-28, 14] : d.mode === 'slide45' ? [d.side === 'SX' ? 45 : -45, 4, true] : [0, 0, true], shots = [];
    for (const ci of items) {
      nr++; wait.textContent = list.length > 1 ? `Preparo il render ${nr} di ${list.length}: ${ci.name}…` : 'Preparo il render dell\'espositore…';
      let shot = '';
      const v = d.mode !== 'box' ? view : [ci.slots[2] && !ci.slots[3] ? 28 : ci.slots[2] ? 0 : -28, ci.slots[2] && ci.slots[3] ? 10 : 14];   // box: dal lato aperto
      try { [shot] = await renderDisplayViews(ci, [v]); }
      catch (e) { wait.remove(); say('Non riesco a fare il render (serve internet per il motore 3D). Riprova.'); return; }
      const im = await schLoadImg(shot); shots.push({ shot, a: im ? im.naturalWidth / im.naturalHeight : 1.35 }); rend.set(ci.id, shots[shots.length - 1]);
    }
    const shot = shots[0].shot, shotA = multi ? 1 : shots[0].a;   // espositori lunghi e bassi (culle): render largo (con un render solo)
    const rnBoxes = () => shots.map((o, k) => `<div class="rn"><span class="ph rnph" style="background-image:url('${o.shot}')"></span>${multi ? `<span class="rnb">${k + 1}</span>` : ''}</div>`).join('');
    const legend = multi ? `<div class="lg">${items.map((ci, k) => `<span><b>${k + 1}</b> ${esc(ci.name)} · ${filledOf(ci)}/${ci.slots.length}</span>`).join('')}</div>` : '';
    const bySer = new Map(); filled.forEach(([s]) => { const k = s.b + '|' + s.s; bySer.set(k, (bySer.get(k) || 0) + 1); });
    if (real) {
      const caps = tiles.map(([s, pos, ci]) => s ? { p: pos, name: glTitle(s.s) + ' ' + glTitle(s.c),
        z: (s.toz ? fmt(tozFmt(d, ci)) : fmt(s.z)) + (fin(s) ? ' · ' + fin(s) : ''), cd: (s.k || []).join(' / ') } : { p: pos, name: '', z: '', cd: '', empty: 1 });
      const face = faceOf(d, c), a = face[1] / face[0], G = schFitReal(tiles.length, a, caps, 84 + (shots.length - 1) * 33), brk = x || opts.pack ? 'break-before:page;page-break-before:always;' : '';
      // ombra a destra fino al bordo visibile; i 2 mm che finiscono sotto la mattonella dopo restano scuri
      const st = p => (p * G.cw / (G.cw + 2)).toFixed(1) + '%';
      const sh = `linear-gradient(to right, rgba(0,0,0,0) ${st(52)}, rgba(0,0,0,.10) ${st(72)}, rgba(0,0,0,.26) ${st(88)}, rgba(0,0,0,.46) ${st(100)}, rgba(0,0,0,.46) 100%)`;
      pages.push(`<div class="sch-page real" style="${brk}"><div class="rg" style="grid-template-columns:repeat(${G.c},${G.cw.toFixed(2)}mm);grid-auto-rows:${G.ch.toFixed(2)}mm;column-gap:${G.gx}mm;row-gap:${G.gy.toFixed(2)}mm;--f:${G.f.toFixed(2)}pt;--cw:${G.cw.toFixed(2)}mm;--ch:${G.ch.toFixed(2)}mm;--sh:${sh}">
        ${(() => { const wide = !multi && shotA > 1.6 && (G.hc * G.cw - 3) / shotA + 24 <= G.ch;   // render largo sopra i dati, a tutta larghezza (se c'è posto)
          return `<div class="rh${wide ? ' wide' : ''}" style="grid-column:1 / span ${G.hc};grid-row:1 / span ${G.hr}">
          ${wide ? `<div class="rn" style="aspect-ratio:${shotA.toFixed(3)}"><span class="ph rnph" style="background-image:url('${shot}')"></span></div>` : rnBoxes()}`; })()}
          <div><div class="k">Scheda espositore${NP > 1 ? ` · ${x + 1} di ${NP}` : ''}</div><h1>${esc(d.name)}${multi ? ` <small>× ${items.length}</small>` : ''}</h1><div class="cm">${multi ? '' : esc(c.name) + (cl ? ' · ' : '')}${cl ? esc(cl.name) : ''}</div>${legend}
            <div class="big"><div><b>${filled.length}</b><span>campioni su ${n} posti</span></div><div><b>${bySer.size}</b><span>serie</span></div></div></div></div>
        ${tiles.map(([s, pos, ci], j) => {
          const end = (G.hc + j) % G.c === G.c - 1 || j === tiles.length - 1;   // ultima della riga: non va sotto a nessuna
          if (!s) return `<div class="it end"><div class="im np vuoto"><span class="vt">spazio vuoto</span></div>
            <div class="cap" data-cap="${esc(JSON.stringify(caps[j]))}"><div class="s"><span class="p">${esc(pos)}</span></div></div></div>`;
          const u = photo(s), turn = u && a > 1.05 && glLandscape(s);
          return `<div class="it${end ? ' end' : ''}"><div class="im${turn ? ' turn' : ''}${u ? '' : ' np'}">${u ? `<span class="ph" data-hi="${esc(hiRes(s))}" style="background-image:url('${esc(u)}')"></span>` : ''}</div>
            <div class="cap" data-cap="${esc(JSON.stringify(caps[j]))}"><div class="s"><span class="p">${esc(pos)}</span> ${esc(glTitle(s.s))} ${esc(glTitle(s.c))}</div>
            <div class="z">${esc(s.toz ? fmt(tozFmt(d, ci)) : fmt(s.z))}${fin(s) ? ' · ' + esc(fin(s)) : ''}</div><div class="cd">${esc((s.k || []).join(' / '))}</div></div></div>`; }).join('')}
      </div></div>`);
      continue;
    }
    const topW = multi ? shots.length * 46 + (shots.length - 1) * 3 : shotA > 1.6 ? Math.min(110, 34 * shotA) : 0;
    pages.push(`<div class="sch-page"${x || opts.pack ? ' style="break-before:page;page-break-before:always"' : ''}><section class="top"${topW ? ` style="grid-template-columns:${topW.toFixed(1)}mm 1fr"` : ''}>
      ${multi ? `<div class="rns">${rnBoxes()}</div>` : rnBoxes()}
      <div class="info">
        <div><div class="k">Scheda espositore${NP > 1 ? ` · ${x + 1} di ${NP}` : ''}</div><h1>${esc(d.name)}${multi ? ` <small>× ${items.length}</small>` : ''}</h1><div class="cm">${multi ? '' : esc(c.name)}</div>${legend}
        <div class="big"><div><b>${filled.length}</b><span>campioni su ${n} posti</span></div><div><b>${bySer.size}</b><span>serie</span></div></div></div>
        <dl><dt>Codice</dt><dd>${esc(d.code)}</dd>${d.dims ? `<dt>Misure</dt><dd>${esc(d.dims)}</dd>` : ''}
          ${cl ? `<dt>Cliente</dt><dd>${esc(cl.name)}${cl.city ? ' · ' + esc(cl.city) : ''}</dd>` : ''}<dt>Data</dt><dd>${today}</dd></dl>
        <div class="ser"><h5>Serie esposte</h5>${[...bySer.entries()].map(([k, v]) => `<span>${esc(glTitle(k.split('|')[1]))} <b>${v}</b></span>`).join('')}</div>
      </div>
    </section>
    <div class="hd">Prodotti ${multi ? `nei ${items.length} espositori` : 'nell\'espositore'} <span>${filled.length} campioni · in ordine di posto</span></div>
    <div class="grid" style="${(g => `grid-template-columns:repeat(${g.cols},minmax(0,1fr));--f:${g.f.toFixed(2)}pt;--gx:${g.gx}mm;--gy:${g.gy.toFixed(1)}mm`)(schFit(tiles.length))}">${tiles.map(([s, pos, ci]) => {
      if (!s) return `<div class="it"><div class="im np vuoto"><span class="vt">spazio vuoto</span><span class="pos">${esc(pos)}</span></div></div>`;
      const u = photo(s);
      return `<div class="it"><div class="im${u ? '' : ' np'}">${u ? `<span class="ph" data-hi="${esc(hiRes(s))}" style="background-image:url('${esc(u)}')"></span>` : ''}<span class="pos">${esc(pos)}</span>
        <div class="cap"><div class="s">${esc(glTitle(s.s))} ${esc(glTitle(s.c))}</div>
        <div class="z">${esc(s.toz ? fmt(tozFmt(d, ci)) : fmt(s.z) + ' cm')}${fin(s) ? ' · ' + esc(fin(s)) : ''}</div></div></div></div>`; }).join('')}</div>
    <div class="foot">${esc(d.name)} · ${esc(names)}${cl ? ' · ' + esc(cl.name) : ''} · ${today}</div></div>`);
  }
  wait.textContent = 'Preparo il PDF…';
  if (opts.pack) { await schLoadImg('img/prop_logo.png'); pages.unshift(...schPackPages(opts.pack, list, rend, real, today, opts.forName)); }
  const cl0 = list[0].client && clients[list[0].client];
  if (opts.deep) pages.push(...schDeepPages(list, real, today, opts.pack ? opts.pack.name + (opts.forName ? ' · ' + opts.forName : '') : cl0 ? cl0.name : ''));
  let el = document.getElementById('schPrint'); if (!el) { el = document.createElement('div'); el.id = 'schPrint'; document.body.appendChild(el); }
  el.innerHTML = pages.join('');
  const urls = [...el.querySelectorAll('.ph')].map(x => (x.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1]).filter(Boolean);
  if (opts.deep) wait.textContent = 'Preparo le foto delle serie…';
  await Promise.all([...new Set(urls)].map(u => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = u; })));
  const name = (opts.pack ? `presentazione-${opts.pack.name}${opts.forName ? '-' + opts.forName : ''}`
    : list.length > 1 ? 'schede-' + ((cl0 && cl0.name) || 'espositori') : 'scheda-' + list[0].name) + (opts.deep ? '-con-resoconto-serie' : '') + '.pdf';
  const title = opts.pack ? 'La presentazione è pronta' : NP > 1 ? `Le ${NP} schede sono pronte` : 'La scheda è pronta';
  const ok = await schMakePDF(el, real, name.replace(/[^\w\-.]+/g, '_'), wait, title, opts.pack ? 720 : 0);
  if (!ok) { wait.remove(); printWhenReady('sch-printing', title, real ? 'A4 portrait' : 'A4 landscape'); }
}
/* presentazione di un pacchetto per il cliente (prima delle schede): copertina con logo, nome del pacchetto, cliente e i render
   di tutti gli espositori; poi una pagina di riepilogo (ogni espositore con misure e serie, le serie per marchio, le note se scelte).
   pk = { name, note }, rend = id espositore → { shot } dei render già fatti per le schede */
function schPackPages(pk, list, rend, real, today, forName) {
  const n = list.length, filledIn = c => c.slots.filter(k => k && SAMPLE[k]);
  const all = list.flatMap(filledIn).map(k => SAMPLE[k]);
  const sers = new Map(); all.forEach(s => { const k = s.b + '|' + s.s; sers.set(k, (sers.get(k) || 0) + 1); });
  const brands = [...new Set(all.map(s => s.b))];
  const rn = (c, i) => { const o = rend.get(c.id); return `<div class="rn">${o ? `<span class="ph rnph" style="background-image:url('${o.shot}')"></span>` : ''}${n > 1 ? `<span class="rnb">${i + 1}</span>` : ''}</div>`; };
  const chips = m => [...m.entries()].map(([k, v]) => `<span>${esc(glTitle(k.split('|')[1]))} <b>${v}</b></span>`).join('');
  const cls = real ? ' real' : '', foot = `<div class="foot">${esc(pk.name)}${forName ? ' · ' + esc(forName) : ''} · ${today}</div>`;
  // copertina: i render in griglia (orizzontale: in fila, al massimo 2 righe; verticale: 2 o 3 colonne)
  const hero = list.slice(0, 9), hc = real ? (hero.length === 1 ? 1 : hero.length <= 4 ? 2 : 3) : (hero.length <= 4 ? hero.length : Math.ceil(hero.length / 2)), hr = Math.ceil(hero.length / hc);
  const cover = `<div class="sch-page${cls}">
    <div class="pkp-top"><img src="img/prop_logo.png" alt=""><span>${today}</span></div>
    <div class="pkp-k">Proposta di esposizione</div>
    <h1 class="pkp-h">${esc(pk.name)}</h1>
    ${forName ? `<div class="pkp-for">per <b>${esc(forName)}</b></div>` : ''}
    <div class="pkp-hero" style="grid-template-columns:repeat(${hc},minmax(0,1fr));grid-template-rows:repeat(${hr},minmax(0,1fr))">${hero.map(rn).join('')}</div>
    <div class="pkp-kpi"><div><b>${n}</b><span>${n === 1 ? 'espositore' : 'espositori'}</span></div><div><b>${all.length}</b><span>campioni</span></div>
      <div><b>${sers.size}</b><span>serie</span></div><div><b>${brands.length}</b><span>${brands.length === 1 ? 'marchio' : 'marchi'}</span></div></div>
  </div>`;
  // riepilogo: righe con render e dati, in 1–3 colonne secondo quanti sono; l'altezza si divide lo spazio libero
  const cols = real ? (n <= 3 ? 1 : 2) : (n === 1 ? 1 : n <= 4 ? 2 : 3), rows = Math.ceil(n / cols);
  const space = (real ? 190 : 118) - (pk.note ? 18 : 0) - brands.length * 5, rowH = Math.min(real ? 62 : 58, (space - (rows - 1) * 4) / rows);
  const sum = `<div class="sch-page${cls}" style="break-before:page;page-break-before:always">
    <div class="hd">Il pacchetto <span>${esc(pk.name)} · ${n} ${n === 1 ? 'espositore' : 'espositori'} · ${all.length} campioni</span></div>
    <div class="pkp-list" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:${rowH.toFixed(1)}mm">${list.map((c, i) => {
      const d = DISP[c.disp], f = filledIn(c), m = new Map(); f.forEach(k => { const s = SAMPLE[k], kk = s.b + '|' + s.s; m.set(kk, (m.get(kk) || 0) + 1); });
      return `<div class="pkp-row" style="grid-template-columns:${Math.min(rowH * 1.15, 70).toFixed(1)}mm 1fr">${rn(c, i)}
        <div><div class="k">${esc(d.family || 'Espositore')}</div><h2>${esc(c.name)}</h2><div class="cm">${c.name !== d.name ? esc(d.name) : ''}</div>
          <dl><dt>Codice</dt><dd>${esc(d.code)}</dd>${d.dims ? `<dt>Misure</dt><dd>${esc(d.dims)}</dd>` : ''}<dt>Campioni</dt><dd>${f.length} su ${c.slots.length} posti</dd></dl>
          <div class="pkp-chips">${chips(m)}</div></div></div>`; }).join('')}</div>
    <div class="pkp-tot"><div class="hd">Serie nel pacchetto <span>${sers.size} serie · ${all.length} campioni</span></div>
      ${brands.map(b => `<div class="br"><b>${esc(b)}</b><div class="pkp-chips">${chips(new Map([...sers].filter(([k]) => k.split('|')[0] === b)))}</div></div>`).join('')}</div>
    ${pk.note ? `<div class="pkp-note">${esc(pk.note)}</div>` : ''}
    ${foot}</div>`;
  return [cover, sum];
}
/* ── Esportazione approfondita (dopo le schede): il resoconto delle serie esposte negli espositori del PDF. Prima la tabella
   (per marchio: colori esposti su quelli della serie, formati, campioni, in quali espositori), poi ogni serie completa come la
   pagina della collezione sul sito Emilgroup, evidenziati i colori e i formati esposti ── */
const schNid = id => String(id).toLowerCase().replace(/\s+/g, ' ').trim();   // colore: stesso nome anche scritto in un altro modo (tozzetti A4)
function schDeepData(list) {
  const m = new Map(), zOf = s => s.toz ? 'tozzetto' : fmt(s.z);
  list.forEach(c => c.slots.forEach(k => {
    const s = k && SAMPLE[k]; if (!s) return;
    const key = s.b + '|' + s.s, id = schNid(glCid(s));
    if (!m.has(key)) m.set(key, { b: s.b, s: s.s, own: new Map(), n: 0, zs: new Set(), tz: new Set(), at: [] });
    const g = m.get(key); g.n++; g.zs.add(zOf(s)); if (!g.at.includes(c)) g.at.push(c);
    if (!s.toz) (s.t && s.t.length ? s.t : ['']).forEach(t => g.tz.add(t + '|' + s.z));   // formati esposti, per spessore
    if (!g.own.has(id)) g.own.set(id, { s, zs: new Set() });
    g.own.get(id).zs.add(zOf(s));
  }));
  return [...m.values()].sort((a, b) => srBrandIdx(a.b) - srBrandIdx(b.b) || a.b.localeCompare(b.b) || a.s.localeCompare(b.s)).map(g => {
    const isOwn = e => g.own.has(schNid(e.id));
    // le varianti tutte senza foto non si mostrano (come nel PDF delle serie), a meno che ci sia un colore esposto
    let grs = srGroups(g); const vis = grs.filter(gr => gr.cols.some(e => e.ph || isOwn(e))); if (vis.length) grs = vis;
    const known = new Set(grs.flatMap(gr => gr.cols.map(e => schNid(e.id))));
    const extra = [...g.own].filter(([id]) => !known.has(id)).map(([id, o]) => ({ id, name: glTitle(o.s.c), ph: null }));   // esposti che nel listino della serie non ci sono
    if (extra.length) grs.push({ title: grs.length ? 'Altri esposti' : 'Colori', cols: extra });
    grs.forEach(gr => { gr.nOwn = gr.cols.filter(isOwn).length; });
    return Object.assign(g, { grs, tot: grs.reduce((a, gr) => a + gr.cols.length, 0), nOwn: grs.reduce((a, gr) => a + gr.nOwn, 0) });
  });
}
function schDeepPages(list, real, today, who) {
  const D = schDeepData(list); if (!D.length) return [];
  // spazio utile della pagina (senza il piede) e titolo in alto, in mm
  const W = real ? 190 : 277, H = real ? 269 : 185, HD = 9.5, out = [];
  const foot = `<div class="foot">Resoconto serie esposte${who ? ' · ' + esc(who) : ''} · ${today}</div>`;
  const page = (hd, body) => `<div class="sch-page${real ? ' real' : ''}" style="break-before:page;page-break-before:always"><div class="hd">${hd}</div>${body}${foot}</div>`;
  const pct = (a, b) => b ? Math.max(a ? 3 : 0, Math.round(a / b * 100)) : 0, bar = (w, a, b) => `<span class="dp-bar" style="width:${w}mm"><i style="width:${pct(a, b)}%"></i></span>`;
  const zsOf = g => [...g.zs].join(' · ');
  // 1) tabella: serie, colori esposti, formati, campioni, espositori (le righe si allungano per i nomi lunghi)
  const C = real ? [44, 40, 36, 13] : [60, 58, 52, 16], cw = C.concat(W - C.reduce((a, b) => a + b, 0) - 12);
  const tcols = `grid-template-columns:${cw.map(x => x.toFixed(1) + 'mm').join(' ')}`;
  const F = 7.2, LH = F * 0.3528 * 1.25, nl = (t, w) => Math.min(3, schLinesOf(t, F, false, w - 0.6, schTextW).length || 1);
  const nOwn = D.reduce((a, g) => a + g.nOwn, 0), tot = D.reduce((a, g) => a + g.tot, 0), nS = D.reduce((a, g) => a + g.n, 0), brands = new Set(D.map(g => g.b)).size;
  const kpi = `<div class="dp-kpi"><div><b>${D.length}</b><span>serie esposte</span></div><div><b>${nOwn}</b><span>colori esposti su ${tot} delle serie</span></div>
    <div><b>${nS}</b><span>campioni</span></div><div><b>${brands}</b><span>${brands === 1 ? 'marchio' : 'marchi'}</span></div><div><b>${list.length}</b><span>${list.length === 1 ? 'espositore' : 'espositori'}</span></div></div>`;
  const th = `<div class="dp-tr th" style="${tcols};height:6mm"><div>Serie</div><div>Colori esposti</div><div>Formati esposti</div><div style="text-align:center">Campioni</div><div>Negli espositori</div></div>`;
  let body = kpi + th, y = HD + 19 + 6, lastB = '', first = true;
  const flush = () => { out.push(page(`Resoconto serie esposte <span>${first ? `${who ? esc(who) + ' · ' : ''}${D.length} serie` : 'segue'}</span>`, body)); first = false; body = th; y = HD + 6; lastB = ''; };
  D.forEach(g => {
    const at = g.at.map(c => c.name).join(', '), h = Math.max(8, Math.max(nl(zsOf(g), cw[2]), nl(at, cw[4])) * LH + 2.6);
    if (y + (g.b !== lastB ? 6.5 : 0) + h > H) flush();
    if (g.b !== lastB) { body += `<div class="dp-tr br" style="height:6.5mm">${esc(g.b)}</div>`; y += 6.5; lastB = g.b; }
    body += `<div class="dp-tr" style="${tcols};height:${h.toFixed(2)}mm"><div class="sn">${esc(glTitle(g.s))}</div>
      <div class="q">${bar(real ? 14 : 22, g.nOwn, g.tot)}<span><b>${g.nOwn}</b> di ${g.tot}</span></div>
      <div class="mu">${esc(zsOf(g))}</div><div class="n">${g.n}</div><div class="mu">${esc(at)}</div></div>`;
    y += h;
  });
  flush();
  // 2) le serie complete: una pagina per serie, in alto come la pagina della collezione sul sito Emilgroup (il nome con
  //    «By marchio», «Formati e colori» per spessore), sotto la cartella colori: prima tutti i fondi, poi le varianti e i
  //    decori, ognuno nelle sue righe con i colori in colonna. Le serie con un gruppo solo (o che nella cartella non ci
  //    stanno) hanno i gruppi uno
  //    sotto l'altro, con i riquadri più grandi con cui tutta la serie ci sta: pochi colori = foto grandi col nome e tutti i
  //    formati del colore sotto, tanti colori = riquadri più piccoli, i gruppi corti affiancati.
  //    In rosso quello che è esposto: i formati, la cornice e «ESPOSTO» (nella cartella i formati esposti), gli altri
  //    come sono (si devono vedere bene tutti e due)
  const Hc = H - HD, ST = 19, FT = 9, GH = 9, GA = 4, GT = 6, CT = 10, TWMAX = real ? 64 : 56;
  const BF = 7.5, BH = 5.6, BG = 1.5, TT = 7, TG = 5, IG = 10;   // formati: carattere, altezza e distanza delle etichette, come nel CSS
  const f2 = x => x.toFixed(2) + 'mm', chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  // misure del riquadro di lato tw, con sotto il nome e i formati (righe e caratteri come nel CSS)
  const met = tw => {
    const big = tw >= 36, nf = tw >= 48 ? 9.5 : big ? 8.5 : tw >= 26 ? 7.8 : 7.2, nl = big ? 1 : 2, ff = big ? 7 : 6, fl = big ? 2 : 1;
    return { tw, big, nf, nl, ff, fl, rh: tw + 1.4 + nl * nf * 0.3528 * 1.2 + fl * ff * 0.3528 * 1.3 + (big ? 5 : 3.5) };
  };
  // riquadro del colore: con i riquadri grandi sotto ci sono tutti i formati del colore (in rosso gli esposti), se no solo gli
  // esposti; cell = nella cartella colori (il nome è in cima alla colonna, i formati esposti nella fascia rossa)
  const tile = (g, e, m, cell) => {
    const o = g.own.get(schNid(e.id)), x = o && hasPhoto(o.s) ? o.s : e.ph, u = x && glPhoto(x), ez = o ? [...o.zs] : [];
    let zz = '';
    if (m.big) { const zs = [...new Set((e.list || []).map(s => s.z))].sort(srBySize).map(fmt); ez.forEach(z => { if (!zs.includes(z)) zs.push(z); }); zz = zs.map(z => ez.includes(z) ? `<b>${esc(z)}</b>` : esc(z)).join(' · '); }
    else if (o) zz = `<b>${esc(ez.join(' · '))}</b>`;
    const im = `<div class="im${u ? '' : ' np'}">${u ? `<span class="ph" data-px="${Math.round(Math.max(300, m.tw * 10))}" data-hi="${esc(u)}" style="background-image:url('${esc(u)}')"></span>` : '<span class="nf">senza foto</span>'}${o ? `<i class="fr"></i><b class="es">${cell && ez.length ? esc(ez.join(' · ')) : 'ESPOSTO'}</b>` : ''}</div>`;
    return `<div class="dp-t${o ? ' on' : ''}">${im}${cell ? '' : `<div class="nm" style="font-size:${m.nf}pt;-webkit-line-clamp:${m.nl}">${esc(e.name)}</div>${zz ? `<div class="zz" style="font-size:${m.ff}pt;-webkit-line-clamp:${m.fl}">${zz}</div>` : ''}`}</div>`;
  };
  // formati della serie per spessore (quelli senza spessore per ultimi), con anche quelli esposti
  const tzOf = g => {
    const m = new Map(), add = (t, z) => { if (!m.has(t)) m.set(t, new Set()); m.get(t).add(z); };
    g.grs.forEach(gr => gr.cols.forEach(e => (e.list || []).forEach(x => (x.t && x.t.length ? x.t : ['']).forEach(t => add(t, x.z)))));
    g.tz.forEach(k => { const i = k.indexOf('|'); add(k.slice(0, i), k.slice(i + 1)); });
    return [...m].sort((a, b) => !a[0] - !b[0] || srByNum(a[0], b[0])).map(([t, zs]) => ({ t, zs: [...zs].sort(srBySize) }));
  };
  // uno spessore: il titolo e le etichette dei formati, che vanno a capo nella larghezza iw
  const badges = (g, t, zs, iw, many) => {
    const ls = [[]]; let x = 0;
    zs.forEach(z => {
      const on = g.tz.has(t + '|' + z), l = fmt(z) + ' cm', w = Math.min(iw, schTextW(l, BF, on) + 5.4);
      if (x && x + BG + w > iw) { ls.push([]); x = 0; }
      x += (x ? BG : 0) + w; ls[ls.length - 1].push({ l, on, w });
    });
    return { h: TT + ls.length * BH + (ls.length - 1) * BG,
      html: `<div class="ds-ti"><div class="t">${t ? `<i class="ds-ic"><i></i></i>${esc(t)} mm` : many ? 'Altri formati' : 'Formati'}</div>${ls.map(l =>
        `<div class="ds-ln">${l.map(b => `<span class="ds-bd${b.on ? ' on' : ''}" style="width:${f2(b.w)}">${esc(b.l)}</span>`).join('')}</div>`).join('')}</div>` };
  };
  const exp = (g, w) => `<div><b>${g.nOwn}</b> di ${g.tot} ${g.tot === 1 ? 'colore esposto' : 'colori esposti'}</div>${bar(w, g.nOwn, g.tot)}`;
  // in alto (A e C): il nome della serie e «Formati e colori» con gli spessori in colonne
  const head = g => {
    const ts = tzOf(g), cols = Math.max(1, Math.min(ts.length, real ? 3 : 4)), iw = (W - (cols - 1) * IG) / cols;
    const items = ts.map(({ t, zs }) => badges(g, t, zs, iw, ts.length > 1));
    let h = ST + FT, html = `<div class="ds-h" style="height:${ST}mm"><div style="min-width:0"><h1>${esc(glTitle(g.s))}</h1><div class="by">By ${esc(g.b)}</div></div>
      <div class="r">${exp(g, 34)}</div></div><div class="ds-ft" style="height:${FT}mm">${ts.length ? 'Formati e colori' : 'Colori'}</div>`;
    chunk(items, cols).forEach(r => {
      const rh = Math.max(...r.map(o => o.h));
      html += `<div class="ds-tz" style="grid-template-columns:repeat(${cols},${f2(iw)});column-gap:${IG}mm;height:${f2(rh)};margin-bottom:${TG}mm">${r.map(o => o.html).join('')}</div>`;
      h += rh + TG;
    });
    return { h, html };
  };
  const gh = (gr, more) => `<div class="ds-gh" style="height:${GH}mm">${esc(gr.title)}<span class="${more || !gr.nOwn ? 'z' : ''}">${more ? 'segue' : `${gr.nOwn} di ${gr.cols.length} ${gr.cols.length === 1 ? 'esposto' : 'esposti'}`}</span></div>`;
  const cont = g => `<div class="ds-h" style="height:${CT}mm"><h1 style="font-size:13pt">${esc(glTitle(g.s))}<small>segue</small></h1></div>`;
  // gruppi affiancati nella stessa riga (un posto vuoto in mezzo): un gruppo che sta in una riga non si spezza, uno più lungo
  // comincia a inizio riga e continua sotto; nella fascia sopra la riga i nomi dei gruppi che cominciano lì
  const flowRows = (grs, nc) => {
    const rows = []; let cur = [], pos = 0;
    const next = () => { if (cur.length) rows.push(cur); cur = []; pos = 0; };
    grs.forEach(gr => {
      if (pos && pos + 1 + Math.min(gr.cols.length, nc) > nc) next(); else if (pos) pos++;
      for (let i = 0; i < gr.cols.length;) {
        const n = Math.min(nc - pos, gr.cols.length - i);
        cur.push({ gr, cols: gr.cols.slice(i, i + n), at: pos, first: i === 0 }); pos += n; i += n;
        if (pos >= nc) next();
      }
    });
    next();
    return rows;
  };
  const hasStrip = r => r.some(p => p.first);
  // i gruppi nello spazio Wa × Ha: per ogni numero di colonne, uno sotto l'altro (S) o affiancati col nome sopra (F).
  // Vince il riquadro più grande; un po' penalizzati i gruppi che finiscono con una riga quasi vuota e quelli affiancati
  const fit = (grs, Wa, Ha) => {
    let best = null; const multi = grs.length > 1;
    for (let nc = 2; nc <= 16; nc++) {
      let G = 5, tw = (Wa - (nc - 1) * G) / nc; if (tw < 36) { G = 3; tw = (Wa - (nc - 1) * G) / nc; }
      if (tw < 13) break;
      const m = met(Math.min(TWMAX, tw)), take = (h, sc, mode, rows) => { if (h <= Ha && (!best || sc > best.sc + 0.01)) best = { sc, mode, nc, G, m, rows }; };
      const rs = grs.map(gr => Math.ceil(gr.cols.length / nc)), orph = grs.filter((gr, i) => rs[i] > 1 && gr.cols.length % nc && gr.cols.length % nc < nc / 2).length;
      take(rs.reduce((a, r) => a + (multi ? GH : 0) + r * m.rh, 0) + (grs.length - 1) * GA, m.tw * (1 - 0.3 * orph / grs.length), 'S');
      if (multi) {
        const rows = flowRows(grs, nc), sparse = rows.filter(r => !hasStrip(r) && r.reduce((a, p) => a + p.cols.length, 0) < nc / 2).length;
        take(rows.reduce((a, r) => a + (hasStrip(r) ? GT : 0) + m.rh, 0), m.tw * 0.93 * (1 - 0.3 * sparse), 'F', rows);
      }
    }
    return best;
  };
  const grid = (L, h) => `grid-template-columns:repeat(${L.nc},${f2(L.m.tw)});column-gap:${L.G}mm;height:${f2(h)};--tw:${f2(L.m.tw)}`;
  const tiles = (g, L, cols) => `<div class="dp-row${L.m.big ? ' big' : ''}" style="${grid(L, L.m.rh)}">${cols.map(e => tile(g, e, L.m)).join('')}</div>`;
  const groupsHTML = (g, L) => L.mode === 'F'
    ? L.rows.map(r => (hasStrip(r) ? `<div class="dp-row" style="${grid(L, GT)}">${r.filter(p => p.first).map(p => `<div class="ds-gt" style="grid-column:${p.at + 1} / span ${p.cols.length}">${esc(p.gr.title)}<span${p.gr.nOwn ? '' : ' class="z"'}>${p.gr.nOwn}/${p.gr.cols.length}</span></div>`).join('')}</div>` : '')
      + `<div class="dp-row${L.m.big ? ' big' : ''}" style="${grid(L, L.m.rh)}">${r.map(p => p.cols.map((e, j) => `<div style="grid-column:${p.at + j + 1}">${tile(g, e, L.m)}</div>`).join('')).join('')}</div>`).join('')
    : g.grs.map((gr, i) => (i ? `<div style="height:${GA}mm;flex:none"></div>` : '') + (g.grs.length > 1 ? gh(gr) : '') + chunk(gr.cols, L.nc).map(c => tiles(g, L, c)).join('')).join('');
  // cartella colori: un gruppo alla volta, prima tutti i fondi e poi le altre varianti, col nome del gruppo a sinistra. I colori
  // che non stanno in una riga vanno a capo in righe uguali, uguali per tutti i gruppi del blocco, così restano in colonna
  // (Amaranto del fondo sopra Amaranto del Cardboard); i nomi dei colori sopra, una volta sola se ogni gruppo sta in una riga,
  // se no sopra ogni riga. Vincono i riquadri più grandi; se in altezza non c'è più posto si allargano fino al margine (al
  // massimo il doppio dell'altezza) e i gruppi possono continuare in una seconda colonna. Un gruppo solo: meglio i riquadri
  // grandi di A
  const chart = (g, Wa, Ha) => {
    const ch = srChart(g.grs); if (!ch || ch.blocks.every(b => b.rows.length < 2)) return null;
    const G = 3, RA = 3, BB = 5, LG = 8, NF = 7.5, LF = 8;
    const LW = Math.min(real ? 22 : 26, Math.max(12, ...ch.blocks.flatMap(b => b.rows.flatMap(r => r.title.split(/\s+/).map(w => schTextW(w, LF, false) + 2)))));
    const nmax = Math.max(...ch.blocks.map(b => b.cols.length));
    // le righe di ogni gruppo con al massimo nc colori, divise in parti uguali (senza le righe tutte vuote)
    const lay = nc => ch.blocks.map(bk => { const n = Math.ceil(bk.cols.length / Math.ceil(bk.cols.length / nc));
      return { one: bk.cols.length <= n, all: bk.cols.map(c => ({ c, e: 1 })),
        rows: bk.rows.map(r => ({ r, lines: chunk(bk.cols.map((c, i) => ({ c, e: r.cells[i] })), n).filter(l => l.some(x => x.e)) })).filter(q => q.lines.length) }; });
    const nh = (l, w) => l.some(x => x.e && schTextW(x.c.name, NF, false) > w - 0.6) ? 8 : 5;   // i nomi: una riga o due
    const pack = (bl, tw, L, cw = tw) => {   // dall'alto, nelle colonne (riquadri larghi cw); null se non ci sta
      const lanes = [[]]; let y = 0;
      for (const b of bl) {
        let first = true;
        for (const { r, lines } of b.rows) for (let li = 0; li < lines.length; li++) {
          const l = lines[li], names = b.one ? b.all : l;
          let sp = !y ? 0 : first ? BB : !b.one && !li ? RA : 0, nm = !b.one || first ? nh(names, cw) : 0, lab = !li;
          if (y + sp + nm + tw + G > Ha) {
            if (lanes.length === L) return null;
            lanes.push([]); y = 0; sp = 0; nm = nh(names, cw); lab = true;   // nella colonna nuova si ripetono i nomi
            if (nm + tw + G > Ha) return null;
          }
          const cur = lanes[lanes.length - 1];
          if (sp) cur.push({ sp });
          if (nm) cur.push({ names, h: nm });
          cur.push({ l, t: lab ? r.title : '' });
          y += sp + nm + tw + G; first = false;
        }
      }
      return lanes;
    };
    let best = null;
    for (let L = 1; L <= 2; L++) for (let k = 1; k <= nmax; k++) {
      const nc = Math.ceil(nmax / k); if (k > 1 && Math.ceil(nmax / (k - 1)) === nc) continue;
      const lw = (Wa - (L - 1) * LG) / L, bl = lay(nc);
      let lo = 13, hi = (lw - LW - nc * G) / nc;
      if (hi < lo || !pack(bl, lo, L)) continue;
      if (pack(bl, hi, L)) lo = hi; else for (let j = 0; j < 16; j++) { const mid = (lo + hi) / 2; if (pack(bl, mid, L)) lo = mid; else hi = mid; }
      const sc = lo * 0.92 ** (k - 1) * (L > 1 ? 0.88 : 1);   // meglio una riga per gruppo e una colonna sola, se i riquadri non perdono molto
      if (!best || sc > best.sc) best = { sc, tw: lo, L, bl, lw };
    }
    if (!best) return null;
    const { tw, L, bl, lw } = best, m = met(tw), nc = Math.max(...bl.flatMap(b => b.rows.flatMap(q => q.lines.map(l => l.length))));
    const cw = Math.max(tw, Math.min(2 * tw, (lw - LW - nc * G) / nc)), cs = n => `grid-template-columns:${LW.toFixed(1)}mm repeat(${n},${f2(cw)});column-gap:${G}mm`;
    const part = it => it.sp ? `<div style="height:${it.sp}mm;flex:none"></div>`
      : it.names ? `<div class="ds-ch" style="${cs(it.names.length)};height:${it.h}mm"><div></div>${it.names.map(x => `<div>${x.e ? esc(x.c.name) : ''}</div>`).join('')}</div>`
      : `<div class="ds-cr${m.big ? ' big' : ''}" style="${cs(it.l.length)};height:${f2(tw + G)};--tw:${f2(tw)}"><div class="l" style="font-size:${LF}pt">${esc(it.t)}</div>${it.l.map(x => x.e ? tile(g, x.e, { ...m, tw: cw }, true) : '<div class="ds-ce"></div>').join('')}</div>`;
    const lanes = pack(bl, tw, L, cw);
    return lanes.length < 2 ? lanes[0].map(part).join('')
      : `<div class="ds-lanes" style="gap:${LG}mm">${lanes.map(l => `<div style="width:${f2(lw)}">${l.map(part).join('')}</div>`).join('')}</div>`;
  };
  const ttl = 'Le serie complete <span>tutti i colori di ogni serie · in rosso i colori e i formati esposti</span>';
  // non ci sta nemmeno con i riquadri piccoli: continua nella pagina dopo
  const long = (g, hd) => {
    const nc = real ? 9 : 13, G = 3, L = { nc, G, m: met((W - (nc - 1) * G) / nc), mode: 'S' };
    let body = hd.html, y = hd.h;
    const put = (h, s) => { if (y + h > Hc) { out.push(page(ttl, body)); body = cont(g); y = CT; } body += s; y += h; };
    g.grs.forEach(gr => chunk(gr.cols, nc).forEach((c, j) => put((j ? 0 : GH) + L.m.rh, (j ? '' : gh(gr)) + tiles(g, L, c))));
    out.push(page(ttl, body));
  };
  D.forEach(g => {
    const hd = head(g), Ha = Hc - hd.h, c = chart(g, W, Ha);
    if (c) return out.push(page(ttl, hd.html + c));
    const L = fit(g.grs, W, Ha);
    if (L) return out.push(page(ttl, hd.html + groupsHTML(g, L)));
    long(g, hd);
  });
  return out;
}
/* pagine del PDF: un espositore per pagina, tranne quelli che hai unito tu (merged = [[id, id], …]) che vanno insieme
   nella pagina del primo, nell'ordine dell'elenco */
function schPageGroups(list, merged) {
  const out = [], done = new Set();
  list.forEach(c => {
    if (done.has(c.id)) return;
    const g = (merged || []).find(g => g.includes(c.id)), items = g ? list.filter(x => g.includes(x.id)) : [c];
    items.forEach(x => done.add(x.id)); out.push(items);
  });
  return out;
}
const schFaceKey = c => faceOf(DISP[c.disp], c).join('x');   // si uniscono solo espositori con campioni della stessa misura
/* crea il file PDF: ogni scheda diventa una pagina (immagine fedele della pagina), senza passare dalla stampa del browser */
const PDF_LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
function loadPdfLibs() {
  return Promise.all(PDF_LIBS.map(src => (window.html2canvas && /html2canvas/.test(src)) || (window.jspdf && /jspdf/.test(src)) ? 0
    : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); })));
}
const schLoadImg = u => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
/* foto per il PDF: tagliata come nel riquadro (cover), girata se serve, alla risoluzione dell'originale (massimo 1920 px).
   shade (formato reale) = parte visibile della mattonella: ombra a destra fino al bordo, poi il pezzo che va sotto la successiva in ombra */
async function schPhotoJpeg(u, turn, aspect, shade, maxPx) {
  const im = u && await schLoadImg(u); if (!im) return '';
  const iw = im.naturalWidth, ih = im.naturalHeight, sw = turn ? ih : iw, sh = turn ? iw : ih;
  let cw = sw, ch = sw / aspect; if (ch > sh) { ch = sh; cw = sh * aspect; }
  const s = Math.min(1, maxPx / Math.max(cw, ch)), W = Math.max(1, Math.round(cw * s)), H = Math.max(1, Math.round(ch * s));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.translate(W / 2, H / 2); if (turn) g.rotate(Math.PI / 2);
  g.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s);
  if (shade) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vw = W * shade, gr = g.createLinearGradient(0, 0, vw, 0);
    [[0.52, 0], [0.72, 0.10], [0.88, 0.26], [1, 0.46]].forEach(([p, a]) => gr.addColorStop(p, `rgba(0,0,0,${a})`));
    g.fillStyle = gr; g.fillRect(0, 0, vw, H);
    g.fillStyle = 'rgba(0,0,0,.46)'; g.fillRect(vw, 0, W - vw, H);
  }
  const d = cv.toDataURL('image/jpeg', 0.88); cv.width = cv.height = 0;
  return d;
}
/* riquadro con angoli arrotondati (r = [alto sx, alto dx, basso dx, basso sx]) come percorso per ritagliare */
function schClipPath(pdf, x, y, w, h, r) {
  const K = 0.5523, [tl, tr, br, bl] = r;
  pdf.moveTo(x + tl, y); pdf.lineTo(x + w - tr, y);
  if (tr) pdf.curveTo(x + w - tr + tr * K, y, x + w, y + tr - tr * K, x + w, y + tr);
  pdf.lineTo(x + w, y + h - br);
  if (br) pdf.curveTo(x + w, y + h - br + br * K, x + w - br + br * K, y + h, x + w - br, y + h);
  pdf.lineTo(x + bl, y + h);
  if (bl) pdf.curveTo(x + bl - bl * K, y + h, x, y + h - bl + bl * K, x, y + h - bl);
  pdf.lineTo(x, y + tl);
  if (tl) pdf.curveTo(x, y + tl - tl * K, x + tl - tl * K, y, x + tl, y);
  pdf.close();
}
/* didascalie del formato reale scritte direttamente nel PDF in Helvetica: stessa grandezza per tutte, a capo tra le parole
   con le misure vere del carattere (spazi giusti tra posto, parole e numeri; lo spazio sotto le mattonelle è già calcolato) */
function schWriteCaps(pdf, pg, pr, k) {
  const els = [...pg.querySelectorAll('.real .cap[data-cap]')]; if (!els.length) return;
  const f = parseFloat(getComputedStyle(pg.querySelector('.rg')).getPropertyValue('--f')), lh = f * 0.3528 * 1.2;
  const meas = (t, ff, bold) => { pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(ff); return pdf.getTextWidth(t); };
  for (const el of els) {
    const cp = JSON.parse(el.dataset.cap), r = el.getBoundingClientRect();
    const x = (r.left - pr.left) * k + 0.6, w = r.width * k - 1.2; let y = (r.top - pr.top) * k + f * 0.3528 * 0.9;
    if (cp.empty) { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(f); pdf.setTextColor(176, 16, 26); pdf.text(cp.p, x, y); continue; }   // spazio vuoto: solo il posto
    const pw = meas(cp.p + ' ', f, true);
    schLinesOf(cp.name, f, true, w, meas, pw).forEach((ln, li) => {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(f);
      if (!li) { pdf.setTextColor(176, 16, 26); pdf.text(cp.p, x, y); }
      pdf.setTextColor(24, 24, 27); pdf.text(ln, li ? x : x + pw, y); y += lh;
    });
    schLinesOf(cp.z, f, false, w, meas).forEach(ln => { pdf.setFont('helvetica', 'normal'); pdf.setFontSize(f); pdf.setTextColor(102, 102, 102); pdf.text(ln, x, y); y += lh; });
    schLinesOf(cp.cd, f, true, w, meas).forEach(ln => { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(f); pdf.setTextColor(24, 24, 27); pdf.text(ln, x, y); y += lh; });
  }
}
/* legge le scritte della pagina riga per riga (posizione, carattere, colore), solo la parte visibile */
function schReadText(pg, pr, k) {
  const out = [], rg = document.createRange(), tw = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT), clips = new Map();
  const clipOf = el => {   // riquadro visibile: gli antenati con overflow nascosto tagliano
    if (clips.has(el)) return clips.get(el);
    const up = el.parentElement && el !== pg ? clipOf(el.parentElement) : [-1e9, -1e9, 1e9, 1e9], cs = getComputedStyle(el);
    let c = up;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const b = el.getBoundingClientRect(); c = [Math.max(up[0], b.left), Math.max(up[1], b.top), Math.min(up[2], b.right), Math.min(up[3], b.bottom)]; }
    clips.set(el, c); return c;
  };
  for (let t; (t = tw.nextNode());) {
    const s = t.nodeValue; if (!s.trim()) continue;
    const el = t.parentElement; if (el.closest('.real .cap')) continue;   // queste le scrive schWriteCaps
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    const m = cs.color.match(/[\d.]+/g) || [0, 0, 0], alpha = m[3] != null ? +m[3] : 1; if (alpha < 0.05) continue;
    const fs = parseFloat(cs.fontSize), up = cs.textTransform === 'uppercase', [cl, ct, cr, cb] = clipOf(el);
    const base = { fs: fs * k / 0.352778, bold: (parseInt(cs.fontWeight) || 400) >= 600, col: [+m[0], +m[1], +m[2]], alpha,
      cs: (parseFloat(cs.letterSpacing) || 0) * k, center: cs.textAlign === 'center' };
    let cur = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (/\s/.test(ch)) { if (cur && !cur.s.endsWith(' ')) cur.s += ' '; continue; }
      rg.setStart(t, i); rg.setEnd(t, i + 1); const b = rg.getBoundingClientRect(); if (!b.width) continue;
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      if (cx < cl || cx > cr || cy < ct || cy > cb) continue;   // parte nascosta
      if (!cur || Math.abs(b.top - cur.top) > b.height / 2) {   // nuova riga
        cur = Object.assign({ s: '', top: b.top, l: b.left, r: b.right, y: (b.top - pr.top + b.height * 0.8) * k }, base); out.push(cur);
      }
      cur.s += up ? ch.toUpperCase() : ch; cur.r = b.right;
    }
  }
  out.forEach(w => { w.s = w.s.trim(); w.x = ((w.center ? (w.l + w.r) / 2 : w.l) - pr.left) * k; w.wmm = (w.r - w.l) * k; });
  return out.filter(w => w.s);
}
function schWriteText(pdf, list) {
  const gs = {}; let font = '', size = 0, col = '', op = 1;
  for (const w of list) {
    const f = w.bold ? 'bold' : 'normal'; if (f !== font) pdf.setFont('helvetica', font = f);
    // Helvetica a volte è più larga del carattere della pagina (titoli in Inter Tight): la riga si stringe quel poco
    // che serve per stare nel suo spazio, così non tocca la scritta accanto
    if (w.fs !== size) pdf.setFontSize(size = w.fs);
    const tw = pdf.getTextWidth(w.s), sp = w.cs * w.s.length;   // spaziatura lettere (anche negativa) in mm
    if (w.wmm > 0.5 && tw + sp > w.wmm * 1.01) pdf.setFontSize(size = w.fs * Math.max(0.5, (w.wmm - sp) / tw));
    if (w.col.join() !== col) { pdf.setTextColor(...w.col); col = w.col.join(); }
    if (w.alpha !== op) { op = w.alpha; pdf.setGState(gs[op] || (gs[op] = new pdf.GState({ opacity: op }))); }
    pdf.text(w.s, w.x, w.y, Object.assign(w.center ? { align: 'center' } : {}, Math.abs(w.cs) > 0.01 ? { charSpace: w.cs } : {}));
  }
  if (op !== 1) pdf.setGState(gs[1] || (gs[1] = new pdf.GState({ opacity: 1 })));
}
async function schMakePDF(el, real, name, wait, title, px) {
  try { await loadPdfLibs(); } catch (e) { return false; }
  if (!window.html2canvas || !window.jspdf) return false;
  const pw = real ? 210 : 297, ph = real ? 297 : 210;
  // la pagina deve essere visibile (fuori schermo) per essere fotografata
  el.style.cssText = `display:block;position:absolute;left:-20000px;top:0;width:${pw}mm`;
  el.classList.add('pdfpass');
  const pagesEl = [...el.querySelectorAll('.sch-page')];
  const pdf = new window.jspdf.jsPDF({ orientation: real ? 'portrait' : 'landscape', unit: 'mm', format: 'a4', compress: true });
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const made = new Map();   // stessa foto, stesso taglio: nel PDF una volta sola
  const rAlias = new Map(), rName = u => rAlias.get(u) || (rAlias.set(u, 'render' + rAlias.size), rAlias.get(u));   // anche i render (copertina, riepilogo e scheda)
  // Full HD (1920 px); con tantissime foto (schede di tutti gli espositori) un po' meno, se no il file diventa enorme e il telefono non ce la fa;
  // px = limite scelto da chi chiama (presentazione da mandare al cliente: file leggero)
  const maxPx = px || (el.querySelectorAll('.ph:not(.rnph):not([data-px])').length > 120 ? 1280 : 1920);   // data-px: foto piccole con il loro limite (serie complete)
  try {
    for (let i = 0; i < pagesEl.length; i++) {
      wait.textContent = `Creo il PDF… pagina ${i + 1} di ${pagesEl.length}`;
      const pg = pagesEl[i]; pg.style.breakBefore = 'auto'; pg.style.width = pw + 'mm';
      if (i) pdf.addPage('a4', real ? 'portrait' : 'landscape');
      const pr = pg.getBoundingClientRect(), k = pw / pr.width;   // px → mm
      // 1) sotto: le foto, ognuna nel suo riquadro con gli angoli arrotondati (in ordine: la mattonella dopo copre il pezzo di quella prima)
      const phs = [...pg.querySelectorAll('.ph')];
      for (const [j, x] of phs.entries()) {
        wait.textContent = `Creo il PDF… pagina ${i + 1} di ${pagesEl.length} · foto ${j + 1} di ${phs.length}`;
        const box = x.parentElement, r = box.getBoundingClientRect(), cs = getComputedStyle(box), rn = x.classList.contains('rnph');
        const bx = (r.left - pr.left) * k, by = (r.top - pr.top) * k, bw = r.width * k, bh = r.height * k;
        const rad = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map(p => Math.min(bw / 2, bh / 2, (parseFloat(cs[p]) || 0) * k));
        const it = box.closest('.it'), ext = it && !it.classList.contains('end') ? Math.max(0, bw - it.getBoundingClientRect().width * k) : 0;
        pdf.saveGraphicsState(); schClipPath(pdf, bx, by, bw, bh, rad); pdf.clip(); pdf.discardPath();
        if (rn) {   // render dell'espositore: intero (contain) sul fondo chiaro
          const u = (x.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1], im = u && await schLoadImg(u);
          pdf.setFillColor(243, 242, 239); pdf.rect(bx, by, bw, bh, 'F');
          if (im) { const s = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
            pdf.addImage(u, 'JPEG', bx + (bw - w) / 2, by + (bh - h) / 2, w, h, rName(u), 'NONE'); }   // un nome per render: più espositori nella pagina = render diversi
        } else {
          const u = x.dataset.hi || (x.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1], turn = box.classList.contains('turn');
          const shade = real && it ? (bw - ext) / bw : 0;   // il pezzo che finisce sotto la mattonella dopo resta in ombra (si vede negli angoli smussati)
          const mp = Math.min(maxPx, +x.dataset.px || maxPx), key = u + '|' + turn + '|' + (bw / bh).toFixed(3) + '|' + shade.toFixed(3) + '|' + mp;
          if (!made.has(key)) made.set(key, await schPhotoJpeg(u, turn, bw / bh, shade, mp));
          const d = made.get(key);
          if (d) pdf.addImage(d, 'JPEG', bx, by, bw, bh, key, 'NONE');
          else { pdf.setFillColor(217, 214, 208); pdf.rect(bx, by, bw, bh, 'F'); }
        }
        pdf.restoreGraphicsState();
      }
      // 2) sopra: ombre, sfumature e cornici (trasparente dove ci sono le foto), senza scritte
      const texts = schReadText(pg, pr, k);
      el.classList.add('notext');
      const cv = await window.html2canvas(pg, { scale: mobile ? 2.4 : 3, backgroundColor: null, useCORS: true, logging: false });
      el.classList.remove('notext');
      pdf.addImage(cv, 'PNG', 0, 0, pw, Math.min(ph, cv.height / cv.width * pw), 'pg' + i, 'FAST');
      cv.width = cv.height = 0;
      // 3) le scritte come testo vero del PDF: nitide a qualsiasi ingrandimento, spaziatura giusta
      schWriteText(pdf, texts); schWriteCaps(pdf, pg, pr, k);
    }
  } catch (e) { console.error(e); el.classList.remove('pdfpass'); el.style.cssText = ''; return false; }
  el.classList.remove('pdfpass'); el.style.cssText = '';
  wait.remove();
  return schDeliver(pdf, name, title);
}
/* il PDF fatto: sul computer prima l'anteprima (si sfoglia, poi Scarica), sul telefono si condivide (Salva su File, WhatsApp…)
   con un tocco */
function schDeliver(pdf, name, title) {
  pdf.setProperties({ title: name.replace(/\.pdf$/i, '') });   // nell'anteprima si legge il nome, non il codice del file
  const blob = pdf.output('blob'), url = URL.createObjectURL(blob);
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const download = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  if (!mobile) {
    const o = document.createElement('div');
    o.className = 'pdf-prev';
    o.innerHTML = `<div class="pdf-prev-box"><div class="pdf-prev-top"><div class="t"><b>${esc(title)}</b><span>${esc(name)}</span></div>
        <button class="btn red" data-a="dl"><svg class="ic"><use href="#i-download"/></svg> Scarica PDF</button>
        <button class="btn" data-a="tab">Apri in una scheda</button>
        <button class="btn" data-a="x" title="Chiudi (Esc)"><svg class="ic"><use href="#i-x"/></svg> Chiudi</button></div>
      <iframe src="${url}#view=FitH" title="Anteprima del PDF"></iframe></div>`;
    const close = () => { o.remove(); document.removeEventListener('keydown', key); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    const key = e => { if (e.key === 'Escape') close(); };
    o.onclick = e => {
      const a = e.target === o ? 'x' : (e.target.closest('[data-a]') || {}).dataset?.a;
      if (a === 'dl') { download(); toast('PDF scaricato: ' + name); close(); }
      else if (a === 'tab') window.open(url, '_blank') || download();
      else if (a === 'x') close();
    };
    document.addEventListener('keydown', key);
    document.body.appendChild(o);
    return true;
  }
  // telefono: condividi (Salva su File, WhatsApp…) con un tocco
  const file = new File([blob], name, { type: 'application/pdf' });
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:700;background:rgba(10,10,12,.82);display:flex;align-items:center;justify-content:center;padding:20px';
  o.innerHTML = `<div style="background:#fff;border-radius:18px;padding:22px 20px;max-width:360px;width:100%;text-align:center;font-family:var(--font-body)">
      <div style="font:700 18px var(--font-display);margin-bottom:6px">${esc(title)}</div>
      <div style="font-size:13px;color:#666;margin-bottom:16px">Tocca <b>Condividi PDF</b> e scegli <b>Salva su File</b> o WhatsApp.</div>
      <button class="btn red" id="pdfShare" style="width:100%;padding:13px;font-size:15px;justify-content:center"><svg class="ic"><use href="#i-download"/></svg> Condividi PDF</button>
      <button class="btn" id="pdfOpen" style="width:100%;margin-top:8px;justify-content:center">Apri il PDF</button>
      <button class="btn" id="pdfNo" style="width:100%;margin-top:8px;justify-content:center">Chiudi</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#pdfShare').onclick = async () => {
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); o.remove(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    download();
  };
  o.querySelector('#pdfOpen').onclick = () => { window.open(url, '_blank') || download(); };
  o.querySelector('#pdfNo').onclick = () => o.remove();
  return true;
}

/* ── Proposta PDF (a parte dalla scheda), come i progetti dell'ufficio tecnico: A3 orizzontale, copertina con il cliente e
   la data, poi una pagina per box con il render, i numeri sulle superfici e l'elenco dei prodotti numerati.
   Copertina e cornice delle pagine (propDoc), render e pagine dei box (propBoxShots, propBoxPages) servono anche alla
   proposta della pianta del negozio (propnegozio.js) ── */
const PROP_NOTE = ["IL PRESENTE PROGETTO HA IL SOLO SCOPO DI FAR VISUALIZZARE ESTETICAMENTE L'ALLESTIMENTO DEGLI SPAZI.",
  "LA VERIFICA DELLA CORRISPONDENZA DELLE STRUTTURE FISSE (MURI, CARTONGESSI, PARETI ATTREZZATE ECC. ECC.) ALLE NORMATIVE IN MATERIA DI SICUREZZA E DELLA COMPATIBILITÀ DELLE STESSE ALLE TIPOLOGIE DI ESPOSITORI",
  'PROPOSTE DA EMILCERAMICA È A ESCLUSIVO CARICO DEL CLIENTE.',
  "IL CLIENTE, QUINDI, SI ASSUME OGNI RESPONSABILITÀ IN ORDINE ALL'ESECUZIONE DEI LAVORI E ALLA CORRISPONDENZA DEGLI STESSI ALLE NORME IN MATERIA DI SICUREZZA, ESONERANDO EMILCERAMICA DA OGNI POSSIBILE RESPONSABILITÀ."];
const PROP_INK = [35, 31, 32], PROP_RED = [124, 6, 18];
/* i prodotti del box, ognuno una volta: pareti (fondo, sinistra, destra; le fasce da sinistra a destra), poi il pavimento */
function propProducts(c) {
  const order = []; [0, 2, 3].forEach(i => boxBands(c, i, boxSurf(c, i)[0]).forEach(p => order.push(p.s))); order.push(1);
  const keys = []; order.forEach(s => { const k = c.slots[s]; if (k && SAMPLE[k] && !keys.includes(k)) keys.push(k); });
  return keys;
}
/* finitura corta come nei progetti (Naturale → Nat, Lappato → Lapp); se non è stata scelta, tutte quelle possibili */
const propFin = s => (s.a4 ? [s.v] : FIN_VAR[s.key] ? FIN_VAR[s.key].map(v => v.f[0]) : s.f || []).map(f => String(f).replace(/\s*Rett\./, '')
  .replace(/Naturale/i, 'Nat').replace(/Lappat[oa]/i, 'Lapp').replace(/Levigat[oa]/i, 'Lev').replace(/Strutturat[oa]/i, 'Strutt')).join(' / ');
const propBoxes = list => list.filter(c => c && DISP[c.disp] && DISP[c.disp].mode === 'box' && c.slots.some(k => k && SAMPLE[k]));
const propMarks = () => Promise.all(['img/prop_logo.png', 'img/prop_mark.png'].map(schLoadImg));
/* titolo del box: il suo nome, oppure le serie dei prodotti se ha ancora il nome di serie ("Box 2") */
function propBoxTitle(c, keys = propProducts(c)) {
  const ser = [...new Set(keys.map(k => glTitle(SAMPLE[k].s)))];
  return { ser, title: (/^box\s*\d*$/i.test(c.name.trim()) ? 'Box ' + ser.join(' - ') : c.name).toUpperCase() };
}
/* i render di ogni box su fondo bianco: il primo è per la pagina dei prodotti; con full anche quelli delle altre pagine */
async function propBoxShots(list, wait, full = true, small = false) {   // small: per la proposta sintetica (due box per pagina)
  const shots = [];
  for (const [n, c] of list.entries()) {
    wait.textContent = list.length > 1 ? `Preparo i render ${n + 1} di ${list.length}: ${c.name}…` : 'Preparo i render del box…';
    // angolazioni su fondo bianco: la prima (pagina dei prodotti) dal lato aperto, due per la pagina delle viste,
    // poi dall'alto e di fronte senza prospettiva (per le quote); i punti o, x, y, z ritrovano le misure del box nelle immagini
    const l = boxHas(c, 2), r = boxHas(c, 3), b = boxOf(c);
    const vs = (l && r ? [[0, 12], [-28, 14], [28, 14]] : l ? [[30, 16], [0, 10], [14, 45]] : r ? [[-30, 16], [0, 10], [-14, 45]] : [[-26, 14], [26, 14], [0, 42]])
      .concat([[0, 89.5, true], [0, 0, true]]);
    const was = LITE3D; let fr; LITE3D = true; try { fr = bxfFrame(c); } finally { LITE3D = was; }   // il box come lo disegna il render
    const probes = [['o', 0, 0, 0], ['x', b.L, 0, 0], ['y', 0, -b.H, 0], ['z', 0, 0, b.P]].map(([k, x, y, z]) => ({ k, x: fr.X(x), y, z: fr.Z(z) }));
    // ombra morbida negli angoli: lungo gli spigoli tra fondo, pareti laterali e pavimento, appena davanti alle piastrelle
    const WH = b.H + BOX_BAND, f = boxHas(c, 1), y0 = f ? -1.3 : 0, yF = -1.75, E = 0.65, A0 = 40, M = (x, y, z) => [fr.X(x), y, fr.Z(z)];
    const ao = [{ a: M(0, y0, E), b: M(b.L, y0, E), w: [0, -A0, 0] }];
    if (f) ao.push({ a: M(0, yF, 0.1), b: M(b.L, yF, 0.1), w: [0, 0, A0] });
    if (l) ao.push({ a: M(0.1, 0, E), b: M(0.1, -WH, E), w: [A0, 0, 0] }, { a: M(E, 0, 0.1), b: M(E, -WH, 0.1), w: [0, 0, A0] }, { a: M(E, y0, 0), b: M(E, y0, b.P2), w: [0, -A0, 0] });
    if (l && f) ao.push({ a: M(0.1, yF, 0), b: M(0.1, yF, Math.min(b.P, b.P2)), w: [A0, 0, 0] });
    if (r) ao.push({ a: M(b.L - 0.1, 0, E), b: M(b.L - 0.1, -WH, E), w: [-A0, 0, 0] }, { a: M(b.L - E, 0, 0.1), b: M(b.L - E, -WH, 0.1), w: [0, 0, A0] }, { a: M(b.L - E, y0, 0), b: M(b.L - E, y0, b.P3), w: [0, -A0, 0] });
    if (r && f) ao.push({ a: M(b.L - 0.1, yF, 0), b: M(b.L - 0.1, yF, Math.min(b.P, b.P3)), w: [-A0, 0, 0] });
    const phone = typeof RGL_PHONE !== 'undefined' && RGL_PHONE;   // sul telefono più piccoli, per la memoria
    const out = await renderDisplayViews(c, full ? vs : vs.slice(0, 1), { bg: '#ffffff', marks: true, size: phone || small ? [1500, 1408] : [2600, 2440], probes, hq: true, ao });
    // dell'immagine servono solo le misure: non si tiene aperta (sul telefono tante immagini aperte finiscono la memoria)
    shots.push(await Promise.all(out.map(async (img, v) => { const im = await schLoadImg(img); return { img, marks: out.marks[v], probes: out.probes[v], iw: im ? im.naturalWidth : 2600, ih: im ? im.naturalHeight : 2440 }; })));
  }
  return shots;
}
/* il documento: la copertina (logo, linee tratteggiate, nome, data) e quello che serve alle pagine.
   hd = il nome nell'intestazione delle pagine (senza: il cliente del box della pagina) */
/* lux(D): un altro stile (la proposta del negozio, propnegozio.js): niente copertina qui, la fa lui, e può cambiare
   i caratteri (D.FN, D.FB), la testata e il piede */
function propDoc(logo, mark, who, hd, sub = 'PROPOSTA', lux = null) {
  const now = new Date(), dd = String(now.getDate()).padStart(2, '0'), mo = String(now.getMonth() + 1).padStart(2, '0'), yy = now.getFullYear();
  const pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true }), W = 420, RED = [215, 25, 32];
  const D = { pdf, W, RED, pn: 1, ymd: `${yy}${mo}${dd}`, now, logo, mark, who, hd, sub, FN: ['helvetica', 'normal'], FB: ['helvetica', 'bold'] };
  const font = D.font = (size, bold) => { pdf.setFont(...(bold ? D.FB : D.FN)); pdf.setFontSize(size); };
  const fit = D.fit = (t, size, maxW, bold) => { font(size, bold); const w = pdf.getTextWidth(t); if (w > maxW) pdf.setFontSize(size * maxW / w); };   // si stringe solo se non ci sta
  const ink = D.ink = () => { pdf.setDrawColor(...PROP_INK); pdf.setTextColor(...PROP_INK); };
  if (!lux) {
    if (logo) pdf.addImage(logo, 'PNG', 108.4, 60.3, 203.2, 203.2 * logo.naturalHeight / logo.naturalWidth, 'logo', 'SLOW');
    pdf.setDrawColor(150, 150, 150); pdf.setLineWidth(0.25); pdf.setLineDashPattern([1.2, 0.9], 0);
    pdf.line(23.6, 128, 396.4, 128); pdf.line(23.6, 198.5, 396.4, 198.5); pdf.setLineDashPattern([], 0);
    ink(); fit(who, 40, 360, true); pdf.text(who, W / 2, 164, { align: 'center' });
    font(25); pdf.text(`${dd}.${mo}.${yy} - ${sub}`, W / 2, 220.5, { align: 'center' });
  }
  // ogni pagina: in alto logo, cliente e titolo tra le linee; in fondo la nota in rosso e il numero della pagina
  D.head = (title, c) => {
    pdf.addPage('a3', 'landscape'); D.pn++; ink(); pdf.setLineWidth(0.18);
    pdf.line(17.6, 5, 402.4, 5); pdf.line(17.6, 22.1, 402.4, 22.1); pdf.line(43.4, 4.85, 43.4, 22); pdf.line(87.1, 4.85, 87.1, 22);
    if (mark) pdf.addImage(mark, 'PNG', 20.7, 5.4, 16.65, 16.2, 'mark', 'SLOW');
    const h = (hd || (c && c.client && clients[c.client] ? clients[c.client].name : 'Proposta')).toUpperCase();
    fit(h, 11.5, 35, true); pdf.text(h, 49.6, 15.3);
    if (title) { fit(title, 15, 300); pdf.text(title, 95.4, 15.2); }
  };
  D.foot = () => {
    ink(); pdf.setLineWidth(0.18); pdf.line(16.4, 274.9, 405, 274.9); pdf.line(16.4, 292, 405, 292);
    pdf.setTextColor(...PROP_RED);
    fit(PROP_NOTE[0], 8, 354); pdf.text(PROP_NOTE[0], 17.3, 279.4);
    font(6.4); pdf.setFontSize(Math.min(6.4, ...PROP_NOTE.slice(1).map(t => 6.4 * 354 / pdf.getTextWidth(t))));
    PROP_NOTE.slice(1).forEach((t, i) => pdf.text(t, 17.3, 284 + i * 2.8));
    pdf.setFillColor(...PROP_INK); pdf.rect(375.6, 275.8, 29.4, 15.5, 'F');
    pdf.setTextColor(255, 255, 255); font(19, true); pdf.text(String(D.pn), 390.3, 286.6, { align: 'center' });
  };
  // un render più grande possibile nel suo riquadro; con num, i numeri delle superfici che si vedono (una volta sola se vicini)
  D.view = (c, num, v, X0, Y0, BW, BH, R, F) => {
    const iw = v.iw || (v.im ? v.im.naturalWidth : 2600), ih = v.ih || (v.im ? v.im.naturalHeight : 2440), k = Math.min(BW / iw, BH / ih);
    const g = { dw: iw * k, dh: ih * k }; g.dx = X0 + (BW - g.dw) / 2; g.dy = Y0 + (BH - g.dh) / 2;
    pdf.addImage(v.img, 'JPEG', g.dx, g.dy, g.dw, g.dh, `v${D.pn}_${X0}`, 'NONE');
    const put = [];
    if (num) (v.marks || []).forEach(m => {
      const n = num.get(c.slots[m.s]), x = g.dx + m.x * g.dw, y = g.dy + m.y * g.dh;
      if (!n || x < g.dx || x > g.dx + g.dw || y < g.dy || y > g.dy + g.dh || put.some(p => p.n === n && Math.hypot(p.x - x, p.y - y) < g.dw / 5)) return;
      put.push({ n, x, y });
      pdf.setFillColor(255, 255, 255); pdf.setDrawColor(110, 110, 110); pdf.setLineWidth(0.15); pdf.circle(x, y, R, 'FD');
      ink(); font(F, true); pdf.text(String(n), x, y + F * 0.122, { align: 'center' });
    });
    return g;
  };
  // quote in rosso come nelle piante: linea, trattini alle estremità, misura in cm; linee di richiamo sottili
  const cm = D.cm = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' CM';
  const red = D.red = w => { pdf.setDrawColor(...RED); pdf.setTextColor(...RED); pdf.setLineWidth(w); };
  const label = D.label = (t, len, fs) => { font(fs); const tw = pdf.getTextWidth(t); if (tw + 2 > len) pdf.setFontSize(fs * Math.max(0.55, (len - 2) / tw)); return pdf.getTextWidth(t); };
  D.dimH = (x1, x2, y, v) => { if (Math.abs(x2 - x1) < 1) return; red(0.25); pdf.line(x1, y, x2, y); pdf.line(x1, y - 1.4, x1, y + 1.4); pdf.line(x2, y - 1.4, x2, y + 1.4); label(cm(v), Math.abs(x2 - x1), 9); pdf.text(cm(v), (x1 + x2) / 2, y - 1.3, { align: 'center' }); };
  D.dimV = (x, y1, y2, v) => { if (Math.abs(y2 - y1) < 1) return; red(0.25); pdf.line(x, y1, x, y2); pdf.line(x - 1.4, y1, x + 1.4, y1); pdf.line(x - 1.4, y2, x + 1.4, y2); const tw = label(cm(v), Math.abs(y2 - y1), 9); pdf.text(cm(v), x - 1.3, (y1 + y2) / 2 + tw / 2, { angle: 90 }); };
  D.ext = (x1, y1, x2, y2) => { pdf.setDrawColor(236, 160, 160); pdf.setLineWidth(0.12); pdf.line(x1, y1, x2, y2); };
  return lux ? lux(D) : D;
}
/* le pagine di ogni box: il render con i prodotti numerati; con full anche le viste, la pianta e la vista frontale con le misure */
function propBoxPages(D, list, shots, full = true) {
  const { pdf, font, ink, view, cm, dimH, dimV, ext } = D;
  // punto del box (x lungo la parete di fondo, h in altezza, z verso il davanti, in cm) nella pagina: le viste senza prospettiva
  // sono affini, bastano i quattro punti ritrovati nell'immagine
  const at = (c, g, pv, x, h, z) => { const b = boxOf(c), { o, x: X, y: Y, z: Z } = pv;
    return [g.dx + (o.x + (X.x - o.x) * x / b.L + (Y.x - o.x) * h / b.H + (Z.x - o.x) * z / b.P) * g.dw, g.dy + (o.y + (X.y - o.y) * x / b.L + (Y.y - o.y) * h / b.H + (Z.y - o.y) * z / b.P) * g.dh]; };
  const info = rows => { let y = 52; rows.forEach(([k, v]) => { ink(); font(10, true); pdf.text(k, 322, y); font(10); pdf.text(v, 322, y + 4.6); y += 13; }); };
  const DA = [50, 50, 250, 196];   // spazio del disegno con le quote (x, y, larghezza, altezza)
  list.forEach((c, j) => {
    const shot = shots[j], keys = propProducts(c), num = new Map(keys.map((k, i) => [k, i + 1])), b = boxOf(c), l = boxHas(c, 2), r = boxHas(c, 3), T = BOX_T;
    const { ser, title } = propBoxTitle(c, keys);
    const z0 = boxZones(c, 0) ? boxBands(c, 0, b.L) : null;
    // muro di fondo più largo della posa: una quota in più, più fuori (da xa a xb, senza lo spessore delle pareti laterali)
    const wx = boxWallX(c, b), mw = b.LW > b.L + 0.05 && !(l && r), xa = l ? 0 : wx[0], xb = r ? b.L : wx[1];
    const wide = mw ? [['LARGHEZZA POSA', cm(b.L)], ['LARGHEZZA MURO', cm(b.LW)]] : [['LARGHEZZA', cm(b.L)]];
    // 1) il box e i prodotti numerati, come nei progetti
    D.head(title, c);
    view(c, num, shot[0], 14.6, 34.4, 245, 229.6, 2.6, 9);
    const X = 273.8; font(13.5, true); const tl = pdf.splitTextToSize(title, 128);
    ink(); pdf.text(tl, X, 96.7); const ty = 96.7 + (tl.length - 1) * 5.6;
    pdf.setLineWidth(0.35); pdf.line(X, ty + 3.2, 383, ty + 3.2);
    font(10); pdf.text('PRODOTTI:', X, ty + 13.4, { charSpace: 0.25 });
    const bare = t => t.toUpperCase().replace(/[^A-Z0-9]+/g, ''), sole = ser.length === 1 && bare(title).includes(bare(ser[0]));   // la serie si scrive se non è già nel titolo
    let y = ty + 24.8;
    keys.forEach((key, i) => {
      const s = SAMPLE[key], code = (s.k || []).join('/'), rest = [sole ? '' : s.s, s.c, propFin(s), s.z].filter(Boolean).join(' ').toUpperCase();
      font(10); pdf.text(`${i + 1}.`, X, y, { charSpace: 0.2 });
      let x = X + 7.2;
      if (code) { font(10, true); pdf.text(code + '_', x, y, { charSpace: 0.2 }); x += pdf.getTextWidth(code + '_') + 0.2 * (code.length + 1) + 1.6; }
      font(10); const ls = pdf.splitTextToSize(rest, 402 - x - rest.length * 0.2);
      ls.forEach((ln, li) => { pdf.text(ln, li ? X + 7.2 : x, y, { charSpace: 0.2 }); y += 5.08; });
    });
    D.foot();
    if (!full) return;
    // 2) le altre angolazioni, grandi una accanto all'altra
    D.head(title + ' - VISTE', c);
    view(c, num, shot[1], 14.6, 34.4, 192, 229.6, 2.6, 9); view(c, num, shot[2], 212.6, 34.4, 192, 229.6, 2.6, 9);
    D.foot();
    // 3) dall'alto con le misure: larghezza (e fasce) dietro, pareti laterali ai lati
    D.head(title + ' - PIANTA', c);
    let g = view(c, null, shot[3], ...DA), pv = shot[3].probes;
    const P = (x, z) => at(c, g, pv, x, 0, z), top = g.dy - 3;
    if (z0) z0.forEach(p => dimH(P(p.x, 0)[0], P(p.x + p.w, 0)[0], top, p.w));
    dimH(P(0, 0)[0], P(b.L, 0)[0], z0 ? top - 8 : top, b.L);
    [0, b.L].concat(z0 ? z0.map(p => p.x) : []).forEach(x => { const [px, py] = P(x, -T); ext(px, py, px, z0 ? top - 8 : top); });
    if (mw) { const yw = z0 ? top - 16 : top - 8; dimH(P(xa, 0)[0], P(xb, 0)[0], yw, b.LW); [xa, xb].forEach(x => { const [px, py] = P(x, -T); ext(px, py, px, yw); }); }
    const side = (wall, x, len, xo, dir) => {   // una parete laterale: le sue fasce vicino al disegno, la lunghezza più fuori
      const zs = boxZones(c, wall) ? boxBands(c, wall, len) : null, line = xo + dir * (zs ? 8 : 0);
      if (zs) zs.forEach(p => { const a = wall === 2 ? len - p.x - p.w : p.x; dimV(xo, P(x, a)[1], P(x, a + p.w)[1], p.w); });
      dimV(line, P(x, 0)[1], P(x, len)[1], len);
      [0, len].forEach(zz => { const [px, py] = P(x + (wall === 2 ? -T : wall === 3 ? T : 0), zz); ext(px, py, line, py); });
    };
    if (l) side(2, 0, b.P2, g.dx - 3, -1); else if (boxHas(c, 1)) side(1, 0, b.P, g.dx - 3, -1);   // 1 = il pavimento (senza fasce)
    if (r) side(3, b.L, b.P3, g.dx + g.dw + 7, 1); else if (l && boxHas(c, 1) && b.P !== b.P2) side(1, b.L, b.P, g.dx + g.dw + 7, 1);
    info([...wide, ...(boxHas(c, 1) ? [['PAVIMENTO', `${cm(b.L)} × ${cm(b.P)}`]] : []), ...(l ? [['PARETE SINISTRA', 'P ' + cm(b.P2)]] : []),
      ...(r ? [['PARETE DESTRA', 'P ' + cm(b.P3)]] : []), ['ALTEZZA POSA', 'H ' + cm(b.H)], ['ALTEZZA MURI', 'H ' + cm(b.H + BOX_BAND)]]);
    D.foot();
    // 4) di fronte con le misure: larghezza e fasce sotto, altezza della posa e dei muri a sinistra
    D.head(title + ' - VISTA FRONTALE', c);
    g = view(c, null, shot[4], ...DA); pv = shot[4].probes;
    const F = (x, h) => at(c, g, pv, x, h, 0), bot = g.dy + g.dh + 6, [, yf] = F(0, 0);
    if (z0) z0.forEach(p => dimH(F(p.x, 0)[0], F(p.x + p.w, 0)[0], bot, p.w));
    dimH(F(0, 0)[0], F(b.L, 0)[0], z0 ? bot + 8 : bot, b.L);
    [0, b.L].concat(z0 ? z0.map(p => p.x) : []).forEach(x => ext(F(x, 0)[0], yf, F(x, 0)[0], z0 ? bot + 8 : bot));
    if (mw) { const yw = z0 ? bot + 16 : bot + 8; dimH(F(xa, 0)[0], F(xb, 0)[0], yw, b.LW); [xa, xb].forEach(x => ext(F(x, 0)[0], yf, F(x, 0)[0], yw)); }
    const xl = g.dx - 3;
    dimV(xl, yf, F(0, b.H)[1], b.H); dimV(xl - 8, yf, F(0, b.H + BOX_BAND)[1], b.H + BOX_BAND);
    [b.H, b.H + BOX_BAND].forEach(h => { const [px, py] = F(l ? -T : mw && h > b.H ? xa : 0, h); ext(px, py, xl - 8, py); });
    info([...wide, ...(z0 ? [['FASCE DELLA PARETE', z0.map(p => String(Math.round(p.w * 10) / 10).replace('.', ',')).join(' + ') + ' CM']] : []),
      ['ALTEZZA POSA', 'H ' + cm(b.H)], ['ALTEZZA MURI', 'H ' + cm(b.H + BOX_BAND)]]);
    D.foot();
  });
}
async function exportProposta(list) {
  list = propBoxes(list);
  if (!list.length) return toast('Nel box non ci sono ancora materiali');
  const wait = document.createElement('div'); wait.className = 'sch-wait'; wait.textContent = 'Preparo la proposta…'; document.body.appendChild(wait);
  try {
    await loadPdfLibs();
    const [logo, mark] = await propMarks();
    const shots = await propBoxShots(list, wait, true);
    wait.textContent = 'Creo il PDF…';
    const cls = [...new Set(list.map(c => c.client).filter(id => id && clients[id]))], cl = cls.length === 1 ? clients[cls[0]] : null;
    const name0 = cl ? cl.name : list.length === 1 ? list[0].name : 'Box in posa';
    const D = propDoc(logo, mark, name0.toUpperCase(), cl ? cl.name : null);
    propBoxPages(D, list, shots, true);
    wait.remove();
    return schDeliver(D.pdf, `${D.ymd}_${name0.replace(/[^\w]+/g, '') || 'Box'}_Proposta.pdf`, 'La proposta è pronta');
  } catch (e) { console.error(e); wait.remove(); say('Non riesco a creare la proposta (serve internet per il motore 3D e il PDF). Riprova.'); }
}
