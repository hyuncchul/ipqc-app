const assert=require('node:assert/strict'),X=require('./NPI_Lens_xlsx.min.js'),F=require('./Checkcoc-format-check.js');
const name='JL FBGA 12X12_ATK3_COC261214.xls';
function book({customer='ATK 3',po='4540256876',date='Dec.14.2026',value=1,label='DIMENSION',move=false,merge=false}={}){const w=X.utils.book_new(),s=X.utils.aoa_to_sheet([['CUSTOMER:',customer],['DESCRIPTION','JL FBGA 12X12'],['P.O NO.:',po],['LOT NO:',po+'-000-121426'],['DATE INSP.:',date],['ITEM',label,'LSL','USL','MEAN','MAX','MIN'],['1','OVERALL LENGTH(SPEC)',0,10,value,value,value]]);if(move){s.C6=s.B6;delete s.B6}if(merge)s['!merges']=[X.utils.decode_range('A8:B8')];X.utils.book_append_sheet(w,s,'COC');return w}
function entry(day,options={},site=3){const w=book(options);return {name:`JL FBGA 12X12_ATK${site}_COC${day}.xls`,path:`Amkor(ATK)出貨紀錄P/2026/20${day}出貨/JL FBGA 12X12_ATK${site}_COC${day}.xls`,getFile:async()=>{const b=X.write(w,{type:'buffer',bookType:'xlsx'});return {size:b.length,arrayBuffer:async()=>b}}}}
(async()=>{
assert.equal(F.compare(book(),book({po:'999',date:'Jan.1.2026',value:9}),X).length,0);
assert(F.compare(book({label:'SPECIFICATION'}),book(),X).some(x=>x.cell==='B6'));
assert(F.compare(book({move:true}),book(),X).length);
assert(F.compare(book({merge:true}),book(),X).some(x=>x.message.includes('병합')));
assert.equal((await F.inspect(book({customer:'ASE'}),X,name,null)).status,'review');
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
(async()=>{
for(const [customer,folder] of [['KYEC','KYEC出貨紀錄PD'],['TSMC','TSMC出貨紀錄PD'],['Micron(S)','Micron(S)出貨紀錄DP'],['ASE CL','ASE CL出貨紀錄'],['ATK 3','Amkor(ATK)出貨紀錄P'],['GUC','GUC出貨紀錄P']]){
 const e=entry('261213',{customer});e.name=`JL FBGA 12X12_${customer}_COC261213.xls`;e.path=folder+'/2026/20261213出貨/'+e.name;e.folder=folder;
 const r=await F.inspect(book({customer}),X,`JL FBGA 12X12_${customer}_COC261214.xls`,[e]);assert.equal(r.status,'match',customer);assert.equal(r.folder,folder);
}
assert.equal(F.selectFolder('ASE',['ASE CL出貨紀錄','ASE KS出貨紀錄P']),null);
assert.equal(F.selectFolder('MICRON',['Micron(S)出貨紀錄DP','Micron TW出貨紀錄P']),null);
assert.equal(F.selectFolder('ASE CL',['ASE出貨紀錄PD','ASE CL出貨紀錄']),'ASE CL出貨紀錄');
assert.equal(F.selectFolder('MICRON SEMICONDUCTOR ASIA',['Micron(S)出貨紀錄DP','Micron TW出貨紀錄P']),'Micron(S)出貨紀錄DP');
assert.equal((await F.inspect(book({customer:''}),X,name,[])).status,'review');
const lazy=[];lazy.forCustomer=async c=>{assert.equal(c,'KYEC');const e=entry('261213',{customer:'KYEC'});e.folder='KYEC出貨紀錄PD';return [e]};assert.equal((await F.inspect(book({customer:'KYEC'}),X,name,lazy)).status,'match');
const wrong=entry('261213',{customer:'ASE CL'});wrong.folder='ASE出貨紀錄PD';assert.equal((await F.inspect(book({customer:'ASE'}),X,name,[wrong])).status,'review');
console.log('Customer routing: KYEC, TSMC, Micron, ASE sites, ATK and GUC; ambiguous folders, unknown customers, wrong-site references and lazy NAS reads passed');
})().catch(e=>{console.error(e);process.exitCode=1});
(async()=>{
function variant(day,product,{customer='KYEC',label='DIMENSION',lastModified=0,filename}={}){const w=book({customer,label});w.Sheets.COC.B2.v=product;const b=X.write(w,{type:'buffer',bookType:'xlsx'});return {name:filename||`${product}_KYEC_COC${day}.xls`,path:`KYEC出貨紀錄PD/2026/20${day}出貨/${filename||product+'.xls'}`,folder:'KYEC出貨紀錄PD',getFile:async()=>({size:b.length,lastModified,arrayBuffer:async()=>b})}}
const upload='JL FBGA 12X12_KYEC_COC261214.xls',input=book({customer:'KYEC'});
let r=await F.inspect(input,X,upload,[variant('261213','DIFFERENT 25X25'),variant('261201','JL FBGA 12X12',{filename:'unusual-reference-name.xls'})]);assert.equal(r.referenceMode,'same-item');assert.equal(r.status,'match');assert(r.reference.includes('unusual-reference-name'));
r=await F.inspect(input,X,upload,[variant('261201','OTHER 10X10'),variant('261213','OTHER 20X20')]);assert.equal(r.referenceMode,'customer-latest');assert(r.reference.includes('261213'));assert.equal(r.status,'review');assert(r.issues.some(x=>x.message.includes('동일 아이템')));
r=await F.inspect(input,X,upload,[variant('261213','OTHER 20X20',{label:'SPECIFICATION'})]);assert(r.issues.some(x=>x.cell==='B6'));
r=await F.inspect(input,X,upload,[variant('261213','OTHER 20X20',{customer:'TSMC'}),variant('261201','OTHER 10X10')]);assert(r.reference.includes('261201'));
r=await F.inspect(input,X,upload,[variant('261213','OTHER 10X10',{lastModified:1}),variant('261213','OTHER 20X20',{lastModified:9})]);assert(r.reference.includes('OTHER 20X20'));
r=await F.inspect(input,X,upload,[variant('261215','JL FBGA 12X12'),variant('261201','OTHER 10X10')]);assert.equal(r.referenceMode,'customer-latest');assert(r.reference.includes('261201'));
console.log('Reference priority: older identical item before newer different item; nonstandard filenames, latest-customer fallback, modification-time tie break, wrong customers, future exclusion and format differences passed');
})().catch(e=>{console.error(e);process.exitCode=1});
