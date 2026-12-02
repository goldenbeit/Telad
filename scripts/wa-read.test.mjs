// Tests for lib/wa-read.js (the WhatsApp export reader). Run: node scripts/wa-read.test.mjs
// Made-up samples in the shapes the iPhone and Android exports use. Phone numbers here are fake.
import assert from 'node:assert/strict';
import { parseChat, buildPlots, extract, money, toRow } from '../lib/wa-read.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('money', () => {
  assert.equal(money('مليون 670'), 1670000); assert.equal(money('2 مليون و 200 الف'), 2200000); assert.equal(money('٢.٥ مليون'), 2500000);
  assert.equal(money('820 الف'), 820000); assert.equal(money('1400'), 1400000); assert.equal(money('1.875.000'), 1875000); assert.equal(money('٢٥٠٠٠٠٠'), 2500000);
  assert.equal(money('بمليون و300'), 1300000); assert.equal(money('3مليون'), 3000000); assert.equal(money('920,000'), 920000);
});

const EX1 = 'قاديسيه\nمساحه ٢٠٩ م\nقطعه رقم ٨  مجاوره ٤حي ١٢\nبلوك ١٢٤٢٨\n\n استكمال ٢٥٠٠٠\nثلاث اقساط سنويا  ٨٠٠٠٠\nشرقي بحري مميز\nالمالك\nالمطلوب \n٨٠٠٠٠٠\nرقم المالك \n٠١٠٠٠٠٠٠٠٠١\nا يمنى';
const EX2 = 'قطعه 209 \nفي الحي 12 \nمجاوره 4 \nقطعة رقم 22 \nبلوك رقم 12426\nاصل المساحه 200\nفي ضهر الرئيسي أمامها جاردن \nاستكمال ٢٥ الف \n٣ اقساط القسط الواحد 80 الف جنيه\n820 الف \n+20 11 00000002\nمالك \nد غاده';

t('example 1 (from the brief)', () => {
  const f = extract(EX1);
  assert.deepEqual([f.zone, f.district, f.nb, f.block, f.plot, f.area_final, f.paid, f.comp, f.inst_v, f.inst_n, f.party, f.seller ?? f.phones[0], f.sig],
    ['القادسية', 12, 4, '12428', '8', 209, 800000, 25000, 80000, 3, 'مالك', '01000000001', 'ا يمني']);
});
t('example 2 (from the brief)', () => {
  const f = extract(EX2);
  assert.deepEqual([f.zone, f.district, f.nb, f.block, f.plot, f.area_final, f.area_orig, f.paid, f.comp, f.inst_v, f.inst_n, f.phones[0], f.sig],
    ['القادسية', 12, 4, '12426', '22', 209, 200, 820000, 25000, 80000, 3, '01100000002', 'د غاده']);
});

t('iPhone export with media: captioned photo + album photo', () => {
  const chat = `[11/23/26, 2:42:25 PM] +20 11 00000003: <attached: 00000010-PHOTO-2026-11-23-14-42-25.jpg>\n${EX1}\n[11/23/26, 2:42:26 PM] +20 11 00000003: <attached: 00000011-PHOTO-2026-11-23-14-42-26.jpg>`;
  const { plots, loose } = buildPlots(parseChat(chat));
  assert.equal(plots.length, 1); assert.equal(loose.length, 0);
  assert.deepEqual(plots[0].imgs, ['00000010-PHOTO-2026-11-23-14-42-25.jpg', '00000011-PHOTO-2026-11-23-14-42-26.jpg']);
  assert.equal(plots[0].senderPhone, '01100000003'); assert.equal(plots[0].at.getDate(), 23);
});

t('Android Arabic export: photos as separate messages, two plots in a row, another sender in between', () => {
  const chat = [
    '‏23‏/11‏/2026، 9:11 م - Ghada: ‏IMG-20261123-WA0001.jpg (ملف مرفق)', EX2,
    '23/11/2026, 9:11 م - Ghada: IMG-20261123-WA0002.jpg (ملف مرفق)',
    '23/11/2026, 9:12 م - Other: تمام',
    '23/11/2026, 9:14 م - Ghada: ' + EX1.replace('١٢٤٢٨', '١٢٤٢٩'),
    '23/11/2026, 9:14 م - Ghada: IMG-20261123-WA0003.jpg (ملف مرفق)',
    '23/11/2026, 9:15 م - Other: IMG-20261123-WA0004.jpg (ملف مرفق)',
  ].join('\n');
  const msgs = parseChat(chat); const { plots, loose } = buildPlots(msgs);
  assert.equal(plots.length, 2);
  assert.deepEqual(plots[0].imgs, ['IMG-20261123-WA0001.jpg', 'IMG-20261123-WA0002.jpg']);
  assert.deepEqual(plots[1].imgs, ['IMG-20261123-WA0003.jpg']);
  assert.deepEqual(loose.map((x) => x.file), ['IMG-20261123-WA0004.jpg']);
  assert.equal(msgs[0].at.getHours(), 21);
});

t('system lines and deleted messages are skipped; a lone price message finishes the plot before it', () => {
  const chat = ['[12/1/26, 9:38:04 PM] A: This message was deleted', '[12/1/26, 9:42:24 PM] A: [Forwarded] <image omitted> 209 الحي 12 مجاوره 4 مميزه\nاستكمال 6500\n3 اقساط كل قسط 60555',
    '[12/1/26, 9:43:06 PM] A: مطلوب 950.000\n01000000005'].join('\n');
  const { plots } = buildPlots(parseChat(chat));
  assert.equal(plots.length, 1); assert.equal(plots[0].f.paid, 950000); assert.equal(plots[0].f.seller, '01000000005'); assert.equal(plots[0].omitted, 1);
  const r = toRow(plots[0]); assert.equal(r.price, 950000 + 6500 + 60555 * 3); assert.ok(r.src_ref.startsWith('wa:'));
});

t('day/month order is detected', () => {
  const us = parseChat('[11/23/26, 1:00:00 PM] A: x 1\n[11/24/26, 1:00:00 PM] A: x 2');
  assert.equal(us[0].at.getMonth(), 10); assert.equal(us[0].at.getDate(), 23);
  const eu = parseChat('23/11/2026, 13:00 - A: x 1');
  assert.equal(eu[0].at.getMonth(), 10);
});
console.log(n + ' passed');
