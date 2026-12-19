export function initBiblioteca(){
 const evidenceList=document.getElementById('evidenceList');
 if(!evidenceList)return;
 document.querySelectorAll('.evidence-index a').forEach(link=>link.addEventListener('click',event=>{
  event.preventDefault();
  const section=document.getElementById(decodeURIComponent(link.hash.slice(1)));
  const heading=section?.querySelector('.evidence-area-title');
  if(!section)return;
  section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  heading?.focus({preventScroll:true});
 }));
 const evidenceSearch=document.getElementById('evidenceSearch');
 evidenceSearch?.addEventListener('input',()=>{
  const query=evidenceSearch.value.trim().toLocaleLowerCase('pt-BR');
  const cards=[...evidenceList.querySelectorAll('.evidence-card')];
  let shown=0;
  cards.forEach(card=>{
   const hay=(card.dataset.evidence+' '+card.textContent).toLocaleLowerCase('pt-BR');
   const visible=!query||hay.includes(query);
   card.hidden=!visible;
   if(visible)shown++;
  });
  const count=document.getElementById('evidenceCount');
  if(count)count.textContent=query?`${shown} referência(s) encontrada(s)`:'Referências disponíveis';
  evidenceList.querySelectorAll('.evidence-area').forEach(area=>{area.hidden=!area.querySelector('.evidence-sheet:not([hidden])')});
  const empty=document.getElementById('evidenceNoResults');
  if(empty)empty.hidden=shown>0;
 });
 window.__NUTRINEXO_LIBRARY_READY__=true;
}
