// 南投縣主題式教學設計教案格式 — Food for Ankita's Diwali Party（五年甲班，115.12.28）
// 115.12.11 起公版 Word 改用 fill_form.py 直接填縣府原檔；這支程式保留備用。
// 用法：DP_DESIGNER=<中師姓名> node make_nantou.js <輸出.docx>   （要先 npm i -g docx，或設 NODE_PATH=$(npm root -g)）
// 內容都在 nantou_content.json；改完跑 python3 check_indicators.py --fetch <輸出.docx> 核對指標原文。
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, ShadingType, VerticalAlign, VerticalMergeType, Footer, PageNumber, TableLayoutType, HeightRule,
} = require('docx');

// 字型名稱寫中文「標楷體」：Windows、Mac、iPad 的 Word 都認得；寫 DFKai-SB 只有 Windows 認得（115.12.4 管理者要求全文標楷體）
const FONT = { ascii: '標楷體', hAnsi: '標楷體', eastAsia: '標楷體', cs: '標楷體' };
const W = 10206;                       // A4 寬 11906 − 左右邊界 850×2
const LABEL = 'EEECE1', BAND = 'D9D9D9';

// ---------- 小工具 ----------
// 文字裡用 **…** 標粗體
function runs(text, o = {}) {
  const out = [];
  String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean).forEach(seg => {
    const b = /^\*\*.*\*\*$/.test(seg);
    out.push(new TextRun({ text: b ? seg.slice(2, -2) : seg, bold: b || !!o.bold, size: o.size || 21, font: FONT }));
  });
  return out;
}
function P(text, o = {}) {
  return new Paragraph({
    children: runs(text, o),
    alignment: o.align || AlignmentType.LEFT,
    spacing: { before: o.before || 0, after: o.after === undefined ? 30 : o.after, line: o.line || 280 },
    indent: o.indent ? { left: o.indent, hanging: o.hanging || 0 } : undefined,
    keepNext: !!o.keepNext,
  });
}
const H1 = t => P(t, { bold: true, size: 36, align: AlignmentType.CENTER, after: 120, line: 400 });
const H2 = t => P(t, { bold: true, size: 28, before: 200, after: 100, line: 360, keepNext: true });
const H3 = t => P(t, { bold: true, size: 24, before: 120, after: 60, line: 340, keepNext: true });
const Body = t => P(t, { size: 24, after: 100, line: 360, align: AlignmentType.BOTH });
const Item = (n, t) => P(`${n}　${t}`, { size: 24, after: 80, line: 360, indent: 480, hanging: 480, align: AlignmentType.BOTH });

const thin = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const thick = { style: BorderStyle.SINGLE, size: 12, color: '000000' };
const tableBorders = { top: thick, bottom: thick, left: thick, right: thick, insideHorizontal: thin, insideVertical: thin };

