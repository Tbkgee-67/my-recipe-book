/* Per-recipe nutrition chart — isolated test build */
(() => {
'use strict';
const KEY='myRecipeBook_recipe_nutrition_overrides_v1';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F={'¼':.25,'½':.5,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125,'⅜':.375,'⅝':.625,'⅞':.875};
const foods=[
{a:['all-purpose flour','plain flour','white flour'],v:[364,10.3,1,.3],cup:120,tbsp:7.5},
{a:['bread flour','strong flour'],v:[361,12,1.5,.3],cup:127,tbsp:8},
{a:['whole wheat flour','wholemeal flour'],v:[340,13.2,2.5,.4],cup:120},
{a:['rye flour'],v:[335,10.9,1.5,1.5],cup:102},
{a:['sourdough starter','starter'],v:[170,5.2,.8,.3],cup:240,tbsp:15},
{a:['brown sugar'],v:[380,.1,0,97],cup:220,tbsp:13.75,tsp:4.6},
{a:['powdered sugar','icing sugar','confectioners sugar'],v:[389,0,0,99.8],cup:120,tbsp:7.5},
{a:['granulated sugar','white sugar','caster sugar','sugar'],v:[387,0,0,100],cup:200,tbsp:12.5,tsp:4.2},
{a:['honey'],v:[304,.3,0,82.4],cup:340,tbsp:21,tsp:7},
{a:['maple syrup'],v:[260,0,.1,60.5],cup:322,tbsp:20,tsp:6.7},
{a:['molasses'],v:[290,0,.1,74.7],cup:328,tbsp:20.5},
{a:['unsalted butter','salted butter','butter'],v:[717,.9,81.1,.1],cup:227,tbsp:14,tsp:4.7},
{a:['olive oil'],v:[884,0,100,0],cup:216,tbsp:13.5,tsp:4.5},
{a:['vegetable oil','canola oil','sunflower oil','neutral oil'],v:[884,0,100,0],cup:218,tbsp:13.6,tsp:4.5},
{a:['whole milk','2% milk','milk'],v:[61,3.2,3.3,5.1],cup:244,tbsp:15.25,tsp:5.1},
{a:['heavy cream','whipping cream','35% cream'],v:[340,2.8,36.1,2.9],cup:238,tbsp:15,tsp:5},
{a:['buttermilk'],v:[40,3.3,.9,4.8],cup:245},
{a:['plain greek yogurt','greek yogurt'],v:[97,9,5,3.9],cup:245},
{a:['sour cream'],v:[198,2.4,19.4,4.6],cup:230,tbsp:14.4},
{a:['cream cheese'],v:[342,6.2,34.4,4.1],cup:232},
{a:['egg whites','egg white','egg yolks','egg yolk','large eggs','large egg','eggs','egg'],v:[143,12.6,9.5,.7],each:50},
{a:['active dry yeast','instant yeast','dry yeast','yeast'],v:[325,40.4,7.6,0],tbsp:9,tsp:3},
{a:['baking powder'],v:[53,.1,0,0],tsp:4},
{a:['baking soda','bicarbonate of soda','kosher salt','sea salt','table salt','salt'],v:[0,0,0,0],tsp:5},
{a:['vanilla extract','vanilla'],v:[288,.1,.1,12.7],tsp:4.2},
{a:['rolled oats','old-fashioned oats','oats'],v:[389,16.9,6.9,1],cup:81,tbsp:5},
{a:['almond flour','ground almonds'],v:[571,21.2,49.9,4.4],cup:96,tbsp:6},
{a:['almonds'],v:[579,21.2,49.9,4.4],cup:143},
{a:['walnuts'],v:[654,15.2,65.2,2.6],cup:117},
{a:['raisins'],v:[299,3.1,.5,59.2],cup:145},
{a:['semi-sweet chocolate chips','chocolate chips'],v:[479,4.2,23,50],cup:170},
{a:['unsweetened cocoa powder','cocoa powder'],v:[228,19.6,13.7,1.8],cup:86,tbsp:5.4},
{a:['banana'],v:[89,1.1,.3,12.2],each:118,cup:225},
{a:['apple'],v:[52,.3,.2,10.4],each:182,cup:125},
{a:['blueberries','blueberry'],v:[57,.7,.3,10],cup:148},
{a:['strawberries','strawberry'],v:[32,.7,.3,4.9],cup:152},
{a:['potatoes','potato'],v:[77,2,.1,.8],each:173,cup:150},
{a:['chicken breast','chicken thigh','whole chicken','chicken'],v:[165,31,3.6,0],each:150},
{a:['pork shoulder','pork butt','pork'],v:[250,17,20,0],each:2000},
{a:['baby back ribs','pork ribs','ribs'],v:[320,17,27,0],each:450},
{a:['ground beef','beef brisket','beef roast','beef'],v:[250,26,15,0],each:450},
{a:['bacon'],v:[541,37,42,1.4],each:15},
{a:['sausage','pork sausage'],v:[301,12,27,1],each:75},
{a:['cheddar cheese','shredded cheddar','cheddar'],v:[403,25,33,.5],cup:113},
{a:['bread slices','slice bread','bread'],v:[265,9,3.2,5],each:30},
{a:['barbecue sauce','bbq sauce'],v:[150,1,0,30],cup:270,tbsp:17},
{a:['yellow mustard','dijon mustard','mustard'],v:[66,4,4,1],tbsp:15,tsp:5},
{a:['apple juice','apple cider'],v:[46,.1,.1,9.6],cup:248},
{a:['lemon'],v:[29,1.1,.3,2.5],each:58},
{a:['water'],v:[0,0,0,0],cup:240,tbsp:15,tsp:5},
{a:['yellow onion','onion'],v:[40,1.1,.1,4.2],each:110,cup:160},
{a:['garlic powder','garlic cloves','garlic'],v:[149,6.4,.5,1],each:3,tsp:3},
{a:['paprika'],v:[282,14.1,12.9,10.3],tsp:2.3},
{a:['black pepper','pepper'],v:[251,10.4,3.3,.6],tsp:2.3},
{a:['onion powder'],v:[341,10.4,1,6.6],tsp:2.4},
{a:['ground cinnamon','cinnamon'],v:[247,4,1.2,2.2],tsp:2.6},
{a:['dried thyme','thyme'],v:[276,9.1,7.4,1.7],tsp:1},
{a:['apple cider vinegar','cider vinegar','white vinegar','vinegar'],v:[18,0,0,.4],cup:240,tbsp:15,tsp:5}
];
const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9% ]/g,' ').replace(/\s+/g,' ').trim();
const aliases=foods.flatMap(food=>food.a.map(alias=>({food,alias:norm(alias)}))).sort((a,b)=>b.alias.length-a.alias.length);
function qtyVal(s){s=String(s||'').trim();if(F[s]!=null)return F[s];let m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/);if(m)return +m[1]+(+m[2]/+m[3]);m=s.match(/^(\d+)\/(\d+)$/);if(m)return +m[1]/+m[2];m=s.match(/^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/);if(m)return +m[1]+F[m[2]];return Number(s)||1;}
function matchFood(text){const n=norm(text);for(const item of aliases){if((' '+n+' ').includes(' '+item.alias+' '))return item.food;}return null;}
function parseLine(line){
 const original=String(line||'').trim().replace(/^[•▪*-]\s*/,'');if(!original)return null;
 const m=original.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])?\s*(.*)$/);
 const qty=qtyVal(m?.[1]),rest=m?.[2]||original;if(!m?.[1]&&!/^\s*(pinch|dash)\b/i.test(rest))return{unknown:original};const food=matchFood(rest);if(!food)return{unknown:original};
 let grams=null;const par=rest.match(/\(([^)]*)\)/),wt=par?.[1]||rest;
 const range=wt.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(kg|g|grams?|lb|lbs|pounds?|oz|ounces?)\b/i);
 const single=wt.match(/(\d+(?:\.\d+)?)\s*(kg|g|grams?|lb|lbs|pounds?|oz|ounces?)\b/i);
 if(range||single){const x=range||single,val=range?(+x[1]+ +x[2])/2:+x[1],u=x[3].toLowerCase();grams=val*(u==='kg'?1000:/^g/.test(u)?1:/^lb|^pound/.test(u)?453.592:28.3495);}
 else{
  const um=rest.match(/^\s*(grams?|g\b|kg\b|lbs?\b|pounds?\b|oz\b|ounces?|cups?|c\b|tablespoons?|tbsp\b|tbs\b|teaspoons?|tsp\b|ml\b|millilit(?:er|re)s?|lit(?:er|re)s?|slices?|cloves?|large|medium|small|whole|racks?|pinches?|dashes?|cans?)\b/i),u=(um?.[1]||'').toLowerCase();
  if(u==='g'||u.startsWith('gram'))grams=qty;
  else if(u==='kg')grams=qty*1000;
  else if(/^lb|^pound/.test(u))grams=qty*453.592;
  else if(/^oz|^ounce/.test(u))grams=qty*28.3495;
  else if(u==='cup'||u==='cups'||u==='c')grams=qty*(food.cup||240);
  else if(/^(tbsp|tbs|tablespoon)/.test(u))grams=qty*(food.tbsp||15);
  else if(/^(tsp|teaspoon)/.test(u))grams=qty*(food.tsp||5);
  else if(u==='ml'||u.startsWith('milliliter'))grams=qty;
  else if(u.startsWith('liter'))grams=qty*1000;
  else if(u.startsWith('slice'))grams=qty*(food.each||30);
  else if(u.startsWith('clove'))grams=qty*(food.each||3);
  else if(u.startsWith('rack'))grams=qty*(food.each||450);
  else if(u.startsWith('pinch'))grams=qty*.36;
  else if(u.startsWith('dash'))grams=qty*.6;
  else if(u.startsWith('can'))grams=qty*(food.each||400);
  else if(['large','medium','small','whole'].includes(u))grams=qty*(food.each||50);
  else grams=qty*(food.each||food.cup||15);
 }
 return Number.isFinite(grams)&&grams>=0?{food,grams}:{unknown:original};
}
function estimate(recipe){
 const lines=String(recipe.ingredients||'').split(/\r?\n/).map(parseLine).filter(Boolean),tot=[0,0,0,0],unknown=[];let matched=0;
 lines.forEach(x=>{if(x.unknown){unknown.push(x.unknown);return;}matched++;x.food.v.forEach((v,i)=>tot[i]+=v*x.grams/100);});
 let servings=1,servingsKnown=false;const y=String(recipe.yield||'').match(/(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*(servings?|portions?|people|rolls?|muffins?|cookies?|pieces?|slices?|biscuits?)\b/i);if(y){servings=y[2]?(+y[1]+ +y[2])/2:+y[1];servingsKnown=true;}
 servings=Math.max(.1,servings);return{values:tot.map(x=>Math.round(x/servings*10)/10),totals:tot,servings,servingsKnown,unknown,matched,total:lines.length};
}
function overrides(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return x&&typeof x==='object'?x:{};}catch{return{};}}
function recipeNow(){
 const title=$('detail')?.querySelector('.recipe-title-box h2')?.textContent?.replace(/^⭐\s*/,'').trim();if(!title)return null;
 try{const list=JSON.parse(localStorage.getItem('myRecipeBook_v1')||'[]');return Array.isArray(list)?list.find(r=>String(r.title||'').trim()===title)||null:null;}catch{return null;}
}
function dataFor(r){const auto=estimate(r),saved=overrides()[String(r.id)];return saved&&Array.isArray(saved.values)&&saved.values.length===4?{...auto,values:saved.values.map(Number),servings:Number(saved.servings)||auto.servings,manual:true}:{...auto,manual:false};}
function valuesHTML(v){const labels=['Calories','Protein','Fat','Sugar'],units=['kcal','g','g','g'];return '<div class="mrb-nutrition-values">'+v.map((x,i)=>'<div class="mrb-nutrition-value"><span>'+labels[i]+'</span><strong>'+Number(x||0).toLocaleString(undefined,{maximumFractionDigits:1})+' <small>'+units[i]+'</small></strong></div>').join('')+'</div>';}
function addChart(){
 const detail=$('detail');if(!detail||detail.querySelector('#mrbNutritionChart'))return;
 const r=recipeNow();if(!r||!['Baking','Sourdough','Meals','Smoking / Curing','Brewing'].includes(r.section))return;
 const anchor=detail.querySelector('.pills')||detail.querySelector('.recipe-title-box');if(!anchor)return;
 const d=dataFor(r),card=document.createElement('section');card.id='mrbNutritionChart';card.className='mrb-nutrition-chart';
 card.innerHTML='<button type="button" id="mrbNutritionToggle" aria-expanded="false">🥗 Nutrition Chart <span aria-hidden="true">▼</span></button><div id="mrbNutritionPanel" hidden><p class="mrb-nutrition-caption">Estimated nutrition per serving, based on ingredients and recipe yield.</p><div id="mrbNutritionValues">'+valuesHTML(d.values)+'</div><p id="mrbNutritionNote" class="mrb-nutrition-note"></p><div class="mrb-nutrition-actions"><button type="button" class="alt" id="mrbNutritionEdit">✏️ Edit values</button><button type="button" class="alt" id="mrbNutritionReset">↻ Use automatic estimate</button></div><div id="mrbNutritionEditor" hidden><label>Servings in this recipe <input id="mrbNutritionServings" type="number" min=".1" step=".1"></label><div class="mrb-nutrition-edit-grid"><label>Calories (kcal)<input id="mrbNutritionKcal" type="number" min="0" step=".1"></label><label>Protein (g)<input id="mrbNutritionProtein" type="number" min="0" step=".1"></label><label>Fat (g)<input id="mrbNutritionFat" type="number" min="0" step=".1"></label><label>Sugar (g)<input id="mrbNutritionSugar" type="number" min="0" step=".1"></label></div><button type="button" id="mrbNutritionSave">Save nutrition values</button></div><p id="mrbNutritionStatus" class="mrb-nutrition-status" aria-live="polite"></p></div>';
 anchor.insertAdjacentElement('afterend',card);
 const panel=$('mrbNutritionPanel'),toggle=$('mrbNutritionToggle'),editor=$('mrbNutritionEditor'),edit=$('mrbNutritionEdit'),note=$('mrbNutritionNote');
 const showNote=()=>{const x=dataFor(r);note.textContent=(x.manual?'Manual values saved. ':'')+(x.unknown.length&&!x.manual?'Partial estimate: '+x.unknown.length+' ingredient line(s) need a match ('+x.unknown.slice(0,3).join('; ')+(x.unknown.length>3?'…':'')+'). ':'')+(!x.matched?'No ingredients could be matched yet. Please edit the values. ':'')+(!x.servingsKnown&&!x.manual?'Yield does not specify servings; calculation currently uses 1 batch. Edit values to enter the number of servings. ':'')+'Estimates vary by brand, preparation and actual ingredient weight.';};
 showNote();
 toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));toggle.querySelector('span').textContent=panel.hidden?'▼':'▲';});
 edit.addEventListener('click',()=>{const x=dataFor(r),auto=estimate(r);editor.hidden=!editor.hidden;$('mrbNutritionServings').value=x.servings;['Kcal','Protein','Fat','Sugar'].forEach((n,i)=>$('mrbNutrition'+n).value=x.values[i]);$('mrbNutritionServings').oninput=()=>{if(x.manual)return;const count=Number($('mrbNutritionServings').value);if(count>0)['Kcal','Protein','Fat','Sugar'].forEach((n,i)=>$('mrbNutrition'+n).value=Math.round(auto.totals[i]/count*10)/10);};edit.textContent=editor.hidden?'✏️ Edit values':'Hide editing';});
 $('mrbNutritionSave').addEventListener('click',()=>{const vals=['Kcal','Protein','Fat','Sugar'].map(n=>Number($('mrbNutrition'+n).value)),servings=Number($('mrbNutritionServings').value);if(!(servings>0)||vals.some(v=>!Number.isFinite(v)||v<0)){$('mrbNutritionStatus').textContent='Enter a valid serving count and non-negative values.';return;}const all=overrides();all[String(r.id)]={servings,values:vals,updatedAt:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(all));$('mrbNutritionValues').innerHTML=valuesHTML(vals);$('mrbNutritionPanel').querySelector('.mrb-nutrition-caption').textContent='Manual nutrition values per serving (serving count: '+servings+').';editor.hidden=true;edit.textContent='✏️ Edit values';$('mrbNutritionStatus').textContent='Your nutrition values have been saved on this device.';showNote();}catch{$('mrbNutritionStatus').textContent='Could not save these values. Device storage may be full.';}});
 $('mrbNutritionReset').addEventListener('click',()=>{const all=overrides();delete all[String(r.id)];try{localStorage.setItem(KEY,JSON.stringify(all));const x=estimate(r);$('mrbNutritionValues').innerHTML=valuesHTML(x.values);$('mrbNutritionPanel').querySelector('.mrb-nutrition-caption').textContent='Estimated nutrition per serving, based on ingredients and recipe yield.';$('mrbNutritionStatus').textContent='Automatic estimate restored.';editor.hidden=true;edit.textContent='✏️ Edit values';showNote();}catch{$('mrbNutritionStatus').textContent='Could not restore the automatic estimate.';}});
}
function printChart(r){
 const d=dataFor(r),labels=['Calories','Protein','Fat','Sugar'],units=['kcal','g','g','g'],rows=labels.map((x,i)=>'<tr><th>'+x+'</th><td>'+Number(d.values[i]||0).toLocaleString(undefined,{maximumFractionDigits:1})+' '+units[i]+'</td></tr>').join('');
 const warnings=[];if(d.unknown.length&&!d.manual)warnings.push('Partial estimate. Ingredients not matched: '+esc(d.unknown.join('; ')));if(!d.servingsKnown&&!d.manual)warnings.push('Yield does not specify servings; this calculation uses 1 batch.');
 const warning=warnings.map(x=>'<p><em>'+x+'</em></p>').join('');
 return '<h2>Nutrition Chart</h2><p>Per serving (yield: '+esc(r.yield||d.servings)+'; serving count used: '+esc(d.servings)+').</p><table class="nutrition-print-table">'+rows+'</table>'+warning+'<p><em>Estimated values only; actual nutrition varies by brand, portion size and preparation.</em></p>';
}
document.addEventListener('click',event=>{
 const b=event.target?.closest?.('#printBtn');if(!b)return;const r=recipeNow();if(!r||!['Baking','Sourdough','Meals','Smoking / Curing','Brewing'].includes(r.section))return;
 event.preventDefault();event.stopImmediatePropagation();const photo=$('detail')?.querySelector('img.photo')?.src||'',w=window.open('','_blank');if(!w){alert('Allow pop-ups to print this recipe.');return;}
 const section=(t,v)=>v?'<h2>'+t+'</h2><pre>'+esc(v)+'</pre>':'',source=r.websiteLink?'<h2>Source</h2><p><a href="'+esc(r.websiteLink)+'">'+esc(r.websiteLink)+'</a></p>':'';
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(r.title)+'</title><style>body{font:16px/1.45 Arial,sans-serif;max-width:800px;margin:24px auto;padding:0 18px;color:#222}h1{font-size:26px}h2{font-size:19px;border-bottom:1px solid #aaa;padding-bottom:5px;margin-top:22px}pre{white-space:pre-wrap;font:inherit}.recipe-photo{max-width:100%;max-height:320px;object-fit:contain}.nutrition-print-table{border-collapse:collapse;width:100%;max-width:420px}.nutrition-print-table th,.nutrition-print-table td{padding:8px;border-bottom:1px solid #bbb;text-align:left}.nutrition-print-table td{text-align:right}</style></head><body>'+(photo?'<img class="recipe-photo" src="'+esc(photo)+'" alt="Recipe photo">':'')+'<h1>'+esc(r.title)+'</h1>'+section('Description',r.description)+section('Ingredients',r.ingredients)+section('Directions',r.directions)+printChart(r)+source+section('Notes',r.notes)+'</body></html>');
 w.document.close();w.onload=()=>w.print();
},true);
const observer=new MutationObserver(()=>{if(!$('mrbNutritionChart'))addChart();});
function start(){const detail=$('detail');if(detail){observer.observe(detail,{childList:true,subtree:true});addChart();}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();