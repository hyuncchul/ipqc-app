/* Filename-to-document identity checks. Never edits source document values. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CheckcocNameCheck=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clean=x=>String(x??'').normalize('NFKC').replace(/[\r\n]+/g,' ').replace(/\s+/g,' ').trim();
function canonical(s){return clean(s).toUpperCase().replace(/[×✕＊]/g,'X').replace(/(\d+)\.(\d*?[1-9])0+(?=\D|$)/g,'$1.$2').replace(/(\d+)\.0+(?=\D|$)/g,'$1').replace(/[^\p{L}\p{N}]/gu,'')}
const key=s=>clean(s).toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
const primary=new Set(['DESCRIPTION','PRODUCT','PRODUCTNAME','PRODUCTDESCRIPTION','PNDESCRIPTION','PARTDESCRIPTION','PARTDESC','ITEMNAME','REFSUPPLIERSPECS','品名','產品名稱','产品名称','제품명','품명','MATLTYPE']);
const ids=new Set(['MATERIALNO','MATERIALNUMBER','DAEWONPARTNO','PEAKPARTNO','SUPPLIERPARTNO','CUSTOMERPARTNO','CUSTOMERPARTNOSIDNO','SAPCODE']);
const stop=new Set([...primary,...ids,'MATERIAL','SUPPLIER','CUSTOMER','QUANTITY','UNIT','SPECNO','LOTNO','MFGDATE','DATE','DRAWING','REVNO','PNUMBER','PONUMBER','PONO','NO','LSL','USL','SPECIFICATION']);
const valid=s=>clean(s).length>=3&&!/^(?:N\/?A|NONE|DESCRIPTION|PRODUCT|UNIT|ITEM|SPEC RANGE)$/i.test(clean(s));
const isProduct=s=>valid(s)&&/[\p{L}]/u.test(s)&&!stop.has(key(s));
function fileProduct(fileName){
 let stem=String(fileName||'').split(/[\\/]/).pop().replace(/\.(?:pdf|xlsx?|xlsm)$/i,'').replace(/\s*(?:copy(?:\s*\(\d+\))?|\(\d+\))\s*$/i,'').trim();
 let product=stem.split('_')[0].replace(/\s+CO[AC]\b.*$/i,'').trim();
 const date=product.match(/-(\d{2})(\d{2})(\d{2}|\d{4})$/);if(date&&Number(date[1])>=1&&Number(date[1])<=12&&Number(date[2])>=1&&Number(date[2])<=31)product=product.slice(0,date.index);
 if(!isProduct(product)||/^(?:COC|COA|REPORT|INSPECTION|MTB|CERTIFICATE)(?:[- ]?\d+)?$/i.test(product))return null;
 return {value:product,normalized:canonical(product),certain:/\d/.test(product)};
}
function matchField(expected,value){const a=canonical(expected.value),b=canonical(value);if(a===b)return 'match';if(a.endsWith(b)||b.endsWith(a)||a.startsWith(b)||b.startsWith(a))return 'review';return expected.certain?'mismatch':'review'}
function compare(fileName,fields,identifiers=[],fallback={}){
 let expected=fileProduct(fileName);if(expected&&identifiers.some(x=>canonical(x.value)===expected.normalized))expected=null;const out={fileName,expected:expected?.value||'',fields:fields.map(x=>({...x})),identifiers,issues:[],status:'review',reason:''};
 const make=(field,severity,kind,message)=>({...field,severity,kind,item:'제품명',name:'제품명',message,actual:field.value||'—',expected:expected?.value||fileName,numericIndex:null,column:null});
 if(!fields.length){out.reason='문서에서 비교할 제품명을 찾지 못했습니다.';out.issues.push(make({...fallback,value:''},'review','제품명 미인식',out.reason));return out}
 if(!expected){const stem=key(String(fileName).replace(/\.[^.]+$/,''));const matches=identifiers.filter(x=>valid(x.value)&&stem.includes(key(x.value)));out.identifierMatches=matches;out.reason=matches.length?'파일명과 문서의 품번은 일치하지만, 파일명에 제품명이 없어 제품명 비교를 보류했습니다.':'파일명에서 제품명을 확실히 구분하지 못해 비교를 보류했습니다.';out.issues.push(make(fields[0],'review','파일명 제품명 미확인',out.reason));return out}
 for(const field of out.fields){field.status=matchField(expected,field.value);if(field.status==='mismatch')out.issues.push(make(field,'error','파일명·제품명 불일치','파일명의 제품명과 문서에 적힌 제품명이 다릅니다.'));else if(field.status==='review')out.issues.push(make(field,'review','파일명 제품명 확인 필요','제품명이 일부만 대응되거나 접두·접미 정보가 달라 원본 확인이 필요합니다.'))}
 out.status=out.fields.some(x=>x.status==='mismatch')?'mismatch':out.fields.some(x=>x.status==='review')?'review':'match';
 out.reason=out.status==='match'?'파일명과 문서의 제품명이 일치합니다.':out.status==='mismatch'?'파일명의 제품명과 문서에 적힌 제품명이 다릅니다.':'제품명이 일부만 대응되거나 접두·접미 정보가 달라 원본 확인이 필요합니다.';
 return out;
}

// ATK compares the complete PO with the Lot segment before the first hyphen.
// Suffixes (including the final inspection date) are deliberately excluded.
const atkLabels={customer:/^(?:CUSTOMER(?:\s*NAME)?|SOLD\s*TO|客戶(?:名稱)?|고객(?:명)?)\s*[:：]?\s*/i,po:/^(?:P\s*\.?\s*O\s*\.?\s*(?:NO\.?|NUMBER|#))\s*[:：]?\s*/i,lot:/^(?:L?OT\s*(?:NO\.?|NUMBER|#))\s*[:：]?\s*/i};
function atkInspect(rows,fallback){
 const found={customer:[],po:[],lot:[]};
 for(const row of rows)for(let i=0;i<row.length;i++)for(const [type,re] of Object.entries(atkLabels)){
  const text=clean(row[i].value),m=text.match(re);if(!m)continue;
  let value=text.slice(m[0].length).trim(),location=row[i];
  if(!value){for(let j=i+1;j<row.length;j++){if(/^[:：]$/.test(row[j].value))continue;if(Object.values(atkLabels).some(r=>r.test(clean(row[j].value))))break;value=clean(row[j].value);location=row[j];break}}
  if(!value){const below=rows.flat().filter(x=>x.col===row[i].col&&x.row>row[i].row&&x.row<=row[i].row+4&&x.sheet===row[i].sheet).sort((a,b)=>a.row-b.row)[0];if(below&&!Object.values(atkLabels).some(r=>r.test(clean(below.value)))){value=clean(below.value);location=below}}
  // PDF may put several labeled fields on a single line.
  value=value.split(/\s+(?=(?:L?OT\s*(?:NO|NUMBER)|P\.?\s*O\.?\s*(?:NO|NUMBER)|CUSTOMER|DESCRIPTION|QUANTITY|DATE)\b)/i)[0].trim();
  found[type].push({...location,value});
 }
 if(!found.customer.some(x=>/\bATK\b|AMKOR.*KOREA/i.test(x.value)))return null;
 const out={status:'match',issues:[],po:found.po,lots:found.lot};
 const issue=(loc,severity,message,actual,expected)=>out.issues.push({...loc,severity,kind:severity==='error'?'ATK PO·Lot 번호 불일치':'ATK PO·Lot 번호 확인 필요',item:'ATK PO / Lot No.',name:'ATK PO / Lot No.',message,actual,expected,numericIndex:null,column:null});
 const po=found.po.filter(x=>/^\d+$/.test(x.value)),lot=found.lot.filter(x=>/^\d+(?:\s*[-‐‑–—－]\s*[^\r\n]+)?$/.test(x.value));
 if(!po.length||!lot.length||po.length!==found.po.length||lot.length!==found.lot.length||new Set(po.map(x=>x.value)).size!==1){issue(found.lot[0]||found.po[0]||fallback,'review','ATK 문서의 PO 번호 또는 Lot No.를 확실히 읽지 못했습니다. 원본을 확인하세요.','','');}
 else for(const l of lot){const prefix=l.value.split(/\s*[-‐‑–—－]\s*/)[0];if(prefix!==po[0].value){const msg='ATK PO 번호와 Lot No.의 첫 하이픈 앞 번호가 다릅니다.';issue(l,'error',msg,l.value,po[0].value);issue(po[0],'error',msg,po[0].value,prefix)}}
 out.status=out.issues.some(x=>x.severity==='error')?'mismatch':out.issues.length?'review':'match';return out;
}
function attachAtk(result,atkCheck){result.atkCheck=atkCheck;if(atkCheck)result.issues.push(...atkCheck.issues);return result}
function atkWorkbook(wb,XLSX){const rows=[];for(const sheet of wb.SheetNames){const sh=wb.Sheets[sheet],map=new Map();for(const cell of Object.keys(sh).filter(a=>/^[A-Z]+\d+$/.test(a))){const p=XLSX.utils.decode_cell(cell);if(sh['!cols']?.[p.c]?.hidden||sh['!rows']?.[p.r]?.hidden)continue;const value=clean(sh[cell].v);if(!value)continue;if(!map.has(p.r))map.set(p.r,[]);map.get(p.r).push({sheet,cell,row:p.r,col:p.c,value})}for(const row of map.values())rows.push(row.sort((a,b)=>a.col-b.col))}return atkInspect(rows,{sheet:wb.SheetNames[0],cell:'A1'})}
function atkPdf(source){const rows=source.split(/\r?\n/).map((evidence,i)=>{const parts=evidence.split(/\s+(?=(?:L?OT\s*(?:NO|NUMBER)|P\.?\s*O\.?\s*(?:NO|NUMBER)|CUSTOMER)\b)/i);return parts.map((value,col)=>({line:i+1,row:i,col,value,evidence}))});return atkInspect(rows,{line:1,evidence:source.split(/\r?\n/)[0]||''})}
function inspectWorkbook(wb,XLSX,fileName){
 let fields=[],identifiers=[],secondary=[],headings=[];const locs=new Set();
 for(const sn of wb.SheetNames){const sh=wb.Sheets[sn],cells=Object.keys(sh).filter(a=>/^[A-Z]+\d+$/.test(a)&&sh[a].v!==undefined),visible=a=>{const p=XLSX.utils.decode_cell(a);return !sh['!cols']?.[p.c]?.hidden&&!sh['!rows']?.[p.r]?.hidden};const rows=new Map();for(const a of cells.filter(visible)){const p=XLSX.utils.decode_cell(a);if(!rows.has(p.r))rows.set(p.r,[]);rows.get(p.r).push({a,c:p.c,value:clean(sh[a].v)})}for(const row of rows.values())row.sort((a,b)=>a.c-b.c);
 function collect(list,cell,label,value){if(!valid(value)||list!==identifiers&&!isProduct(value))return;const id=sn+'!'+cell;if(locs.has(id))return;locs.add(id);list.push({sheet:sn,cell,label,value:clean(value)})}
 for(const [r,row] of rows){for(const item of row){const label=key(item.value),list=primary.has(label)?fields:ids.has(label)?identifiers:label==='MATERIAL'?secondary:null;
  const title=item.value.match(/OUTGOING\s+INSPECTION\s+REPORT\s*\(([^)]+)\)/i);if(title)collect(headings,item.a,'REPORT',title[1]);
  const inline=item.value.match(/^(P\s*\/\s*N\s*DESCRIPTION|PRODUCT(?:\s+NAME)?|DESCRIPTION|PART\s+DESCRIPTION|제품명|품명|產品名稱|品名)\s*[:：]\s*(.+)$/i);if(inline){collect(fields,item.a,inline[1],inline[2]);continue}
  if(!list)continue;let chosen=null;
  for(const next of row.filter(x=>x.c>item.c&&x.c<=item.c+15)){if(stop.has(key(next.value)))break;if(/^(?:[:：]|[-.]+)$/.test(next.value))continue;chosen=next;break}
  if(chosen){collect(list,chosen.a,item.value,chosen.value);continue}
  for(let rr=r+1;rr<=r+4;rr++){const below=(rows.get(rr)||[]).find(x=>x.c===item.c);if(!below)continue;if(stop.has(key(below.value)))break;collect(list,below.a,item.value,below.value);break}
 }}
 }
 if(!fields.length)fields=secondary.filter(x=>/\d/.test(x.value));if(!fields.length)fields=headings;
 return attachAtk(compare(fileName,fields,identifiers,{sheet:wb.SheetNames[0]||'',cell:'A1'}),atkWorkbook(wb,XLSX));
}
function inspectPdf(source,fileName){
 const fields=[],identifiers=[],secondary=[],headings=[];const marker=/\s+(?=(?:DAEWON\s+PART\s+NO|CUSTOMER\s+PART\s+NO|CUSTOMER\s*:|P\.?O\.?\s*(?:NO|NUMBER)|QUANTITY|LOT\s*NO|DATE\s*INSP)\b)/i;
 source.split(/\r?\n/).forEach((line,index)=>{const s=clean(line);let m;
  const patterns=[[/^(P\s*\/\s*N\s*DESCRIPTION\s*:?|DESCRIPTION\s*:?|PRODUCT(?:\s+NAME)?\s*:?|PART\s+DESCRIPTION\s*:?|MAT['’]?L\s+TYPE\s*:?|제품명\s*[:：]?|품명\s*[:：]?|產品名稱\s*[:：]?|品名\s*[:：]?)\s+(.+)$/i,fields],[/^(MATERIAL\s*:)\s+(.+)$/i,secondary],[/^((?:PEAK|DAEWON|SUPPLIER|CUSTOMER)\s+PART\s+NO\.?\s*:?|MATERIAL\s+NO\.?\s*:)\s+(.+)$/i,identifiers]];
  for(const [re,list] of patterns)if(m=s.match(re)){const value=m[2].split(marker)[0].trim();if(valid(value)&&(list===identifiers||isProduct(value)))list.push({line:index+1,label:m[1],value,evidence:line});return}
  if(m=s.match(/OUTGOING\s+INSPECTION\s+REPORT\s*\(([^)]+)\)/i))headings.push({line:index+1,label:'REPORT',value:m[1],evidence:line});
 });
 return attachAtk(compare(fileName,fields.length?fields:secondary.length?secondary:headings,identifiers,{line:1,evidence:source.split(/\r?\n/)[0]||''}),atkPdf(source));
}
function mergeResult(result,nameCheck){result.nameCheck=nameCheck;result.issues.push(...nameCheck.issues);result.status=result.issues.some(x=>x.severity==='error')?'error':result.issues.length?'review':result.checks.length?'pass':'unread';return result}
const statusLabels={match:'파일명 일치',mismatch:'파일명 불일치',review:'이름 확인 필요'};
function renderResult(result,container,onLocate){
 container.replaceChildren();if(!result){container.hidden=true;return}container.hidden=false;
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
 if(result.atkCheck){const a=result.atkCheck;container.append(make('h3','ATK PO / Lot No.'));container.append(make('div',a.status==='match'?'ATK PO 번호와 Lot No.의 앞 번호가 일치합니다.':a.status==='mismatch'?'ATK PO 번호와 Lot No.의 앞 번호가 다릅니다.':'ATK PO 번호와 Lot No.를 원본에서 확인하세요.','status'+(a.status==='match'?' pass':a.status==='mismatch'?' fail':'')));const values=make('p','PO: '+a.po.map(x=>x.value).join(', ')+' / Lot No.: '+a.lots.map(x=>x.value).join(', '));values.setAttribute('data-i18n-skip','');container.append(values);}
 container.append(make('h3','파일명과 문서 제품명 비교'));
 container.append(make('div',statusLabels[result.status]+' · '+result.reason,'status'+(result.status==='mismatch'?' fail':result.status==='match'?' pass':'')));
 const expected=make('p');expected.append(make('strong','파일명 제품명: '));const v=make('span',result.expected||'파일명에서 제품명 추출 불가');if(result.expected)v.setAttribute('data-i18n-skip','');expected.append(v);container.append(expected);
 for(const field of result.fields){const row=make('p');row.append(make('strong',field.label+' · '));const value=make('span',field.value);value.setAttribute('data-i18n-skip','');row.append(value);if(onLocate){const btn=make('button',field.sheet?field.sheet+'!'+field.cell+'에서 보기':'원문 위치 보기');btn.style.marginLeft='12px';btn.onclick=()=>onLocate(field);row.append(btn)}container.append(row)}
 container.append(make('p','공백·대소문자·구분기호는 정규화하고 날짜·LOT·COC 등 파일명 부가정보는 분리해 비교합니다.','note'));
}
return {canonical,fileProduct,compare,inspectWorkbook,inspectPdf,mergeResult,renderResult,statusLabels};
});