// cell(內容, 寬度, 選項)；內容可以是字串、字串陣列或 Paragraph 陣列
function cell(content, width, o = {}) {
  let kids;
  const mk = t => (t instanceof Paragraph ? t : P(t, { bold: o.bold, align: o.center ? AlignmentType.CENTER : AlignmentType.LEFT, size: o.size, keepNext: o.keepNext }));
  if (Array.isArray(content)) kids = content.map(mk); else kids = [mk(content)];
  return new TableCell({
    children: kids,
    width: { size: width, type: WidthType.DXA },
    columnSpan: o.span || 1,
    verticalMerge: o.vm === 'start' ? VerticalMergeType.RESTART : o.vm === 'cont' ? VerticalMergeType.CONTINUE : undefined,
    verticalAlign: o.top ? VerticalAlign.TOP : VerticalAlign.CENTER,
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
  });
}
const lab = (t, w, o = {}) => cell(t, w, Object.assign({ bold: true, center: true, fill: LABEL }, o));
const band = (t, w, span) => cell(t, w, { bold: true, center: true, fill: BAND, span, keepNext: true });
function table(grid, rows, cantAll) {
  return new Table({
    width: { size: grid.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: grid, layout: TableLayoutType.FIXED, alignment: AlignmentType.CENTER, borders: tableBorders,
    rows: rows.map(r => (r instanceof TableRow ? r : new TableRow({ children: r, cantSplit: !!(cantAll || r.cant) }))),
  });
}
const sum = (g, a, b) => g.slice(a, b + 1).reduce((x, y) => x + y, 0);

// ---------- 內容 ----------
const D = JSON.parse(fs.readFileSync(__dirname + '/nantou_content.json', 'utf8'));
// 公開倉庫不放老師姓名：產生正式檔時用環境變數帶入，例如 DP_DESIGNER=王小明 node make_nantou.js out.docx
if (process.env.DP_DESIGNER) { D.designer[0] = process.env.DP_DESIGNER; D.designerPlain = process.env.DP_DESIGNER; }

// 一（二）課程架構表
const gA = [1500, 1500, 4706, 2500];
const tblArch = table(gA, [
  [band('時間', gA[0]), band('階段', gA[1]), band('活動', gA[2]), band('使用的工具', gA[3])],
  ...D.arch.map(r => [cell(r[0], gA[0], { center: true }), cell(r[1], gA[1], { center: true }), cell(r[2], gA[2]), cell(r[3], gA[3])]),
], true);

// 二、主題說明表（七欄，比例同公版）
const g1 = [863, 818, 357, 1220, 2648, 1756, 2544];
const t1 = table(g1, [
  [lab('課程類別', sum(g1, 0, 1), { span: 2 }), cell(D.t1.category, sum(g1, 2, 4), { span: 3 }), lab('設計者', g1[5]), cell(D.designer, g1[6])],
  [lab('實施年級', sum(g1, 0, 1), { span: 2 }), cell(D.t1.grade, sum(g1, 2, 4), { span: 3 }), lab('總節數', g1[5]), cell(D.t1.periods, g1[6])],
  [lab('主題名稱', sum(g1, 0, 1), { span: 2 }), cell(D.t1.theme, sum(g1, 2, 6), { span: 5 })],
  [band('設計依據', W, 7)],
  [lab(['核心', '素養'], g1[0], { vm: 'start' }), lab('總綱', sum(g1, 1, 2), { span: 2 }), cell(D.general, sum(g1, 3, 6), { span: 4 })],
  [lab('', g1[0], { vm: 'cont' }), lab('領綱', sum(g1, 1, 2), { span: 2 }), cell(D.domain, sum(g1, 3, 6), { span: 4 })],
  [lab('與其他領域/科目的連結', sum(g1, 0, 2), { span: 3 }), cell(D.links, sum(g1, 3, 6), { span: 4 })],
  [lab(['議題', '融入'], g1[0], { vm: 'start' }), lab('實質內涵', sum(g1, 1, 2), { span: 2 }), cell(D.issues, sum(g1, 3, 6), { span: 4 })],
  [lab('', g1[0], { vm: 'cont' }), lab(['所融入', '之單元'], sum(g1, 1, 2), { span: 2 }), cell(D.t1.issueUnit, sum(g1, 3, 6), { span: 4 })],
  [lab('教材來源', sum(g1, 0, 2), { span: 3 }), cell(D.materials, sum(g1, 3, 6), { span: 4 })],
  [lab('教學設備/資源', sum(g1, 0, 2), { span: 3 }), cell(D.equipment, sum(g1, 3, 6), { span: 4 })],
  [band('各單元與學習目標', W, 7)],
  [lab('單元名稱', sum(g1, 0, 2), { span: 3 }), lab('學習重點', sum(g1, 3, 5), { span: 3 }), lab('學習目標', g1[6])],
  [cell(D.t1.unit, sum(g1, 0, 2), { span: 3, vm: 'start', center: true }), lab(['學習', '表現'], g1[3]), cell(D.performance, sum(g1, 4, 5), { span: 2 }), cell(D.goalsShort, g1[6], { vm: 'start', top: true })],
  [cell('', sum(g1, 0, 2), { span: 3, vm: 'cont' }), lab(['學習', '內容'], g1[3]), cell(D.content, sum(g1, 4, 5), { span: 2 }), cell('', g1[6], { vm: 'cont' })],
]);

// 二、教學單元設計表（十一欄，合併方式同公版）
const g2 = [700, 560, 420, 3200, 300, 300, 560, 340, 200, 460, 3166];
const full = t => [band(t, W, 11)];
const actRows = [];
D.activities.forEach(a => {
  if (a.phase) { actRows.push([cell(a.phase, W, { span: 11, bold: true, fill: 'F2F2F2', keepNext: true })]); return; }
  const kids = [P(a.title, { bold: true, after: 60 })].concat(a.lines.map(l => P(l.replace(/^(中師|外師|學生)：/, '**$1：**'), { indent: 660, hanging: 660 })));
  const row = [cell(kids, sum(g2, 0, 6), { span: 7, top: true }), cell(a.time, sum(g2, 7, 9), { span: 3, center: true }), cell(a.assess, g2[10], { top: true })];
  row.cant = true; actRows.push(row);
});
const t2 = table(g2, [
  [lab('主題', sum(g2, 0, 1), { span: 2 }), cell(D.t2.theme, sum(g2, 2, 4), { span: 3 }), lab('設計者', sum(g2, 5, 8), { span: 4 }), cell(D.designer, sum(g2, 9, 10), { span: 2 })],
  [lab('實施年級', sum(g2, 0, 1), { span: 2 }), cell(D.t1.grade, sum(g2, 2, 4), { span: 3 }), lab('總節數', sum(g2, 5, 8), { span: 4 }), cell(D.t2.periods, sum(g2, 9, 10), { span: 2 })],
  [lab('單元名稱', sum(g2, 0, 1), { span: 2 }), cell(D.t2.unit, sum(g2, 2, 10), { span: 9 })],
  full('設計依據'),
  [lab(['學習', '重點'], g2[0], { vm: 'start' }), lab(['學習', '表現'], sum(g2, 1, 2), { span: 2 }), cell(D.performance, sum(g2, 3, 5), { span: 3, top: true }),
    lab(['核心', '素養'], sum(g2, 6, 7), { span: 2, vm: 'start' }), cell(D.domainWithNote, sum(g2, 8, 10), { span: 3, vm: 'start', top: true })],
  [lab('', g2[0], { vm: 'cont' }), lab(['學習', '內容'], sum(g2, 1, 2), { span: 2 }), cell(D.content, sum(g2, 3, 5), { span: 3, top: true }),
    lab('', sum(g2, 6, 7), { span: 2, vm: 'cont' }), cell('', sum(g2, 8, 10), { span: 3, vm: 'cont' })],
  [lab(['議題', '融入'], g2[0], { vm: 'start' }), lab(['學習', '主題'], sum(g2, 1, 2), { span: 2 }), cell(D.issueThemes, sum(g2, 3, 10), { span: 8 })],
  [lab('', g2[0], { vm: 'cont' }), lab(['實質', '內涵'], sum(g2, 1, 2), { span: 2 }), cell(D.issueItems, sum(g2, 3, 10), { span: 8 })],
  [lab('與其他領域/科目的連結', sum(g2, 0, 2), { span: 3 }), cell(D.links, sum(g2, 3, 10), { span: 8 })],
  [lab('教材來源', sum(g2, 0, 2), { span: 3 }), cell(D.materials, sum(g2, 3, 10), { span: 8 })],
  [lab('教學設備/資源', sum(g2, 0, 2), { span: 3 }), cell(D.equipment, sum(g2, 3, 10), { span: 8 })],
  [lab('學生經驗分析', sum(g2, 0, 2), { span: 3 }), cell(D.students, sum(g2, 3, 10), { span: 8 })],
  full('學習目標'),
  [cell(D.goals, W, { span: 11 })],
  full('教學活動設計'),
  [lab('教學活動內容及實施方式', sum(g2, 0, 6), { span: 7, keepNext: true }), lab('時間', sum(g2, 7, 9), { span: 3, keepNext: true }), lab('評量方式', g2[10], { keepNext: true })],
  ...actRows,
  [cell(D.notes, W, { span: 11 })],
  Object.assign([cell([P('參考資料：', { bold: true })].concat(D.refs.map(r => P(r, { indent: 360, hanging: 360 }))), W, { span: 11 })], { cant: true }),
  [lab('學生回饋', sum(g2, 0, 3), { span: 4, keepNext: true }), lab('教師省思', sum(g2, 4, 10), { span: 7, keepNext: true })],
  new TableRow({ height: { value: 1700, rule: HeightRule.ATLEAST }, children: [cell(D.afterClass, sum(g2, 0, 3), { span: 4, top: true }), cell(D.afterClass, sum(g2, 4, 10), { span: 7, top: true })] }),
]);

// 評分表格
const gR = [1100, 2500, 2500, 2500, 1606];
const tR = table(gR, [
  [band('評分項目', gR[0]), band('做到（3 分）', gR[1]), band('大致做到（2 分）', gR[2]), band('還需要協助（1 分）', gR[3]), band('在哪裡看', gR[4])],
  ...D.rubric.map(r => [lab(r[0], gR[0]), cell(r[1], gR[1]), cell(r[2], gR[2]), cell(r[3], gR[3]), cell(r[4], gR[4])]),
], true);

// 附錄：觀課表對照
const gO = [3300, 6906];
const tO1 = table(gO, [[band('指標', gO[0]), band('這節課看得到的事', gO[1])], ...D.obs1.map(r => [cell(r[0], gO[0], { bold: true }), cell(r[1], gO[1])])], true);
const tO2 = table(gO, [[band('項目', gO[0]), band('這節課的對應', gO[1])], ...D.obs2.map(r => [cell(r[0], gO[0], { bold: true }), cell(r[1], gO[1])])], true);

const gap = () => P('', { after: 0, line: 240 });
const children = [
  H1('南 投 縣 主 題 式 教 學 設 計 教 案 格 式'),
  P(D.subtitle, { size: 24, align: AlignmentType.CENTER, after: 160, line: 340 }),
  H2('一、課程設計原則與教學理念說明（素養教材編寫原則＋課程架構＋課程目標）'),
  H3('（一）素養教材編寫原則'),
  Body(D.principlesLead),
  ...D.principles.map((t, i) => Item(`${i + 1}.`, t)),
  H3('（二）課程架構'),
  Body(D.archLead),
  tblArch,
  H3('（三）課程目標'),
  ...D.goalsLong.map((t, i) => Item(`${i + 1}.`, t)),
  H2('二、主題說明'),
  t1,
  new Paragraph({ children: [], pageBreakBefore: true, spacing: { after: 0, line: 20 } }),
  H1('教 學 單 元 設 計'),
  H2('一、教學設計理念'),
  ...D.rationale.map(Body),
  H2('二、教學單元設計'),
  t2,
  P('註：本表單參考國教院研究計畫團隊原設計教案格式。', { size: 20, before: 60 }),
  H2('教學單元：Food for Ankita\'s Diwali Party'),
  H3('評分表格'),
  tR,
  H3('使用說明'),
  ...D.rubricNotes.map(t => P(t, { size: 24, after: 80, line: 360, align: AlignmentType.BOTH })),
  H2('附錄一　觀課焦點與議課'),
  H3('請觀課師長看的三個地方'),
  ...D.watch.map((t, i) => Item(`${i + 1}.`, t)),
  H3('議課時想請教的問題'),
  ...D.questions.map((t, i) => Item(`${i + 1}.`, t)),
  H2('附錄二　觀課表對照'),
  P('對照學校「觀課紀錄表」的指標，這節課看得到的事如下。', { size: 24, after: 100, line: 360, keepNext: true }),
  tO1,
  gap(),
  P('對照數位學習觀課表的四學：', { size: 24, after: 100, line: 360, keepNext: true }),
  tO2,
];

const doc = new Document({
  creator: D.designerPlain, title: '南投縣主題式教學設計教案：Food for Ankita\'s Diwali Party',
  styles: { default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { line: 300 } } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850, header: 400, footer: 400 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, font: FONT })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(process.argv[2], buf); console.log('written', process.argv[2], buf.length); });
