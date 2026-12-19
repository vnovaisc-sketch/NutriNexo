export function initRouter(){
const pages=['inicio','calculadoras','triagens','antropometrica','nutricional','exames','protocolos'];
const labels={inicio:'Início',calculadoras:'Calculadoras',triagens:'Triagem nutricional',antropometrica:'Avaliação antropométrica',nutricional:'Avaliação nutricional',exames:'Exames laboratoriais',protocolos:'Protocolos e diretrizes'};
function activatePage(name){if(!pages.includes(name))return;document.querySelectorAll('.page').forEach(x=>{let active=x.id==='page-'+name;x.classList.toggle('active',active);x.setAttribute('aria-hidden',String(!active))});document.querySelectorAll('.top-nav [data-page]').forEach(b=>{let active=b.dataset.page===name;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});document.title=`NutriNexo — ${labels[name]}`;window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});const heading=document.querySelector('#page-'+name+' h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
function go(name){if(!pages.includes(name))return;const target='#'+name;if(window.location.hash!==target)window.location.hash=target;else activatePage(name)}
window.addEventListener('hashchange',()=>{const name=window.location.hash.slice(1);if(pages.includes(name))activatePage(name)});
const initialRoute=window.location.hash.slice(1);activatePage(pages.includes(initialRoute)?initialRoute:'inicio');if(!window.location.hash)window.location.replace('#inicio');
document.querySelectorAll('.top-nav [data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
// Associa cada rótulo visível ao controle correspondente e prepara leitores de tela.
document.querySelectorAll('.field').forEach((field,index)=>{const label=field.querySelector('label');const control=field.querySelector('input,select,textarea');if(label&&control){if(!control.id)control.id='auto-field-'+index;if(!label.htmlFor)label.htmlFor=control.id}});document.querySelectorAll('.page').forEach(page=>page.setAttribute('aria-hidden',String(!page.classList.contains('active'))));document.querySelectorAll('.top-nav [data-page]').forEach(button=>button.setAttribute('aria-current',button.classList.contains('active')?'page':'false'));
document.querySelectorAll('[data-go]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();go(link.dataset.go)}));
return {go,labels,pages};
}
