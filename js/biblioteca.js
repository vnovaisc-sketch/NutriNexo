export async function initBiblioteca(){
 const evidenceList=document.getElementById('evidenceList');
 if(!evidenceList)return;
 const response=await fetch(new URL('../data/evidencias.json',import.meta.url));
 if(!response.ok)throw new Error('Não foi possível carregar a biblioteca de evidências.');
 const data=await response.json();
 const groups=new Map();
 for(const item of data.items){if(!groups.has(item.area))groups.set(item.area,[]);groups.get(item.area).push(item)}
 const index=document.createElement('nav');index.className='evidence-index';index.setAttribute('aria-label','Índice por área clínica');
 const fragment=document.createDocumentFragment();
 for(const area of data.areas){const entries=groups.get(area.id);if(!entries?.length)continue;
  const section=document.createElement('section');section.className='evidence-area';section.id='evidence-area-'+area.id;
  const heading=document.createElement('h3');heading.className='evidence-area-title';heading.id='evidence-heading-'+area.id;heading.tabIndex=-1;heading.textContent=area.label;
  const count=document.createElement('span');count.className='area-count';count.textContent=`${entries.length} referência${entries.length===1?'':'s'}`;heading.append(count);
  const list=document.createElement('div');list.className='evidence-area-list';
  for(const item of entries){
   const details=document.createElement('details');details.className='card evidence-sheet evidence-card';details.dataset.evidence=item.evidence;
   const head=document.createElement('summary');const copy=document.createElement('div');copy.className='evidence-summary-copy';
   const tag=document.createElement('span');tag.className='tag';tag.innerHTML=item.tag_html;
   const title=document.createElement('h3');title.innerHTML=item.title_html;
   const meta=document.createElement('div');meta.className='evidence-meta';
   const scope=document.createElement('span');scope.textContent=item.area_label;
   const state=document.createElement('span');state.className='evidence-state '+item.status_class;state.textContent=item.status_label;
   meta.append(scope,state);copy.append(tag,title,meta);head.append(copy);details.append(head);
   const body=document.createElement('div');body.className='evidence-body';
   if(item.summary){const brief=document.createElement('div');brief.className='evidence-brief';const label=document.createElement('strong');label.textContent='Em síntese';const summary=document.createElement('div');summary.textContent=item.summary;brief.append(label,summary);body.append(brief)}
   const sections=document.createElement('div');sections.className='evidence-sections';
   for(const [label,nodes] of [['Recomendações e pontos conferidos',item.recommendations_html],['Aplicabilidade, ressalvas e status',item.context_html],['Fonte e rastreabilidade',item.sources_html]]){
    if(!nodes.length)continue;const block=document.createElement('details');block.className='evidence-section';const summary=document.createElement('summary');summary.textContent=label;const content=document.createElement('div');content.className='evidence-section-content';content.innerHTML=nodes.join('');block.append(summary,content);sections.append(block)
   }
   body.append(sections);details.append(body);list.append(details)
  }
  section.append(heading,list);fragment.append(section);
  const link=document.createElement('a');link.href='#'+section.id;link.textContent=area.label;link.setAttribute('aria-label',`${area.label}, ${entries.length} referências`);
  link.addEventListener('click',event=>{event.preventDefault();section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});heading.focus({preventScroll:true})});index.append(link)
 }
 evidenceList.before(index);evidenceList.replaceChildren(fragment);evidenceList.className='evidence-groups';
 const evidenceSearch=document.getElementById('evidenceSearch');evidenceSearch?.addEventListener('input',()=>{const q=evidenceSearch.value.trim().toLocaleLowerCase('pt-BR');const cards=[...document.querySelectorAll('#evidenceList .evidence-card')];let shown=0;cards.forEach(card=>{const hay=(card.dataset.evidence+' '+card.textContent).toLocaleLowerCase('pt-BR');const visible=!q||hay.includes(q);card.hidden=!visible;if(visible)shown++});document.getElementById('evidenceCount').textContent=q?`${shown} referência(s) encontrada(s)`:'Referências disponíveis';document.querySelectorAll('#evidenceList .evidence-area').forEach(area=>{area.hidden=!area.querySelector('.evidence-sheet:not([hidden])')});document.getElementById('evidenceNoResults').hidden=shown>0;});
}
