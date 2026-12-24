/* TBK recipe-page upgrade: shared helpers for the isolated Studio test apps. */
(()=>{'use strict';
const path=location.pathname.toLowerCase();
const app=path.includes('/kitchen/')?'kitchen':path.includes('/sourdough/')?'sourdough':path.includes('/smoking/')?'smoking':path.includes('/brewing/')?'brewing':'';
if(!app)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function normalize(r){
 if(!r||typeof r!=='object')r={};
 return {title:String(r.title||r.name||'Imported recipe'),description:String(r.description||''),ingredients:String(r.ingredients||''),directions:String(r.directions||r.instructions||r.method||''),source:String(r.websiteLink||r.websiteUrl||r.sourceUrl||r.sourceLink||r.source||''),photo:typeof r.photo==='string'?r.photo:'',categories:Array.isArray(r.categories)?r.categories:(r.category?[String(r.category)]:[]),type:String(r.type||''),section:String(r.section||''),yield:String(r.yield||r.servings||''),times:String(r.times||r.time||''),nutrition:typeof (r.nutrition??r.nutritionFacts??r.nutritionChart)==='string'?(r.nutrition??r.nutritionFacts??r.nutritionChart):(r.nutrition??r.nutritionFacts??r.nutritionChart?JSON.stringify(r.nutrition??r.nutritionFacts??r.nutritionChart):'')};
}
function extractRecipeMeta(source){
 const text=String(source||'');
 const yieldMatch=text.match(/(?:Yield|Servings?)\s*:?\s*(.*?)(?=\s+(?:Prep(?:aration)?(?:\s+Time)?|Time|Bake|Cook(?:ing)?|Oven)\s*:?|[|;\n]|$)/i);
 const capture=(label,stops)=>{const re=new RegExp('\\b'+label+'\\s*:?\\s*(.*?)(?=\\s+(?:'+stops+')\\s*:?|[|;\\n]|$)','i');const m=text.match(re);return m&&m[1]?m[1].trim().replace(/[·|;, ]+$/g,''):''};
 const prep=capture('Prep(?:aration)?(?:\\s+Time)?','Bake|Cook(?:ing)?|Oven|Total|Time');
 const bake=capture('Bake','Oven|Total|Time');
 const cook=capture('Cook(?:ing)?(?:\\s+Time)?','Oven|Total|Time');
 const oven=capture('Oven','Time|Total');
 const total=capture('Total(?:\\s+Time)?','(?!)');
 const parts=[];
 if(prep)parts.push('Prep: '+prep);
 if(bake)parts.push('Bake: '+bake);else if(cook)parts.push('Cook: '+cook);
 if(oven)parts.push('Oven: '+oven);
 if(total&&!parts.length)parts.push('Total: '+total);
 if(!parts.length){const old=text.match(/Time\s*:?\s*(.*?)(?=[|;\n]|$)/i);if(old)parts.push(old[1].trim())}
 return {yield:yieldMatch?yieldMatch[1].trim():'',times:parts.join(' · ')};
}
async function loadOriginalImportModules(){
 const load=src=>new Promise((resolve,reject)=>{
  const existing=[...document.scripts].find(x=>x.src===src);
  if(existing){if(existing.dataset.loaded==='1')return resolve();existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',reject,{once:true});return}
  const el=document.createElement('script');el.src=src;el.onload=()=>{el.dataset.loaded='1';resolve()};el.onerror=()=>reject(new Error('Could not load the original recipe import module. Check your connection and retry.'));document.head.appendChild(el);
 });
 const root=new URL('../',location.href);
 await load(new URL('recipe-text-parser.js',root).href);
 await load(new URL('recipe-import-ocr.js',root).href);
 if(!window.MRBRecipeTextParser||!window.MRBRecipeImportOCR)throw new Error('The original recipe importer did not initialize.');
}
function parseText(raw,images=[]){
 if(app!=='kitchen'){
  const legacySource=String(raw||'').replace(/\r/g,'\n').replace(/[\u00a0\u200b]/g,' ').replace(/[ \t]+\n/g,'\n');
  const legacySectionized=legacySource
   .replace(/\s+(?=(?:Description|Ingredients?|What you.?ll need|Directions?|Instructions?|Method|Steps|Preparation|How to make|Estimated nutrition|Nutrition(?: chart| facts)?|Nutritional information|Per serving|Notes?|Tips|Storage|Source)\b)/gi,'\n')
   .replace(/\s+(Baking|Meals|Cooking|Sourdough|Smoking|Curing|Sausage|Jerky|Brewing|Wine|Beer|Beverages)\s+(?=Description\b)/gi,'\n$1\n');
  const legacyLines=legacySectionized.split('\n').map(x=>x.trim()).filter(Boolean);
  const legacyBuckets={before:[],description:[],ingredients:[],directions:[],nutrition:[],notes:[],source:[]};
  let legacySection='before';
  const legacyHeadings=[
   [/^description\s*:?(.*)$/i,'description'],
   [/^(?:ingredients?|what you.?ll need)\s*:?(.*)$/i,'ingredients'],
   [/^(?:directions?|instructions?|method|steps|preparation|how to make)\s*:?(.*)$/i,'directions'],
   [/^(?:estimated nutrition|nutrition(?:\s+chart|\s+facts)?|nutritional information|per serving)\s*:?(.*)$/i,'nutrition'],
   [/^(?:notes?|tips|storage|grandma.?s tips)\s*:?(.*)$/i,'notes'],
   [/^source\s*:?(.*)$/i,'source']
  ];
  const legacyCategories=new Set(['baking','meals','cooking','sourdough','smoking','curing','sausage','jerky','brewing','wine','beer','beverages']);
  for(let rawLine of legacyLines){
   let line=rawLine.replace(/^[•●▪◦·]+\s*/,'').trim();if(!line)continue;
   let found=null,tail='';
   for(const [re,name] of legacyHeadings){const m=line.match(re);if(m){found=name;tail=(m[1]||'').trim();break}}
   if(found){if(found==='nutrition'&&tail&&/^is\b/i.test(tail)){legacyBuckets[legacySection].push(line);continue;}legacySection=found;if(tail){tail=tail.replace(/^description\s*: ?/i,'').trim();if(tail)legacyBuckets[legacySection].push(tail);}continue;}
   if(legacySection==='before'&&legacyCategories.has(line.toLowerCase()))continue;
   if(legacySection==='description'&&/^description\s*$/i.test(line))continue;
   const bucket=legacyBuckets[legacySection];if(bucket[bucket.length-1]!==line)bucket.push(line);
  }
  const legacyBefore=legacyBuckets.before,title=legacyBefore.shift()||'Imported recipe';
  const description=legacyBuckets.description.join(' ').trim()||legacyBefore.join(' ').trim();
  const ingredients=legacyBuckets.ingredients.join('\n').trim();
  const directions=legacyBuckets.directions.join('\n').trim();
  const nutrition=legacyBuckets.nutrition.join('\n').trim();
  const notes=legacyBuckets.notes.concat(legacyBuckets.source).join('\n').trim();
  const url=(legacySource.match(/https?:\/\/[^\s)]+/i)||[])[0]||'';
  const yieldMatch=legacySource.match(/(?:Yield|Servings?)\s*:?\s*([^|\n]+)/i);
  const prep=legacySource.match(/Prep(?:aration)?(?:\s+Time)?\s*:?\s*([^|\n]+)/i);
  const cook=legacySource.match(/Cook(?:ing)?(?:\s+Time)?\s*:?\s*([^|\n]+)/i);
  const total=legacySource.match(/Total(?:\s+Time)?\s*:?\s*([^|\n]+)/i);
const categories=[];if(/\bpizza\b/i.test(legacySource))categories.push('Pizza');if(/\bsourdough\b/i.test(legacySource))categories.push('Sourdough');
  if(!ingredients||!directions)throw new Error('The PDF was read, but I could not safely separate its Ingredients and Directions. Nothing was imported.');
  return {title,description,ingredients,directions,source:url,photo:images&&images[0]?images[0]:'',nutrition,yield:yieldMatch?yieldMatch[1].trim():'',times:[prep&&'Prep: '+prep[1].trim(),cook&&'Cook: '+cook[1].trim(),total&&'Total: '+total[1].trim()].filter(Boolean).join(' · '),categories};
 }
 const source=String(raw||'').replace(/\r/g,'\n').replace(/[\u00a0\u200b]/g,' ').replace(/[ \t]+\n/g,'\n');
 const sectionized=source
  .replace(/\s+(?=(?:Description|Ingredients?|What you.?ll need|Directions?|Instructions?|Method|Steps|Preparation|How to make|Estimated nutrition|Nutrition(?: chart| facts)?|Nutritional information|Per serving|Notes?|Tips|Storage|Source)\b)/gi,'\n')
  .replace(/\s+(Baking|Meals|Cooking|Sourdough|Smoking|Curing|Sausage|Jerky|Brewing|Wine|Beer|Beverages)\s+(?=Description\b)/gi,'\n$1\n');
 const lines=sectionized.split('\n').map(x=>x.trim()).filter(Boolean);
 const buckets={before:[],description:[],ingredients:[],directions:[],nutrition:[],notes:[],source:[]};
 let section='before';
 const headings=[
  [/^description\s*:?(.*)$/i,'description'],
  [/^(?:ingredients?|what you.?ll need)\s*:?(.*)$/i,'ingredients'],
  [/^(?:directions?|instructions?|method|steps|preparation|how to make)\s*:?(.*)$/i,'directions'],
  [/^(?:estimated nutrition|nutrition(?:\s+chart|\s+facts)?|nutritional information|per serving)\s*:?(.*)$/i,'nutrition'],
  [/^(?:notes?|tips|storage|grandma.?s tips)\s*:?(.*)$/i,'notes'],
  [/^source\s*:?(.*)$/i,'source']
 ];
 const categoryLines=new Set(['baking','meals','cooking','sourdough','smoking','curing','sausage','jerky','brewing','wine','beer','beverages']);
 const footer=/^(?:tbk(?:'s)?\s+)?kitchen studio\b|^cook\s*[•·]\s*bake\s*[•·]\s*smoke\b|^find more delicious recipes\b|^@tbkkitchenstudio\b/i;
 const directionFragment=/^(?:to the\b.*\bmixture|until combined\b|stir just until\b|fold in\b|bake for\b|transfer the batter\b|in the pan for\b|cool in the pan\b)/i;
 const seen=new Set();
 for(let rawLine of lines){
  let line=rawLine.replace(/^[•●▪◦·]+\s*/,'').trim();
  if(!line)continue;
  line=line.replace(/\s*(?:TBK(?:'s)?\s+)?Kitchen Studio\s*[•·].*$/i,'').trim();
  if(!line||footer.test(line))continue;
  let found=null,tail='';
  for(const [re,name] of headings){const m=line.match(re);if(m){found=name;tail=(m[1]||'').trim();break}}
  if(found){
   if(found==='nutrition'&&tail&&/^is\b/i.test(tail)){buckets[section].push(line);continue;}
   section=found;
   if(tail){tail=tail.replace(/^description\s*:?\s*/i,'').trim();if(tail)buckets[section].push(tail);}
   continue;
  }
  if(section==='before'&&categoryLines.has(line.toLowerCase()))continue;
  if(section==='description'&&/^description\s*$/i.test(line))continue;
  if(/^\d{1,2}[.)]\s+\S/.test(line))section='directions';
  if(section==='ingredients'&&directionFragment.test(line))section='directions';
  const key=section+'|'+line.replace(/\s+/g,' ').toLowerCase();
  if(!seen.has(key)){buckets[section].push(line);seen.add(key);}
 }
 // A wrapped direction fragment can be misfiled among ingredients by PDFs
 // that extract two columns in visual order. Move it back before building steps.
 const stray=buckets.ingredients.filter(x=>directionFragment.test(x));
 buckets.ingredients=buckets.ingredients.filter(x=>!directionFragment.test(x));
 buckets.directions.unshift(...stray);
 const before=buckets.before, title=before.shift()||'Imported recipe';
 const description=buckets.description.join(' ').trim()||before.join(' ').trim();
 const ingredients=buckets.ingredients.join('\n').trim();
 const steps=[];let current=null,loose=[];
 for(const line of buckets.directions){
  const m=line.match(/^(\d{1,2})[.)]\s*(.*)$/);
  if(m){
   const number=Number(m[1]),value=m[2].trim(),existing=steps.find(x=>x.number===number);
   if(existing){
    if(value.length>existing.text.length&&value.toLowerCase().startsWith(existing.text.toLowerCase()))existing.text=value;
    else if(existing.text.length>value.length&&existing.text.toLowerCase().startsWith(value.toLowerCase())){/* keep fuller copy */}
    else if(value&&!existing.text.toLowerCase().includes(value.toLowerCase()))existing.text+=' '+value;
    current=existing;
   }else{current={number,text:value};steps.push(current);}
  }else if(current){
   if(line&&!current.text.toLowerCase().includes(line.toLowerCase()))current.text+=' '+line;
  }else if(line)loose.push(line);
 }
 steps.sort((a,b)=>a.number-b.number);
 // Attach a displaced continuation to the step it belongs to where possible.
 for(const fragment of [...loose]){
  if(/to the\b.*\bmixture|until combined|stir just until/i.test(fragment)){
   const target=steps.find(x=>/dry ingredients|butter mixture|mixture/i.test(x.text))||steps.find(x=>x.number===6);
   if(target){target.text=(target.text+' '+fragment).trim();loose.splice(loose.indexOf(fragment),1);}
  }else if(/cool in the pan|transfer to a rack/i.test(fragment)){
   const target=steps.find(x=>x.number===9)||steps[steps.length-1];
   if(target){target.text=(target.text+' '+fragment).trim();loose.splice(loose.indexOf(fragment),1);}
  }
 }
 const directions=[...loose,...steps.map(x=>x.number+'. '+x.text)].join('\n').trim();
 const nutrition=buckets.nutrition.join('\n').trim();
 const notes=buckets.notes.concat(buckets.source).join('\n').trim();
 const url=(source.match(/https?:\/\/[^\s)]+/i)||[])[0]||'';
 const extractedMeta=extractRecipeMeta(source);
const categories=[];
 if(/\bpizza\b/i.test(source))categories.push('Pizza');
 if(/\bsourdough\b/i.test(source))categories.push('Sourdough');
 if(!ingredients||!directions)throw new Error('The PDF was read, but I could not safely separate its Ingredients and Directions. Nothing was imported.');
 return {title,description,ingredients,directions,source:url,photo:images&&images[0]?images[0]:'',nutrition,yield:extractedMeta.yield,times:extractedMeta.times,categories};
}
async function pdfText(file){
 await loadOriginalImportModules();
 return window.MRBRecipeImportOCR.pdfText(file,null);
}
async function readImport(file){
 const isPdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
 if(isPdf){const extracted=await pdfText(file);return parseText(extracted.text,extracted.images||[])}
 const raw=await file.text();
 try{
  const parsed=JSON.parse(raw);
  const list=Array.isArray(parsed)?parsed:(Array.isArray(parsed.recipes)?parsed.recipes:[parsed]);
  const candidate=list.find(x=>x&&(x.title||x.name||x.ingredients||x.directions||x.instructions));
  if(!candidate)throw new Error('No recipe was found in that file.');
  return normalize(candidate);
 }catch(e){if(e instanceof SyntaxError)return parseText(raw);throw e}
}
function showImportPreview(r){
 const old=document.getElementById('recipeImportPreview');if(old)old.remove();
 const overlay=document.createElement('div');overlay.id='recipeImportPreview';overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto';
 const panel=document.createElement('div');panel.style.cssText='background:#211f1b;color:#f5f0e6;border:1px solid #665b48;border-radius:14px;padding:18px;width:min(720px,100%);max-height:92vh;overflow:auto';
 const title=document.createElement('h2');title.textContent='Review imported recipe';panel.append(title);
 const note=document.createElement('p');note.textContent='Check each field before importing. Nothing is added to your recipe collection until you choose Import.';panel.append(note);
 const fields=[['Title','title'],['Description','description'],['Ingredients','ingredients'],['Directions','directions'],['Yield / servings','yield'],['Preparation / cooking time','times'],['Source URL','source'],['Nutrition','nutrition']];
 const controls={};
 for(const [label,key] of fields){
  const wrap=document.createElement('div');wrap.style.margin='12px 0';
  const lab=document.createElement('label');lab.textContent=label;lab.style.cssText='display:block;margin-bottom:5px;font-weight:600';
  const el=(key==='title'||key==='yield'||key==='times'||key==='source')?document.createElement('input'):document.createElement('textarea');
  el.value=r[key]||'';el.style.cssText='box-sizing:border-box;width:100%;padding:10px;border-radius:8px;border:1px solid #756b5c;background:#141311;color:#fff;font:inherit';
  if(el.tagName==='TEXTAREA')el.rows=key==='ingredients'||key==='directions'?7:4;
  wrap.append(lab,el);panel.append(wrap);controls[key]=el;
 }
 if(r.photo){const photo=document.createElement('img');photo.src=r.photo;photo.alt='Recipe photo extracted from PDF';photo.style.cssText='display:block;max-width:100%;max-height:220px;object-fit:contain;border-radius:10px;margin:10px 0';panel.insertBefore(photo,panel.children[2]||null);}
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:10px;justify-content:flex-end;position:sticky;bottom:-18px;background:#211f1b;padding:12px 0 0';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.className=app==='kitchen'?'action':'btn';cancel.onclick=()=>overlay.remove();
 const apply=document.createElement('button');apply.type='button';apply.textContent='Import into Recipe';apply.className=app==='kitchen'?'action primary':'btn primary';
 apply.onclick=()=>{const result={photo:r.photo||'',categories:r.categories||[]};for(const key of Object.keys(controls))result[key]=controls[key].value;if(!result.title.trim()||!result.ingredients.trim()||!result.directions.trim()){alert('Title, ingredients and directions are required. Please correct the preview first.');return}fillEditor(result);overlay.remove();alert('Recipe imported into the editor. Review it and tap Save Recipe.')};
 actions.append(cancel,apply);panel.append(actions);overlay.append(panel);document.body.append(overlay);
}
function field(label,id,type='textarea'){
 const wrap=document.createElement('div');wrap.className='field';
 const l=document.createElement('label');l.textContent=label;l.htmlFor=id;
 const el=document.createElement(type==='textarea'?'textarea':'input');el.id=id;
 if(type!=='textarea')el.type='text';
 wrap.append(l,el);return wrap;
}
function addImportControl(host,existingSelector){
 if(!host||host.querySelector('[data-recipe-import-control]'))return;
 const box=document.createElement('div');box.dataset.recipeImportControl='1';box.className='field';
 const button=document.createElement('button');button.type='button';button.className=app==='kitchen'?'action':'btn';button.textContent='📥 Import PDF Recipe';
 const note=document.createElement('div');note.className='muted small';note.textContent='Choose a text-based recipe PDF. Review and correct the extracted fields before importing.';
 const input=document.createElement('input');input.type='file';input.accept='.pdf,application/pdf';input.style.display='none';
 button.addEventListener('click',()=>input.click());
 input.addEventListener('change',async()=>{const file=input.files&&input.files[0];if(!file)return;button.disabled=true;button.textContent='Reading PDF…';try{const recipe=await readImport(file);showImportPreview(recipe)}catch(e){alert('Could not read this PDF: '+(e.message||'Unsupported PDF.'))}finally{button.disabled=false;button.textContent='📥 Import PDF Recipe';input.value=''}});
 box.append(button,note,input);host.insertBefore(box,host.firstChild);
}
function setVal(id,v){const el=$(id);if(el)el.value=v??''}
function fillEditor(r){
 if(app==='kitchen'){
  setVal('eTitle',r.title);setVal('eDescription',r.description);setVal('eIngredients',r.ingredients);setVal('eDirections',r.directions);setVal('eYield',r.yield);setVal('eTimes',r.times);setVal('eNutrition',r.nutrition);setVal('eSource',r.source);setVal('ePhoto',r.photo);
  if($('eCategory'))$('eCategory').value=(r.categories||[]).join(', ');
  if($('eSection')&&r.section)$('eSection').value=r.section==='Meals'?'Cooking':r.section;
 }else if(app==='sourdough'){
  if(typeof selected!=='undefined'&&selected){Object.assign(selected,{title:r.title,description:r.description,ingredients:r.ingredients,directions:r.directions,websiteLink:r.source,photo:r.photo,nutrition:r.nutrition,yield:r.yield,times:r.times,categories:r.categories.length?r.categories:selected.categories});}
  if(typeof go==='function')go('edit',false);
 }else{
  setVal('rName',r.title);setVal('rDesc',r.description);setVal('rIngredients',r.ingredients);setVal('rDirections',r.directions);setVal('rSource',r.source);setVal('rYield',r.yield);setVal('rTimes',r.times);setVal('rNutrition',r.nutrition);
  if($('rType')&&r.type)$('rType').value=r.type;
  if(typeof currentRecipePhoto!=='undefined')currentRecipePhoto=r.photo;
  if(app==='smoking'&&typeof updatePhotoPreview==='function')updatePhotoPreview();
  if(app==='brewing'&&typeof updateBrewingPhotoPreview==='function')updateBrewingPhotoPreview();
 }
}
function addEditorExtras(){
 if(app==='kitchen'){
  const host=document.querySelector('#editor .detail');if(!host)return;
  if(!$('eTimes')){const f=field('Preparation / cooking time','eTimes','input');const anchor=$('eYield')?.closest('.field');(anchor?.parentNode||host).insertBefore(f,anchor?.nextSibling||null)}
  if(!$('eNutrition')){const f=field('Nutrition (calories, protein, carbohydrates, fat, sugar)','eNutrition');f.querySelector('textarea').placeholder='Calories: … kcal\nProtein: … g\nFat: … g\nSugar: … g';const save=host.querySelector('[onclick*="saveRecipe"]');host.insertBefore(f,save||null)}
  addImportControl(host,null);
 }else if(app==='sourdough'){
  const host=$('app')?.querySelector('.card');if(!host||!$('rt'))return;
  if(!$('ryield')){const f=field('Yield / servings','ryield','input');const anchor=$('rn')?.closest('.field');host.insertBefore(f,anchor||null)}
  if(!$('rtimes')){const f=field('Preparation / fermentation / bake time','rtimes','input');const anchor=$('rn')?.closest('.field');host.insertBefore(f,anchor||null)}
  if(!$('rnutrition')){const f=field('Nutrition (calories, protein, fat, sugar)','rnutrition');f.querySelector('textarea').placeholder='Calories: … kcal\nProtein: … g\nFat: … g\nSugar: … g';const save=host.querySelector('[onclick*="saveRecipe"]');host.insertBefore(f,save||null)}
  addImportControl(host,null);
  if(selected){setVal('ryield',selected.yield);setVal('rtimes',selected.times);setVal('rnutrition',selected.nutrition)}
 }else{
  const save=$('saveRecipeBtn')||document.querySelector('#recipeEditor [onclick*="saveRecipe"]')||document.querySelector('#recipes [onclick*="saveRecipe"]');
  const host=save?.parentElement;if(!host)return;
  if(!$('rYield')){const f=field('Yield / batch size','rYield','input');host.insertBefore(f,save)}
  if(!$('rTimes')){const f=field('Preparation / fermentation / cook time','rTimes','input');host.insertBefore(f,save)}
  if(!$('rNutrition')){const f=field('Nutrition (calories, protein, fat, sugar)','rNutrition');f.querySelector('textarea').placeholder='Calories: … kcal\nProtein: … g\nFat: … g\nSugar: … g';host.insertBefore(f,save)}
  addImportControl(host,'recipeFile');
 }
}
function metaSection(host,r){
 if(!host||host.querySelector('[data-recipe-meta-upgrade]'))return;
 const parts=[];const yieldText=cleanRecipeYield(r?.yield||r?.servings);if(yieldText)parts.push('Yield: '+yieldText);const timeText=normalizeRecipeTimes(recipeTimeSource(r));if(timeText)parts.push('Time: '+timeText);
 if(!parts.length)return;
 const sec=document.createElement('section');sec.dataset.recipeMetaUpgrade='1';sec.className=app==='kitchen'?'detail':'recipe-section panel';
 const h=document.createElement('h3');h.textContent='Yield & timing';const body=document.createElement('div');body.className='recipe-content';body.textContent=parts.join(' · ');sec.append(h,body);host.appendChild(sec);
}
function nutritionValues(raw){
 let text=String(raw||'').trim(),obj=null;
 try{obj=JSON.parse(text)}catch(e){}
 const aliases={calories:['calories','energy'],protein:['protein'],fat:['fat','total fat'],carbohydrates:['carbohydrates','carbs','total carbohydrate'],sugar:['sugar','sugars']};
 const values={};
 if(obj&&typeof obj==='object'){
  for(const key of Object.keys(aliases)){const found=Object.keys(obj).find(k=>aliases[key].includes(k.toLowerCase()));if(found!==undefined)values[key]=String(obj[found]);}
 }else{
  for(const line of text.split(/\n/)){const m=line.match(/^\s*(Calories|Protein|Carbohydrates|Carbs|Fat|Total Fat|Sugar|Sugars)\s*[:\-]\s*(.+)$/i);if(m){const k=/^calories$/i.test(m[1])?'calories':/^protein$/i.test(m[1])?'protein':/^carb/i.test(m[1])?'carbohydrates':/^fat/i.test(m[1])?'fat':'sugar';values[k]=m[2].trim()}}
 }
 return values;
}

function nutritionApiKey(){try{return localStorage.getItem('tbk_usda_fdc_api_key')||''}catch(e){return ''}}
function saveNutritionForRecipe(r,value){
 r.nutrition=value;
 try{
  if(app==='kitchen'&&typeof persist==='function')persist();
  else if(app==='sourdough'&&typeof save==='function')save();
  else if((app==='smoking'||app==='brewing')&&typeof getRecipes==='function'&&typeof setRecipes==='function'){const list=getRecipes();const id=app==='smoking'?currentRecipeId:selectedBrewingRecipeId;const target=list.find(x=>String(x.id)===String(id));if(target)target.nutrition=value;setRecipes(list)}
 }catch(e){console.warn('Nutrition save failed',e)}
}
function nutritionButton(text,fn){
 const b=document.createElement('button');b.type='button';b.className=app==='kitchen'?'action':'btn';b.textContent=text;b.style.cssText='margin:8px 8px 0 0';b.addEventListener('click',fn);return b;
}
function ingredientLines(raw){
 return String(raw||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').trim()).filter(x=>x.length>1);
}
function ingredientQuantity(line,perUnitMultiplier=1){
 let raw=String(line||'').trim();
 const fractionMap={'½':'0.5','¼':'0.25','¾':'0.75','⅓':'0.333333','⅔':'0.666667','⅛':'0.125','⅜':'0.375','⅝':'0.625','⅞':'0.875'};
 if(app==='kitchen'){
  raw=raw.replace(/^([½¼¾⅓⅔⅛⅜⅝⅞])(?=\s)/,x=>fractionMap[x]);
  const per=raw.match(/\((½|¼|¾|⅓|⅔|⅛|⅜|⅝|⅞|\d+(?:\.\d+)?|\d+\/\d+)\s*(tsp|teaspoons?|tbsp|tablespoons?|g|grams?|ml)\s+per\s+(?:compartment|mould|cup)\)/i);
  if(per){
   const qty=fractionMap[per[1]]||per[1],food=raw.replace(/\s*\([^)]*\)/g,'').replace(/,\s*for\b.*$/i,'').trim();
   const parsed=ingredientQuantity(qty+' '+per[2]+' '+food);
   if(parsed.grams!==null)parsed.grams*=Math.max(1,Number(perUnitMultiplier)||1);
   return parsed;
  }
 }
 const plus=raw.match(/^(.+?)\s*\+\s*(.+)$/);
 if(plus){
  const right=ingredientQuantity(plus[2]);
  const left=ingredientQuantity(plus[1]+' '+(right.food||''));
  if(left.grams!==null&&right.grams!==null)return {food:right.food,grams:left.grams+right.grams,unit:'combined',quantity:null};
  return {food:right.food,grams:null,unit:'combined',quantity:null};
 }
 const m=raw.match(/^\s*(?:(\d+(?:\.\d+)?)\s+)?(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(g|grams?|kg|kilograms?|oz|ounces?|lb|lbs|pounds?|ml|millilit(?:er|re)s?|liters?|litres?|l(?![a-z])|cups?|c|tbsp|tablespoons?|tb|tbs|tsp|teaspoons?|t|sticks?|large|medium|small)?\.?\s*(.*)$/i);
 if(!m)return {food:raw,grams:null,unit:'',quantity:null};
 const multiplier=m[1]?Number(m[1]):1;
 const n=amountNumber(m[2])*multiplier;
 let u=(m[3]||'').toLowerCase();
 if(u==='c')u='cup';if(['t','tb','tbs'].includes(u))u='tbsp';
 if(app==='kitchen'&&u.startsWith('stick'))u='stick';
 const food=m[4].replace(/^\s*(?:of\s+)?/i,'').trim()||raw;
 let grams=null;
 if(app==='kitchen'&&u==='stick'&&/butter|margarine/i.test(food))grams=n*113.4;
 else if(/^g|gram/.test(u))grams=n;
 else if(u==='kg'||u.startsWith('kilo'))grams=n*1000;
 else if(u==='oz'||u.startsWith('ounce'))grams=n*28.3495;
 else if(['lb','lbs'].includes(u)||u.startsWith('pound'))grams=n*453.592;
 else if(u==='ml'||u.startsWith('millilit'))grams=n;
 else if(u==='l'||u.startsWith('liter')||u.startsWith('litre'))grams=n*1000;
 else {
  const f=food.toLowerCase();
  const known=[
   [/all.?purpose flour|plain flour|bread flour|whole wheat flour|flour/,120,8,2.7],
   [/granulated sugar|white sugar|caster sugar|\bsugar\b/,200,12.5,4.2],[/active dry yeast|instant yeast|bread machine yeast|yeast/,120,7.5,2.5],
   [/brown sugar/,220,13.8,4.6],
   [/cinnamon/,132,8.25,2.75],[/powdered sugar|icing sugar|confectioners/,120,7.5,2.5],
   [/rolled oats|oats/,90,5.6,1.9],[/cocoa powder/,85,5.3,1.8],
   [/butter|margarine/,227,14.2,4.7],[/milk powder|dry milk/,120,7.5,2.5],[/milk|buttermilk|cream/,240,15,5],
   [/water|juice|broth|stock|wine|vinegar/,237,14.8,4.9],
   [/vegetable oil|beef dripping|dripping|olive oil|canola oil|coconut oil|oil/,218,13.6,4.5],
   [/honey|maple syrup/,340,21,7],[/kosher salt/,220,13.8,4.6],[/salt/,288,18,6],
   [/baking powder|baking soda/,192,12,4],[/vital wheat gluten/,120,7.5,2.5],[/milk powder|dry milk/,120,7.5,2.5],[/cornstarch|corn flour/,128,8,2.7],
   [/shredded cheese|cheese|chocolate chips/,113,7,2.3],[/rice/,185,11.6,3.9],
   [/peanut butter/,258,16,5.3],[/vanilla extract/,4.2,0.26,0.09],[/walnuts?/,120,7.5,2.5],[/raisins?/,165,10.3,3.4],[/sour cream|yogurt/,245,15.3,5.1]
  ];
  const match=known.find(([re])=>re.test(f));
  if(match){const [_,cup,tbsp,tsp]=match;
   if(u.startsWith('cup'))grams=n*cup;
   else if(u.startsWith('tbsp')||u.startsWith('tablespoon'))grams=n*tbsp;
   else if(u.startsWith('tsp')||u.startsWith('teaspoon'))grams=n*tsp;
  }
  if(grams===null&&/^(?:large|medium|small)$/.test(u)){
   const factor=u==='large'?1:u==='medium'?.85:.7;
   if(/egg/.test(f))grams=n*50*factor;
   else if(/banana/.test(f))grams=n*118*factor;
   else if(/lemon|lime/.test(f))grams=n*60*factor;
   else if(/apple/.test(f))grams=n*182*factor;
  }
  if(grams===null&&!u){
   const countWeights=[
    [/\beggs?\b/,50],[/\bcloves? garlic\b/,3],[/\bgarlic cloves?\b/,3],
    [/\bonions?\b/,110],[/\bshallots?\b/,25],[/\bcarrots?\b/,61],
    [/\bcelery stalks?\b/,40],[/\btomatoes?\b/,123],[/\bpotatoes?\b/,173],
    [/\bbananas?\b/,118],[/\bapples?\b/,182],[/\blemons?\b/,58],[/\blimes?\b/,67],
    [/\bjalapenos?\b/,14],[/\bpeppers?\b/,120],[/\bslices? bacon\b/,8],
    [/\bbacon slices?\b/,8],[/\bslices? bread\b/,30],[/\bbread slices?\b/,30],
    [/\bsprigs? thyme\b/,1],[/\bbay leaves?\b/,0.5],[/\bsausages?\b/,75],
    [/\bchicken breasts?\b/,175],[/\bchicken thighs?\b/,120],[/\bshrimp\b/,6]
   ];
   const found=countWeights.find(([re])=>re.test(f));if(found)grams=n*found[1];
  }
 }
 return {food,grams,unit:u,quantity:n};
}
function localNutritionProfile(food){
 const f=String(food||'').toLowerCase().replace(/\([^)]*\)/g,' ').replace(/\b(chopped|diced|minced|sliced|fresh|dried|ground|grated|packed|softened|melted|room temperature|warm|cold|large|medium|small)\b/g,' ').replace(/\s+/g,' ').trim();
 const rows=[
  [/^water$|warm water|cold water/,0,0,0,0,0],
  [/all.?purpose flour|plain flour|bread flour|whole wheat flour|\bflour\b/,364,10.3,76.3,1,0.3],
  [/vital wheat gluten/,370,75.2,13.8,1.9,0],
  [/whole milk powder/,496,26.3,38.4,26.7,38.4],
  [/milk powder|dry milk|nonfat dry milk/,360,36.2,51.98,0.8,51.98],
  [/active dry yeast|instant yeast|bread machine yeast|\byeast\b/,325,40.4,41.2,7.6,0],
  [/granulated sugar|white sugar|caster sugar|\bsugar\b/,387,0,100,0,100],
  [/honey/,304,0.3,82.4,0,82.1],
  [/vegetable oil|beef dripping|dripping|canola oil|olive oil|sunflower oil|avocado oil|corn oil|oil/,884,0,0,100,0],
  [/butter|margarine/,717,0.9,0.1,81.1,0.1],
  [/kosher salt|sea salt|table salt|\bsalt\b|baking soda|bicarbonate of soda/,0,0,0,0,0],
  [/baking powder/,53,0,27.7,0,0],
  [/rolled oats|oatmeal|\boats\b/,389,16.9,66.3,6.9,0.9],
  [/cocoa powder|unsweetened cocoa/,228,19.6,57.9,13.7,1.8],
  [/brown sugar/,380,0.1,98.1,0,97],
  [/powdered sugar|icing sugar|confectioners sugar/,389,0,100,0,100],
  [/cornstarch|corn starch|cornflour/,381,0.3,91.3,0.1,0],
  [/rice flour/,366,5.9,80.1,1.4,0.1],
  [/almond flour|ground almonds/,571,21.2,21.6,50,4.4],
  [/peanut butter/,588,25,20,50,9],
  [/cream cheese/,342,6.2,4.1,34.9,3.2],
  [/cheddar|mozzarella|parmesan|\bcheese\b/,402,25,1.3,33.1,0.5],
  [/buttermilk/,40,3.3,4.8,1,4.8],
  [/whole milk|\bmilk\b/,61,3.2,4.8,3.3,5.1],
  [/heavy cream|whipping cream/,340,2.8,2.8,36.1,2.9],
  [/plain yogurt|greek yogurt|yogurt/,97,9,3.9,5,3.6],
  [/sour cream/,198,2.4,4.6,19.4,3.4],
  [/egg whites?/,52,10.9,0.7,0.2,0.7],
  [/\beggs?\b/,143,12.6,0.7,9.5,0.4],
  [/bananas?/,89,1.1,22.8,0.3,12.2],
  [/apples?/,52,0.3,13.8,0.2,10.4],
  [/blueberries/,57,0.7,14.5,0.3,10],
  [/strawberries/,32,0.7,7.7,0.3,4.9],
  [/lemon juice|lime juice/,25,0.4,8.6,0.2,2.5],
  [/tomato paste/,82,4.3,18.9,0.5,12.2],
  [/tomatoes?/,18,0.9,3.9,0.2,2.6],
  [/onions?/,40,1.1,9.3,0.1,4.2],
  [/garlic/,149,6.4,33.1,0.5,1],
  [/carrots?/,41,0.9,9.6,0.2,4.7],
  [/potatoes?/,77,2,17.5,0.1,0.8],
  [/bell pepper|\bpeppers?\b/,31,1,6,0.3,4.2],
  [/chicken breast|chicken/,120,22.5,0,2.6,0],
  [/ground beef|beef/,250,26,0,15,0],
  [/pork/,242,27,0,14,0],
  [/bacon/,541,37,1.4,42,0],
  [/salmon/,208,20.4,0,13.4,0],
  [/shrimp/,99,24,0.2,0.3,0],
  [/walnuts?/,654,15.2,13.7,65.2,2.6],
  [/raisins?/,299,3.1,79.2,0.5,59.2],
  [/black pepper|cinnamon|paprika|oregano|basil|thyme|rosemary|cumin|chili powder|seasoning|spice/,250,10,50,5,2],
  [/vanilla extract/,288,0.1,12.7,0.1,12.6],
  [/water/,0,0,0,0,0]
 ];
 const hit=rows.find(([re])=>re.test(f));
 return hit?{calories:hit[1],protein:hit[2],carbohydrates:hit[3],fat:hit[4],sugar:hit[5]}:null;
}
function nutritionMatchScore(query,description){
 const clean=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!['fresh','raw','chopped','sliced','diced','large','medium','small','organic'].includes(w));
 const q=[...new Set(clean(query))],d=new Set(clean(description));
 if(!q.length)return 0;
 return q.filter(w=>d.has(w)).length/q.length;
}
async function usdaJson(url,options){
 const response=await fetch(url,options);
 if(!response.ok){let msg='USDA request failed ('+response.status+').';try{const j=await response.json();msg=j.message||j.error||msg}catch(e){}throw new Error(msg)}
 return response.json();
}
const autoNutritionInFlight=new Set();
async function calculateRecipeNutrition(host,r){
 const section=()=>host?.querySelector('[data-nutrition-upgrade] .recipe-content');
 const fail=message=>{const body=section();if(body){body.textContent=message;body.style.whiteSpace='normal'}};
 const recipeTitle=String(r.title||r.name||'').trim().toLowerCase();
 const lines=ingredientLines(r.ingredients).filter(line=>line.toLowerCase()!==recipeTitle&&!/^(ingredients?|pizza dough)$/i.test(line));
 if(!lines.length){fail('No ingredient list was found for this recipe.');return}
 const servingInfo=recipeServingInfo(r),servings=servingInfo.count;
 const totals={calories:0,protein:0,carbohydrates:0,fat:0,sugar:0},ignored=[];
 let used=0;
 for(const line of lines){
  if(/\b(to taste|as needed|for garnish)\b/i.test(line))continue;
  const parsed=ingredientQuantity(line,servings);
  if(!parsed.food||!Number.isFinite(parsed.grams)||parsed.grams===null||parsed.grams<=0){ignored.push(line);continue}
  const profile=localNutritionProfile(parsed.food);
  if(!profile){ignored.push(line);continue}
  Object.keys(totals).forEach(k=>totals[k]+=profile[k]*parsed.grams/100);
  used++;
 }
 if(!used){fail('No ingredients could be matched to the built-in nutrition guide.');return}
 if(ignored.length){fail('Nutrition was not calculated because these ingredients need better quantity or food wording: '+ignored.join('; ')+'. No partial chart was saved.');return}
 const fmt=n=>Math.round(n*10)/10;
 const nutrition='Calories: '+Math.round(totals.calories/servings)+' kcal\nProtein: '+fmt(totals.protein/servings)+' g\nCarbohydrates: '+fmt(totals.carbohydrates/servings)+' g\nFat: '+fmt(totals.fat/servings)+' g\nSugar: '+fmt(totals.sugar/servings)+' g';
 r.nutritionAutoSignature=nutritionInputSignature(r);r.nutritionAutoGenerated=true;
 saveNutritionForRecipe(r,nutrition);
 const old=host?.querySelector('[data-nutrition-upgrade]');if(old)old.remove();if(host)nutritionSection(host,r);
}
function queueAutomaticNutrition(host,r){
 if(!r)return;
 const currentSignature=nutritionInputSignature(r);
 if(r.nutritionAutoGenerated===true&&r.nutritionAutoSignature===currentSignature&&nutritionValues(r.nutrition).calories!==undefined)return;
 const id=String(r.id??r.title??r.name??'recipe');if(autoNutritionInFlight.has(id))return;
 autoNutritionInFlight.add(id);
 const sec=host?.querySelector('[data-nutrition-upgrade]'),body=sec?.querySelector('.recipe-content');
 if(body){body.textContent='Calculating nutrition automatically from the ingredients…';body.style.whiteSpace='normal'}
 try{calculateRecipeNutrition(host,r)}finally{autoNutritionInFlight.delete(id)}
}
function manageNutritionKey(){
 const current=nutritionApiKey();
 const value=prompt('Enter your USDA FoodData Central API key. It is stored only in this browser on this device and is not written into the GitHub app files.\n\nGet a free key at https://fdc.nal.usda.gov/api-key-signup.html\n\nLeave blank to remove the saved key.',current);
 if(value===null)return;
 try{if(value.trim())localStorage.setItem('tbk_usda_fdc_api_key',value.trim());else localStorage.removeItem('tbk_usda_fdc_api_key');alert(value.trim()?'USDA API key saved on this device.':'Saved USDA API key removed.')}catch(e){alert('This browser would not allow the key to be saved.')}
}
function cleanRecipeYield(raw){
 return String(raw||'').trim().replace(/\s+(?=(?:Prep(?:aration)?(?:\s+Time)?|Time|Bake|Cook(?:ing)?(?:\s+Time)?|Oven|Total)\s*:).*/i,'').replace(/[·|;, ]+$/g,'').trim();
}
function recipeTimeSource(r){
 const raw=String(r?.yield||'');
 const embedded=raw.match(/\s+(?=(?:Prep(?:aration)?(?:\s+Time)?|Time|Bake|Cook(?:ing)?(?:\s+Time)?|Oven)\s*:)(.*)$/i);
 return r?.times||r?.time||(embedded?embedded[1]:'');
}
function recipeServingInfo(r){
 const raw=cleanRecipeYield(r?.yield||r?.servings||r?.servingSize||r?.serving_size||'');
 let m=raw.match(/(?:yield|serves?|makes?|servings?)\s*[:=-]?\s*(\d+(?:\.\d+)?)(?:\s+(.+))?/i);
 if(!m)m=raw.match(/^(\d+(?:\.\d+)?)\s+(.+)$/i);
 if(!m&&/^\d+(?:\.\d+)?$/.test(raw))m=[raw,raw,'servings'];
 const count=m?Math.max(1,Number(m[1])):1;
 let unit=m&&m[2]?m[2].trim().replace(/[.,;]+$/,''):'serving';
 unit=unit.replace(/^(?:of\s+)/i,'');
 if(count===1)unit=unit.replace(/s$/i,'');
 return {count,label:count===1?unit:'1 '+unit.replace(/s$/i,'')};
}
function nutritionInputSignature(r){
 return JSON.stringify({ingredients:String(r?.ingredients||''),yield:String(r?.yield||r?.servings||r?.servingSize||r?.serving_size||'')});
}
function normalizeRecipeTimes(raw){
 let value=String(raw||'').trim().replace(/^Time\s*:\s*/i,'');
 value=value.split(/\s*[·|;]\s*Time\s*:\s*/i)[0].trim();
 const capture=(label,next)=>{const re=new RegExp('(?:^|\\s)'+label+'\\s*:\\s*(.*?)(?=\\s+(?:'+next+')\\s*:|$)','i');const m=value.match(re);return m?m[1].trim().replace(/[·|;, ]+$/g,''):''};
 const parts=[];
 const prep=capture('Prep(?:aration)?(?:\\s+Time)?','Bake|Cook|Oven|Total');
 const bake=capture('Bake','Oven|Total');
 const cook=capture('Cook(?:ing)?(?:\\s+Time)?','Oven|Total');
 const oven=capture('Oven','Total');
 if(prep)parts.push('Prep: '+prep);
 if(bake)parts.push('Bake: '+bake);else if(cook)parts.push('Cook: '+cook);
 if(oven)parts.push('Oven: '+oven);
 return parts.length?parts.join(' · '):value;
}
function nutritionSection(host,r){
 if(!host||host.querySelector('[data-nutrition-upgrade]'))return;
 const sec=document.createElement('section');sec.dataset.nutritionUpgrade='1';sec.className=app==='kitchen'?'detail':'recipe-section panel';
 const h=document.createElement('h3');h.textContent='Nutrition & Calories';const body=document.createElement('div');body.className='recipe-content';
 const values=nutritionValues(r.nutrition),labels=[['calories','Calories'],['protein','Protein'],['carbohydrates','Carbohydrates'],['fat','Fat'],['sugar','Sugar']];
 const present=labels.filter(([key])=>values[key]!==undefined);
 if(present.length){
  const note=document.createElement('p');note.className='muted small';note.textContent='Estimated nutrition per serving.';body.appendChild(note);
  const table=document.createElement('table');table.style.cssText='width:100%;border-collapse:collapse';
  present.forEach(([key,label])=>{const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.textContent=label;th.style.cssText='text-align:left;padding:8px;border-bottom:1px solid var(--line)';td.textContent=values[key];td.style.cssText='text-align:right;padding:8px;border-bottom:1px solid var(--line)';tr.append(th,td);table.appendChild(tr)});
  body.appendChild(table);
  const serving=document.createElement('p');serving.className='muted small';serving.textContent='Serving size: '+recipeServingInfo(r).label+(recipeServingInfo(r).count>1?' (1 of '+recipeServingInfo(r).count+')':'');body.appendChild(serving);
 }else{body.style.whiteSpace='pre-wrap';body.textContent='Nutrition will calculate automatically from the ingredients.'}
 const actions=document.createElement('div');actions.style.cssText='margin-top:12px';const status=document.createElement('p');status.className='muted small';status.style.cssText='margin-top:7px';status.textContent='Estimated automatically from ingredient quantities using the built-in nutrition guide. No API key or internet lookup required.';actions.appendChild(status);body.appendChild(actions);
 sec.append(h,body);host.appendChild(sec);
}
function amountNumber(s){
 const x=String(s).trim(),m=x.match(/^(\d+)\s+(\d+)\/(\d+)$/);if(m)return +m[1]+(+m[2]/+m[3]);
 const f=x.match(/^(\d+)\/(\d+)$/);if(f)return +f[1]/+f[2];
 return Number(x);
}
function scaledAmount(n){return (Math.round(n*1000)/1000).toString()}
function scaleIngredientLine(line,factor){
 const re=/^(\s*)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?=\s|$)/;
 const m=String(line).match(re);if(!m)return line;
 const n=amountNumber(m[2]);if(!Number.isFinite(n))return line;
 return m[1]+scaledAmount(n*factor)+String(line).slice(m[0].length);
}
function scaleRecipeSection(host,r){
 if(!host||host.querySelector('[data-recipe-scale]')||!r?.ingredients)return;
 const heads=[...host.querySelectorAll('h3')],heading=heads.find(x=>x.textContent.trim().toLowerCase()==='ingredients');
 if(!heading)return;
 const body=heading.nextElementSibling;if(!body)return;
 const original=String(r.ingredients),baseText=String(r.yield||r.servings||'');
 const match=baseText.match(/\d+(?:\.\d+)?/),base=match?Math.max(.01,Number(match[0])):1;
 const panel=document.createElement('div');panel.dataset.recipeScale='1';panel.style.cssText='margin:12px 0 8px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2,transparent)';
 const label=document.createElement('strong');label.textContent='Scale recipe';label.style.cssText='display:block;margin-bottom:8px;color:var(--gold2,var(--gold))';
 const row=document.createElement('div');row.style.cssText='display:flex;gap:7px;flex-wrap:wrap;align-items:center';
 const select=document.createElement('select');select.setAttribute('aria-label','Recipe scale');select.style.cssText='max-width:150px;min-width:110px;background:var(--bg,#171513);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:8px';
 [['0.5','½×'],['0.75','¾×'],['1','1× Original'],['1.5','1½×'],['2','2×'],['3','3×'],['4','4×'],['custom','Custom']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.appendChild(o)});
 select.value='1'; // Always open recipes at their original 1:1 quantities.
 const custom=document.createElement('input');custom.type='number';custom.min='.01';custom.step='any';custom.value='1';custom.placeholder='Multiplier';custom.setAttribute('aria-label','Custom multiplier');custom.style.cssText='width:105px;background:var(--bg,#171513);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:8px;display:none';
 const summary=document.createElement('div');summary.className='muted small';summary.style.cssText='margin-top:8px';
 const render=()=>{let factor=select.value==='custom'?Number(custom.value):Number(select.value);if(!Number.isFinite(factor)||factor<=0){summary.textContent='Enter a multiplier greater than zero.';return}body.textContent=factor===1?original:original.split(/\r?\n/).map(line=>scaleIngredientLine(line,factor)).join('\n');summary.textContent='Showing '+scaledAmount(base*factor)+' × the original yield. Original saved recipe is unchanged.'};
 select.addEventListener('change',()=>{custom.style.display=select.value==='custom'?'inline-block':'none';render()});custom.addEventListener('input',render);
 row.append(select,custom);panel.append(label,row,summary);heading.parentNode.insertBefore(panel,body);render();
}
function printRecipe(r){
 if(!r)return;
 const title=r.title||r.name||'Recipe',source=r.websiteLink||r.source||'';
 const w=window.open('','_blank');
 if(!w){alert('Allow pop-ups to print or save this recipe as a PDF.');return}
 const section=(name,value)=>'<section><h2>'+esc(name)+'</h2><div>'+esc(value||'')+'</div></section>';
 const sourceSection='<section><h2>Source</h2><div>'+(source?'<a href="'+esc(source)+'">'+esc(source)+'</a>':'Not provided')+'</div></section>';
 const photo=r.photo?'<img class="photo" src="'+esc(r.photo)+'" alt="'+esc(title)+'">':'';
 const nutrition=r.nutrition?section('Nutrition chart',r.nutrition):'';
 const meta=[cleanRecipeYield(r.yield||r.servings),normalizeRecipeTimes(recipeTimeSource(r))].filter(Boolean).join(' · ');
 const autoPrint='<script>window.onload=function(){window.print()}</script>';
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font:15px Arial,sans-serif;color:#222;max-width:760px;margin:28px auto;padding:0 22px}h1{font:700 28px Georgia,serif;margin:0 0 8px}.photo{width:100%;max-height:360px;object-fit:cover;margin:12px 0 18px;border-radius:8px}section{margin:18px 0;break-inside:avoid}h2{font:700 18px Georgia,serif;border-bottom:1px solid #aaa;padding-bottom:5px}section div{white-space:pre-wrap;line-height:1.5}a{color:#174ea6;overflow-wrap:anywhere}.meta{color:#555;margin:4px 0 14px}@media print{body{margin:0 auto}.photo{max-height:300px}}</style></head><body><h1>'+esc(title)+'</h1><div class="meta">'+esc(meta)+'</div>'+photo+section('Description',r.description)+section('Ingredients',r.ingredients)+section('Directions',r.directions||r.instructions)+sourceSection+nutrition+autoPrint+'</body></html>');
 w.document.close();
}
function addPrintButton(host,r,selector){
 if(!host||host.querySelector('[data-print-recipe]'))return;
 const b=document.createElement('button');b.type='button';b.className=app==='kitchen'?'action':'btn';b.textContent='🖨 Print / Save PDF';b.dataset.printRecipe='1';b.addEventListener('click',()=>printRecipe(r));
 const target=selector?host.querySelector(selector):null;(target||host).appendChild(b);
}
function kitchenStyleDetail(host,r,kind){
 if(!host||!r||host.dataset.kitchenLayout==='1')return;
 const back=host.querySelector('.back');
 const actions=host.querySelector('.recipe-actions')||host.querySelector('.toolbar');
 const photo=r.photo||'';
 host.innerHTML='';
 if(back)host.appendChild(back);
 if(photo){const img=document.createElement('img');img.src=photo;img.alt=r.title||r.name||'Recipe photo';img.style.cssText='width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin:10px 0';host.appendChild(img)}
 const title=document.createElement('h2');title.className='recipeTitle';title.textContent=r.title||r.name||'Recipe';host.appendChild(title);
 const desc=r.description||'';if(desc){const p=document.createElement('p');p.textContent=desc;host.appendChild(p)}
 const meta=[r.yield||r.servings,r.times||r.time].filter(Boolean).join(' · ');if(meta){const p=document.createElement('p');p.className='muted';p.textContent=meta;host.appendChild(p)}
 if(actions)host.appendChild(actions);
 const add=(label,value)=>{if(!value||!String(value).trim())return;const h=document.createElement('h3');h.textContent=label;h.style.cssText='margin:18px 0 7px;color:var(--gold2,#e8c36d)';const body=document.createElement('div');body.className='bodytext';body.textContent=String(value);body.style.cssText='white-space:pre-wrap;line-height:1.6;padding-bottom:4px';host.append(h,body)};
 add('Ingredients',r.ingredients);
 add('Directions',r.directions||r.instructions);
 if(r.notes)add('Notes',r.notes);
 const source=r.websiteLink||r.source||'';if(source){const h=document.createElement('h3');h.textContent='Source';h.style.cssText='margin:18px 0 7px;color:var(--gold2,#e8c36d)';const a=document.createElement('a');a.href=source;a.textContent=source;a.target='_blank';a.rel='noopener';a.style.cssText='color:var(--gold2,#e8c36d);overflow-wrap:anywhere';host.append(h,a)}
 host.dataset.kitchenLayout='1';
}
function upgradeDetail(){
 if(app==='kitchen'){
  const r=typeof recipes!=='undefined'&&recipes.find(x=>x.id===currentId);const host=$('recipeDetail');if(!r||!host)return;
  [...host.children].filter(el=>el.tagName==='P'&&/^Yield:/i.test(el.textContent.trim())).forEach(el=>el.remove());
  metaSection(host,r);nutritionSection(host,r);queueAutomaticNutrition(host,r);scaleRecipeSection(host,r);addPrintButton($('detail')?.querySelector('.sectionhead .actions')||host,r,null);
 }else if(app==='sourdough'){
  const r=typeof selected!=='undefined'?selected:null,host=$('app');if(!r||!host||!host.querySelector('.recipeTitle'))return;
  kitchenStyleDetail(host,r,'sourdough');metaSection(host,r);nutritionSection(host,r);queueAutomaticNutrition(host,r);scaleRecipeSection(host,r);addPrintButton(host,r,'.toolbar');
 }else if(app==='smoking'){
  const r=typeof getRecipes==='function'?getRecipes().find(x=>String(x.id)===String(currentRecipeId)):null,host=$('recipeDetailBody');if(!r||!host)return;
  kitchenStyleDetail(host,r,'smoking');metaSection(host,r);nutritionSection(host,r);queueAutomaticNutrition(host,r);scaleRecipeSection(host,r);addPrintButton(host,r,'.recipe-actions');
 }else if(app==='brewing'){
  const r=typeof getRecipes==='function'?getRecipes().find(x=>String(x.id)===String(selectedBrewingRecipeId)):null,host=$('recipeDetailBody');if(!r||!host)return;
  kitchenStyleDetail(host,r,'brewing');metaSection(host,r);nutritionSection(host,r);queueAutomaticNutrition(host,r);scaleRecipeSection(host,r);addPrintButton(host,r,'.recipe-actions');
 }
}
function installHooks(){
 if(app==='kitchen'){
  const originalOpen=window.openRecipe;if(typeof originalOpen==='function'&&!originalOpen.__recipeUpgrade){const wrapped=function(id){originalOpen(id);setTimeout(upgradeDetail,0)};wrapped.__recipeUpgrade=true;window.openRecipe=wrapped;}
  const originalSave=window.saveRecipe;if(typeof originalSave==='function'&&!originalSave.__recipeUpgrade){const wrapped=function(){const n=$('eNutrition')?.value||'',t=$('eTimes')?.value||'';originalSave();const r=typeof recipes!=='undefined'&&recipes.find(x=>x.id===currentId);if(r){r.nutrition=n;r.times=t;persist();window.openRecipe(currentId)}};wrapped.__recipeUpgrade=true;window.saveRecipe=wrapped;}
  const originalEdit=window.editCurrent;if(typeof originalEdit==='function'&&!originalEdit.__recipeUpgrade){const wrapped=function(){originalEdit();const r=recipes.find(x=>x.id===currentId);setVal('eNutrition',r?.nutrition);setVal('eTimes',r?.times)};wrapped.__recipeUpgrade=true;window.editCurrent=wrapped;}
  const originalNew=window.newRecipe;if(typeof originalNew==='function'&&!originalNew.__recipeUpgrade){const wrapped=function(){originalNew();setVal('eNutrition','');setVal('eTimes','')};wrapped.__recipeUpgrade=true;window.newRecipe=wrapped;}
 }else if(app==='sourdough'){
  const originalGo=window.go;if(typeof originalGo==='function'&&!originalGo.__recipeUpgrade){const wrapped=function(s,...args){const out=originalGo(s,...args);setTimeout(()=>{addEditorExtras();upgradeDetail()},0);return out};wrapped.__recipeUpgrade=true;window.go=wrapped;}
  const originalSave=window.saveRecipe;if(typeof originalSave==='function'&&!originalSave.__recipeUpgrade){const wrapped=function(){if(typeof selected!=='undefined'&&selected){selected.nutrition=$('rnutrition')?.value||'';selected.yield=$('ryield')?.value||'';selected.times=$('rtimes')?.value||''}return originalSave()};wrapped.__recipeUpgrade=true;window.saveRecipe=wrapped;}
 }else if(app==='smoking'){
  const originalShow=window.show;if(typeof originalShow==='function'&&!originalShow.__recipeUpgrade){const wrapped=function(id,...args){const out=originalShow(id,...args);setTimeout(()=>{addEditorExtras();upgradeDetail()},0);return out};wrapped.__recipeUpgrade=true;window.show=wrapped;}
  const originalSave=window.saveRecipe;if(typeof originalSave==='function'&&!originalSave.__recipeUpgrade){const wrapped=function(){const name=$('rName')?.value.trim(),id=typeof currentRecipeId!=='undefined'?currentRecipeId:null,n=$('rNutrition')?.value||'',y=$('rYield')?.value||'',t=$('rTimes')?.value||'';originalSave();const list=getRecipes(),r=list.find(x=>id!==null&&String(x.id)===String(id))||[...list].reverse().find(x=>x.name===name);if(r){r.nutrition=n;r.yield=y;r.times=t;setRecipes(list)}};wrapped.__recipeUpgrade=true;window.saveRecipe=wrapped;}
  const originalEdit=window.editSmokingRecipe;if(typeof originalEdit==='function'&&!originalEdit.__recipeUpgrade){const wrapped=function(id){const out=originalEdit(id);const r=getRecipes().find(x=>String(x.id)===String(id));setVal('rNutrition',r?.nutrition);setVal('rYield',r?.yield);setVal('rTimes',r?.times);addEditorExtras();return out};wrapped.__recipeUpgrade=true;window.editSmokingRecipe=wrapped;}
  const originalOpen=window.openSmokingRecipe;if(typeof originalOpen==='function'&&!originalOpen.__recipeUpgrade){const wrapped=function(id){const out=originalOpen(id);setTimeout(upgradeDetail,0);return out};wrapped.__recipeUpgrade=true;window.openSmokingRecipe=wrapped;}
 }else if(app==='brewing'){
  const originalShow=window.show;if(typeof originalShow==='function'&&!originalShow.__recipeUpgrade){const wrapped=function(id,...args){const out=originalShow(id,...args);setTimeout(()=>{addEditorExtras();upgradeDetail()},0);return out};wrapped.__recipeUpgrade=true;window.show=wrapped;}
  const originalSave=window.saveRecipe;if(typeof originalSave==='function'&&!originalSave.__recipeUpgrade){const wrapped=function(){const name=$('rName')?.value.trim(),id=typeof currentRecipeId!=='undefined'?currentRecipeId:null,n=$('rNutrition')?.value||'',y=$('rYield')?.value||'',t=$('rTimes')?.value||'';originalSave();const list=getRecipes(),r=list.find(x=>id!==null&&String(x.id)===String(id))||[...list].reverse().find(x=>x.name===name);if(r){r.nutrition=n;r.yield=y;r.times=t;setRecipes(list)}};wrapped.__recipeUpgrade=true;window.saveRecipe=wrapped;}
  const originalEdit=window.editRecipe;if(typeof originalEdit==='function'&&!originalEdit.__recipeUpgrade){const wrapped=function(id){const out=originalEdit(id);const r=getRecipes().find(x=>String(x.id)===String(id));setVal('rNutrition',r?.nutrition);setVal('rYield',r?.yield);setVal('rTimes',r?.times);addEditorExtras();return out};wrapped.__recipeUpgrade=true;window.editRecipe=wrapped;}
  const originalOpen=window.openBrewingRecipe;if(typeof originalOpen==='function'&&!originalOpen.__recipeUpgrade){const wrapped=function(id,...args){const out=originalOpen(id,...args);setTimeout(upgradeDetail,0);return out};wrapped.__recipeUpgrade=true;window.openBrewingRecipe=wrapped;}
 }
}
function boot(){
 installHooks();addEditorExtras();
 const root=app==='sourdough'?$('app'):app==='kitchen'?$('editor'):app==='smoking'?$('recipes'):$('recipes');
 if(root&&'MutationObserver'in window){new MutationObserver(()=>{addEditorExtras();if(app==='sourdough'||app==='smoking'||app==='brewing')upgradeDetail()}).observe(root,{childList:true,subtree:true})}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();