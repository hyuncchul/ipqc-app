const assert=require('node:assert/strict'),X=require('./NPI_Lens_xlsx.min.js'),F=require('./Checkcoc-format-check.js');
const name='JL FBGA 12X12_ATK3_COC261214.xls';
function book({customer='ATK 3',po='4540256876',date='Dec.14.2026',value=1,label='DIMENSION',move=false,merge=false}={}){const w=X.utils.book_new(),s=X.utils.aoa_to_sheet([['CUSTOMER:',customer],['DESCRIPTION','JL FBGA 12X12'],['P.O NO.:',po],['LOT NO:',po+'-000-121426'],['DATE INSP.:',date],['ITEM',label,'LSL','USL','MEAN','MAX','MIN'],['1','OVERALL LENGTH(SPEC)',0,10,value,value,value]]);if(move){s.C6=s.B6;delete s.B6}if(merge)s['!merges']=[X.utils.decode_range('A8:B8')];X.utils.book_append_sheet(w,s,'COC');return w}
function entry(day,options={},site=3){const w=book(options);return {name:`JL FBGA 12X12_ATK${site}_COC${day}.xls`,path:`Amkor(ATK)出貨紀錄P/2026/20${day}出貨/JL FBGA 12X12_ATK${site}_COC${day}.xls`,getFile:async()=>{const b=X.write(w,{type:'buffer',bookType:'xlsx'});return {size:b.length,arrayBuffer:async()=>b}}}}
(async()=>{
assert.equal(F.compare(book(),book({po:'999',date:'Jan.1.2026',value:9}),X).length,0);
assert(F.compare(book({label:'SPECIFICATION'}),book(),X).some(x=>x.cell==='B6'));
assert(F.compare(book({move:true}),book(),X).length);
assert(F.compare(book({merge:true}),book(),X).some(x=>x.message.includes('병합')));
assert.equal(await F.inspect(book({customer:'ASE'}),X,name,null),null);
assert.equal((await F.inspect(book(),X,name,null)).status,'review');
assert.equal((await F.inspect(book(),X,name,[])).status,'review');
let a=await F.inspect(book(),X,name,[entry('261201'),entry('261213'),entry('261215',{label:'SPECIFICATION'})]);assert.equal(a.status,'match');assert(a.reference.includes('261213'));
a=await F.inspect(book({move:true}),X,name,[entry('261213')]);assert.equal(a.status,'review');assert(a.issues.every(x=>x.severity==='review'));
a=await F.inspect(book(),X,name,[entry('261213'),entry('261213',{label:'SPECIFICATION'})]);assert.equal(a.status,'review');assert(a.issues[0].message.includes('서로 다른'));
a=await F.inspect(book(),X,name,[entry('261213',{},5)]);assert.equal(a.status,'review');
a=await F.inspect(book(),X,name,[{...entry('261213'),getFile:async()=>{throw Error('offline')}}]);assert.equal(a.status,'review');
assert.equal(F.fileIdentity('JL FBGA 12X12_ATK 3_COC261214_F26.xls').site,'3');
console.log('NAS format: dynamic values ignored, label/move/merge changes, latest eligible date, future exclusion, ATK site isolation, ambiguous references and unavailable NAS passed');
})().catch(e=>{console.error(e);process.exitCode=1});
