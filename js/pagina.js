/* Página inicial: dúvidas frequentes e detalhes de interação. */
{
const FAQ=[
['O Criou é um editor de imagens?','Não. Não há tela de edição livre. Você informa o que quer comunicar e escolhe entre opções prontas de layout, cor, fonte e posição do texto. O Criou organiza e monta a peça seguindo as regras da sua marca. A peça também sai em PowerPoint com os textos editáveis, para um ajuste fino.'],
['Quais formatos posso criar?','Para redes sociais: post quadrado, post retrato e story do Instagram, miniatura de vídeo do YouTube e posts do LinkedIn. Também há banner do site, topo de e-mail, e-mail marketing, cartaz A4 e outdoor. A campanha completa reúne post, story, LinkedIn e banner do site.'],
['Que layouts existem?','Grátis: Limpo, Só texto, Número, Pôster, Manchete, Bloco de cor, Foto de fundo, Neon, Dividido e Fita. Premium (quase todos grátis; os com cadeado abrem em breve): Editorial, Gradiente, Foco, Grade, Meio-tom, Colagem, Corte, Mosaico e Revista (com efeitos de luz, desfoque, grade, retícula, título que vaza da peça e foto fatiada). Todos seguem a cor e o logotipo da sua marca, e você troca de layout, fonte e cor vendo a peça mudar na hora.'],
['Posso mudar o texto de lugar ou girar o título?','Sim. Em boa parte dos layouts você escolhe se o texto fica no topo, no centro ou na base, e o alinhamento. Em Manchete, Só texto e Meio-tom, o título também pode ir na vertical.'],
['Preciso entender de design?','Não. Você decide o que dizer; o Criou decide como apresentar.'],
['Preciso ter uma identidade visual?','Não. Dá para começar só com o nome da empresa e uma cor. Logotipo, fontes e textos fixos podem ser adicionados depois, nos ajustes da marca.'],
['Posso usar o logotipo e as fotos da minha empresa?','Sim. O logotipo entra em todas as peças, e você envia e enquadra suas fotos. Use apenas imagens que você tem direito de usar.'],
['Posso usar a fonte da minha marca?','Você escolhe entre as fontes disponíveis no Criou, todas do Google Fonts. Fonte própria, com o arquivo da sua marca, entra quando eu implanto um sistema desse na sua empresa.'],
['Posso usar outros elementos gráficos da marca, como texturas e ícones?','Os seus próprios elementos ainda não: hoje entram logotipo, cores, fontes, forma dos elementos e textos fixos. Para ícones, há um catálogo com mais de 240 ícones prontos, organizados por tema (comida, saúde, beleza, eventos, pets e outros), que ganham a cor da peça. Fontes e elementos gráficos próprios entram quando eu implanto um sistema desse na sua empresa, a partir do seu manual.'],
['Não entendo de cores. Como escolho?','Escolha uma das combinações prontas pelo nome (Padaria, Saúde, Neon, Luxo…) ou toque em "Sortear combinação" até gostar. O Criou confere sozinho se o texto dá para ler em cima de cada cor.'],
['O sistema cria meu logotipo?','Não. O Criou usa o logotipo que você envia. Ele não cria logotipos nem identidades visuais.'],
['Quanto custa?','Nada. O Criou é grátis: você cria e baixa até 10 peças por dia, em todos os layouts e formatos, com uma marca d\'água discreta. Para baixar, basta entrar com o e-mail (mandamos um código, sem senha e sem cartão).'],
['Onde ficam salvas as minhas peças?','Em Minhas peças. Quando você entra com o e-mail, a sua marca e as suas peças ficam na sua conta: entre com o mesmo e-mail em outro aparelho e elas aparecem para você gerar de novo. As fotos ficam só no aparelho em que foram usadas.'],
['Por que tem marca d\'água?','Na versão grátis, a peça sai com uma marca d\'água discreta: um selo pequeno "feito no Criou" no canto e uma textura bem clara com o nome do Criou.'],
['O que a versão grátis inclui?','Cadastro, uma marca, até 10 peças por dia, quase todos os layouts (os premium com cadeado abrem em breve), apresentações e documentos, e download em PNG, JPG, PDF e PowerPoint, com uma marca d\'água discreta.'],
['Posso criar mais peças de graça?','Sim, até 10 por dia. Uma campanha completa conta como uma. Se a sua empresa produz peças todo dia, dá para ter um sistema próprio: eu construo e implanto.'],
['Quantas marcas posso cadastrar?','Uma marca por conta.'],
['Posso usar minhas peças comercialmente?','Sim, conforme os Termos de Uso, desde que você tenha os direitos sobre os logotipos, imagens, fontes e demais materiais que enviar.'],
['O sistema revisa meus textos?','Em parte. O Criou avisa sobre excesso de exclamações, título todo em maiúsculas, chamadas vagas, estrangeirismos e palavras que a sua marca não usa. Ele não faz revisão ortográfica, jurídica ou técnica.'],
['O sistema garante vendas ou engajamento?','Não. O Criou é uma ferramenta de produção visual. Não garante resultados comerciais, alcance ou desempenho de campanhas.'],
['Como funciona o serviço para empresas?','Eu construo e implanto um sistema desse só da sua empresa: pego o manual de identidade visual e o design system e transformo em regras: cores, fontes próprias, logotipos, elementos gráficos, layouts exclusivos e os formatos que vocês usam. Depois testamos juntos e treino a equipe. Cada implantação tem proposta, escopo, prazo e contrato próprios. Fale comigo pelo WhatsApp (34) 99907-8347 ou pelo e-mail criou.design.br@gmail.com.']
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const item=([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`;
document.getElementById('faq').innerHTML=FAQ.slice(0,8).map(item).join('')+`<details class="more"><summary>Ver todas as dúvidas (${FAQ.length})</summary>${FAQ.slice(8).map(item).join('')}</details>`;
/* Formatos (Clínica Ventura) */
const FMT={publico:'clientes',campanha:true,assunto:'novidade',titulo:'Check-up completo em uma manhã',apoio:'Exames, consulta e resultado no mesmo dia.',chamada:'Agendar'};
(async()=>{await DPP.fontes(DPP.EXEMPLOS.ventura);document.querySelectorAll('canvas[data-marca]').forEach(c=>{const out=DPP.desenhar(DPP.EXEMPLOS[c.dataset.marca],c.dataset.fmt,FMT);DPP.previa(c,out.canvas,{maxW:c.dataset.fmt==='banner'?900:640,marcaDagua:false});});})();
DPP.evento('landing_view');
}

/* Aviso de lançamento: some quando a pessoa fecha (e continua fechado nas próximas visitas). */
(function () {
  var pre = document.getElementById('pre'), x = document.getElementById('pre-x');
  if (!pre || !x) return;
  try { if (localStorage.getItem('criou.aviso.lancamento') === '1') pre.hidden = true; } catch (e) { }
  x.addEventListener('click', function () { pre.hidden = true; try { localStorage.setItem('criou.aviso.lancamento', '1'); } catch (e) { } });
})();
