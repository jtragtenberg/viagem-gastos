// Google Apps Script backend for Maré Comum.
// Deploy as Web app: Execute as you, access Anyone.
const SPREADSHEET_ID = '1KAInZQDI0LeGeUddNM0GLVfG4ZamvPDDcdYZNZeon8Q';
const SHEET_NAME = 'Viagem';
const HEADERS = ['id','date','description','amount','payer','participants','createdAt'];
const SEEDS = [
  ['reveillon-2027-bode','2026-12-24','Bode',70,'João','João|Laís|Eva|Ariel|Pri|Neusa'],
  ['reveillon-2027-feira-principal','2026-12-24','Feira principal',154,'João','João|Laís|Eva|Ariel|Pri|Neusa'],
  ['reveillon-2027-laranja','2026-12-24','Laranja',15,'João','João|Laís|Eva|Ariel|Pri|Neusa']
];

function sheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  const ids = sh.getLastRow() > 1 ? sh.getRange(2,1,sh.getLastRow()-1,1).getValues().flat().map(String) : [];
  const missing = SEEDS.filter(r => !ids.includes(r[0])).map(r => [...r, new Date().toISOString()]);
  if (missing.length) sh.getRange(sh.getLastRow()+1,1,missing.length,HEADERS.length).setValues(missing);
  return sh;
}
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function rows_() {
  const sh = sheet_(), values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  return values.slice(1).filter(r => r[0]).map(r => ({
    id: String(r[0]), date: String(r[1]), description: String(r[2]),
    amount: Number(r[3]), payer: String(r[4]),
    participants: String(r[5] || '').split('|').filter(Boolean), createdAt: String(r[6] || '')
  }));
}
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'list';
  if (action === 'list') return json_({ok:true, expenses:rows_()});
  return json_({ok:false, error:'unknown_action'});
}
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action !== 'add' || !body.expense) return json_({ok:false,error:'invalid_request'});
    const x = body.expense;
    if (!x.id || !x.date || !x.description || !Number(x.amount) || !x.payer) return json_({ok:false,error:'missing_fields'});
    const sh = sheet_();
    if (rows_().some(r => r.id === String(x.id))) return json_({ok:true,duplicate:true});
    sh.appendRow([String(x.id), String(x.date), String(x.description), Number(x.amount), String(x.payer), (x.participants || []).join('|'), new Date().toISOString()]);
    return json_({ok:true, expense:x});
  } catch (err) { return json_({ok:false,error:String(err)}); }
}
