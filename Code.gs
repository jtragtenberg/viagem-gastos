// Google Apps Script backend for Maré Comum.
// Deploy as Web app: Execute as you, access Anyone.
const SPREADSHEET_ID = '1KAInZQDI0LeGeUddNM0GLVfG4ZamvPDDcdYZNZeon8Q';
const SHEET_NAME = 'Viagem';
const HEADERS = ['id','date','description','amount','payer','participants','createdAt','split'];
const PEOPLE = ['João','Laís','Eva','Ariel','Pri','Neusa'];
const SPLIT_KEYS = ['percentages','days','values'];
// O site só envia gastos novos se a API informar versão >= 2 (guarda a divisão), edições se >= 3,
// exclusões se >= 4, pagamentos do aluguel se >= 5 e Pix se >= 6.
const API_VERSION = 6;
// Os Pix ficam em outra planilha, privada, porque a de gastos abre para qualquer pessoa com o link.
const PIX_FILE = 'Pix do grupo - Réveillon 2027 (privado)';
const SITE_URL = 'https://jtragtenberg.github.io/viagem-gastos/';
const SEEDS = [
  ['reveillon-2027-bode','2026-12-24','Bode',70,'João','João|Laís|Eva|Ariel|Pri|Neusa'],
  ['reveillon-2027-feira-principal','2026-12-24','Feira principal',154,'João','João|Laís|Eva|Ariel|Pri|Neusa'],
  ['reveillon-2027-laranja','2026-12-24','Laranja',15,'João','João|Laís|Eva|Ariel|Pri|Neusa']
];

