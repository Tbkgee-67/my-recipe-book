/* Independent Sourdough Tools navigation fallback for the test app. */
(()=>{
 const host=document.getElementById('toolsPage');
 if(!host || host.querySelector('.tools-direct-group[data-section="Sourdough"]')) return;
 const groups=host.querySelector('.tools-direct-groups');
 if(!groups) return;
 const section=document.createElement('section');
 section.className='tools-direct-group tools-direct-group-sourdough';
 section.dataset.section='Sourdough';
 section.style.display='block';
 section.style.visibility='visible';
 const heading=document.createElement('h3');
 heading.className='tools-direct-heading';
 heading.textContent='🌾 Sourdough Tools';
 const list=document.createElement('div');
 list.className='tools-sections';
 list.style.cssText='display:grid;grid-template-columns:1fr;gap:7px;margin:0';
 const button=document.createElement('button');
 button.type='button';
 button.className='tool-button alt';
 button.textContent='⏱️ Fermentation Schedule';
 button.style.cssText='display:block;visibility:visible;width:100%;min-height:48px';
 button.addEventListener('click',()=>{
   const shortcut=document.getElementById('quickStarterBtn');
   if(shortcut) shortcut.click();
 });
 list.appendChild(button);
 section.append(heading,list);
 const baking=groups.querySelector('.tools-direct-group[data-section="Baking"]');
 if(baking) baking.insertAdjacentElement('afterend',section);
 else groups.insertBefore(section,groups.firstChild);
})();