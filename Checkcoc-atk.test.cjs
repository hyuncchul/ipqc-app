const assert=require('node:assert/strict'),X=require('./NPI_Lens_xlsx.min.js'),N=require('./Checkcoc-name-check.js');
function excel(customer,po,lot,label='LOT NO:'){const wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['CUSTOMER:',null,customer],['P.O NO.:',null,po],[label,null,lot],['DESCRIPTION','JL FBGA 12X12']]),'COC');return N.inspectWorkbook(wb,X,'JL FBGA 12X12_ATK.xls')}
let a=excel('ATK','4540256876','4540256876-000-121426');assert.equal(a.atkCheck.status,'match');assert.equal(a.atkCheck.issues.length,0);
a=excel('ATK',4540256876,'4540256876-000-010127','OT NO:');assert.equal(a.atkCheck.status,'match');
a=excel('ATK','4540256876','4540256877-000-121426');assert.equal(a.atkCheck.status,'mismatch');assert.deepEqual(a.atkCheck.issues.map(x=>x.cell),['C3','C2']);assert(a.atkCheck.issues.every(x=>x.severity==='error'));
const result={checks:[],issues:[]};N.mergeResult(result,a);assert.equal(result.status,'error');
for(const customer of ['ASE','KYEC','BATK'])assert.equal(excel(customer,'4540256876','999-000-121426').atkCheck,null);
assert.equal(excel('ATK','','4540256876-000-121426').atkCheck.status,'review');
assert.equal(excel('ATK','4540256876','').atkCheck.status,'review');
assert.equal(excel('ATK','04540256876','4540256876-000-121426').atkCheck.status,'mismatch');
assert.equal(excel('ATK','4540256876','45402568760-000-121426').atkCheck.status,'mismatch');
assert.equal(excel('ATK','4540256876','4540256876－000－121426').atkCheck.status,'match');
for(const [text,status] of [
 ['CUSTOMER: ATK\nP.O NO.: 4540256876\nLOT NO: 4540256876-000-121426','match'],
 ['CUSTOMER: ATK\nP.O NO.: 4540256876   LOT NO: 4540256877-000-121426','mismatch'],
 ['CUSTOMER: ATK\nP.O NO.: 4540256876\nOT NO: 4540256876-000-010127','match'],
 ['CUSTOMER: ATK\nP.O NO.:\n4540256876\nLOT NO:\n4540256876-000-121426','match'],
 ['CUSTOMER: ATK\nP.O NO.: 4540256876','review']
 ]){a=N.inspectPdf(text,'JL FBGA 12X12.pdf');assert.equal(a.atkCheck.status,status,text);if(status==='mismatch')assert.equal(a.atkCheck.issues[0].line,2)}
console.log('ATK PO/Lot: Excel and PDF match, mismatch, source locations, date suffix, missing fields, other customers and leading zeros passed');