// Chamar sempre dentro de withLock_, pois pode criar a aba e o cabeçalho.
function sheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    SEEDS.forEach(r => sh.appendRow(toRow_({
      id: r[0], date: r[1], description: r[2], amount: r[3], payer: r[4], participants: r[5].split('|')
    })));
  } else if (sh.getLastColumn() < HEADERS.length) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  return sh;
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
// O apóstrofo faz o Sheets guardar como texto: não converte datas nem executa fórmulas.
function text_(value) { return "'" + String(value); }
// A coluna split guarda a divisão e, no aluguel, quem já pagou: {"days":{...},"paid":{"Eva":500}}
function toRow_(x, paid) {
  const key = SPLIT_KEYS.find(k => x[k]), extra = {};
  if (key) extra[key] = x[key];
  if (paid && Object.keys(paid).length) extra.paid = paid;
  return [
    text_(x.id), text_(x.date), text_(x.description), Number(x.amount), text_(x.payer),
    text_((x.participants || []).join('|')), text_(new Date().toISOString()),
    Object.keys(extra).length ? text_(JSON.stringify(extra)) : ''
  ];
}
function date_(value, tz) {
  return value instanceof Date ? Utilities.formatDate(value, tz, 'yyyy-MM-dd') : String(value);
}
function split_(value) {
  try { return value ? JSON.parse(value) : {}; } catch (err) { return {}; }
}
function rows_(sh) {
  const tz = sh.getParent().getSpreadsheetTimeZone();
  return sh.getDataRange().getValues().slice(1).filter(r => r[0]).map(r => ({
    id: String(r[0]), date: date_(r[1], tz), description: String(r[2]),
    amount: Number(r[3]), payer: String(r[4]),
    participants: String(r[5] || '').split('|').filter(Boolean), createdAt: String(r[6] || ''),
    ...split_(r[7])
  }));
}
function invalid_(x) {
  if (!x.id || !x.date || !x.description || !x.payer) return 'missing_fields';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return 'invalid_date';
  if (!(Number(x.amount) > 0) || !isFinite(Number(x.amount))) return 'invalid_amount';
  if (!PEOPLE.includes(x.payer)) return 'invalid_payer';
  if ((x.participants || []).some(p => !PEOPLE.includes(p))) return 'invalid_participants';
  for (const k of SPLIT_KEYS) {
    if (x[k] && Object.entries(x[k]).some(([p, v]) => !PEOPLE.includes(p) || !(Number(v) >= 0))) return 'invalid_split';
  }
  return '';
}
// Cria, na primeira vez, a planilha privada e o código que dá acesso aos Pix. Chamar dentro de withLock_.
function pixSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PIX_SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  const ss = SpreadsheetApp.create(PIX_FILE), sh = ss.getSheets()[0];
  sh.appendRow(['Pessoa', 'Pix', 'Atualizado em', '', 'Link do grupo (mande só para quem viaja)']);
  PEOPLE.forEach((p, i) => sh.appendRow([p, '', '', '', i ? '' : SITE_URL + '#grupo=' + code]));
  props.setProperties({PIX_SHEET_ID: ss.getId(), GROUP_CODE: code});
  return sh;
}
function pixAction_(body) {
  return withLock_(() => {
    const sh = pixSheet_(), code = PropertiesService.getScriptProperties().getProperty('GROUP_CODE');
    if (!code || body.code !== code) return json_({ok:false, error:'invalid_code'});
    const values = sh.getDataRange().getValues();
    if (body.action === 'pixSave') {
      const pix = typeof body.pix === 'string' ? body.pix.trim() : '';
      if (!PEOPLE.includes(body.person)) return json_({ok:false, error:'invalid_person'});
      if (!pix || pix.length > 77 || /[\x00-\x1f]/.test(pix)) return json_({ok:false, error:'invalid_pix'});
      const row = values.findIndex(r => r[0] === body.person) + 1;
      const cells = [text_(body.person), text_(pix), text_(new Date().toISOString())];
      if (row) sh.getRange(row, 1, 1, 3).setValues([cells]); else sh.appendRow(cells);
      return json_({ok:true});
    }
    const pix = {};
    values.slice(1).forEach(r => { if (PEOPLE.includes(r[0]) && r[1]) pix[r[0]] = String(r[1]); });
    return json_({ok:true, pix});
  });
}
function invalidPay_(x) {
  if (!x.id) return 'missing_fields';
  if (!PEOPLE.includes(x.person)) return 'invalid_person';
  if (typeof x.amount !== 'number' || !isFinite(x.amount) || x.amount < 0) return 'invalid_amount';
  return '';
}
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    if (action !== 'list') return json_({ok:false, error:'unknown_action'});
    const expenses = withLock_(() => {
      try { pixSheet_(); } catch (err) { console.error('Pix: ' + err); } // não impede a lista de gastos
      return rows_(sheet_());
    });
    return json_({ok:true, version:API_VERSION, expenses});
  } catch (err) { return json_({ok:false, error:String(err)}); }
}
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (['pixList','pixSave'].includes(body.action)) return pixAction_(body);
    if (!['add','update','delete','pay'].includes(body.action) || !body.expense) return json_({ok:false, error:'invalid_request'});
    const x = body.expense;
    const error = body.action === 'pay' ? invalidPay_(x) : body.action === 'delete' ? (x.id ? '' : 'missing_fields') : invalid_(x);
    if (error) return json_({ok:false, error});
    return withLock_(() => {
      const sh = sheet_();
      const values = sh.getDataRange().getValues();
      const row = values.map(r => String(r[0])).indexOf(String(x.id), 1) + 1;
      if (body.action === 'delete') {
        // Repetir a exclusão de um gasto que já saiu também conta como sucesso.
        if (row) sh.deleteRow(row);
        return json_({ok:true});
      }
      if (body.action === 'pay') {
        if (!row) return json_({ok:false, error:'not_found'});
        // Muda só esta pessoa, para não desfazer marcações feitas em outros aparelhos. Valor 0 desmarca.
        const extra = split_(values[row - 1][7]), paid = extra.paid || {};
        if (x.amount > 0) paid[x.person] = x.amount; else delete paid[x.person];
        extra.paid = paid;
        sh.getRange(row, 8, 1, 1).setValues([[text_(JSON.stringify(extra))]]);
        return json_({ok:true});
      }
      if (body.action === 'update') {
        if (!row) return json_({ok:false, error:'not_found'});
        // Mantém id, createdAt e os pagamentos do aluguel; troca o resto, inclusive a divisão antiga.
        const cells = toRow_(x, split_(values[row - 1][7]).paid);
        sh.getRange(row, 2, 1, 5).setValues([cells.slice(1, 6)]);
        sh.getRange(row, 8, 1, 1).setValues([[cells[7]]]);
        return json_({ok:true, expense:x});
      }
      if (row) return json_({ok:true, duplicate:true});
      sh.appendRow(toRow_(x));
      return json_({ok:true, expense:x});
    });
  } catch (err) { return json_({ok:false, error:String(err)}); }
}
