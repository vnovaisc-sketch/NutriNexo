import {createCommon} from './comuns.js';
import {initRouter} from './roteador.js';
import {initBusca} from './busca.js';
import {initBiblioteca} from './biblioteca.js';
import {initCalculadoras} from './calculadoras.js';
import {initExames} from './exames.js';
import {initTriagens} from './triagens.js';
import {initAcidoBase} from './acido-base.js';
import {initScenarios} from './cenarios.js';

const common=createCommon();
const router=initRouter();
initBiblioteca();
initScenarios(router);
initCalculadoras(common);
initExames(common);
initTriagens(common);
initAcidoBase(common);
initBusca({...common,...router});
document.getElementById('sendChat').onclick=sendChat;document.getElementById('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{document.getElementById('chatInput').value=b.dataset.prompt;sendChat()});function sendChat(){const input=document.getElementById('chatInput'),q=input.value.trim();if(!q)return;const box=document.getElementById('chatBox');const add=(cls,text)=>{const d=document.createElement('div');d.className='chat-msg '+cls;d.textContent=text;box.append(d)};add('user',q);const steps=['1. Delimite o contexto: população, setor, condição clínica e objetivo da pergunta.','2. Identifique qual etapa é necessária: triagem, avaliação antropométrica, avaliação nutricional ou consulta a protocolo.','3. Reúna apenas dados estritamente necessários, sem identificadores pessoais, e registre unidades, período e método.','4. Compare com a ferramenta/diretriz vigente do serviço; confira população de validação, limites e contraindicações.','5. Integre os achados ao exame clínico e discuta a decisão com supervisão/equipe. Documente no sistema autorizado e programe reavaliação.'];let extra=/qual ferramenta|qual instrumento|triagem/i.test(q)?' Comece pelo protocolo institucional de triagem aplicável ao contexto e encaminhe resultados positivos para avaliação completa.':/edema|ascite|peso/i.test(q)?' Se houver edema e ascite, registre ambos; avalie o impacto de fluidos e selecione peso comparável apropriado antes de interpretar variação ou IMC.':'';add('bot',steps.join('\n')+extra+'\n\nEsta demonstração não avalia casos reais nem substitui orientação profissional.');input.value='';box.scrollTop=box.scrollHeight}
document.querySelectorAll('[data-contact]').forEach(btn=>btn.addEventListener('click',async()=>{const kind=btn.dataset.contact,area=document.getElementById('contact-'+kind),status=document.getElementById('contact-status-'+kind),text=area.value.trim();if(!text){status.textContent='Escreva uma mensagem antes de preparar o texto.';return}try{await navigator.clipboard.writeText(text);status.textContent='Texto copiado. O envio ainda não está conectado neste protótipo.'}catch(e){area.focus();area.select();status.textContent='Texto selecionado para cópia. O envio ainda não está conectado neste protótipo.'}}));
if('serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(()=>{});}
window.__NUTRINEXO_READY__=true;
