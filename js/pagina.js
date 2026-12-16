/* Página inicial: dúvidas frequentes e detalhes de interação. */
{
const FAQ=[
['Quanto custa?','Nada. Você cria até 10 peças por dia e baixa em PNG, JPG, PDF ou PowerPoint, com uma marca d\'água discreta. Para baixar, entra só com o e-mail: chega um código, sem senha e sem cartão.'],
['É um editor de imagem?','Não. Você escreve o recado e escolhe entre opções prontas de layout, cor e fonte. O Criou monta a peça. Se quiser um ajuste fino, o PowerPoint sai com o texto editável.'],
['Preciso entender de design?','Não. Você decide o que dizer; o Criou decide como apresentar.'],
['Preciso ter identidade visual?','Não. Dá para começar só com o nome e uma cor. Logotipo, fontes e textos fixos você coloca depois, se quiser.'],
['Quais formatos dá para criar?','Post e story do Instagram, post do LinkedIn, miniatura do YouTube, banner, topo de e-mail, e-mail marketing, telão, papel de parede, flyer, cartaz e outdoor. E também apresentações e documentos (guias, manuais, políticas), que saem em PowerPoint, Word e PDF.'],
['Como funcionam as apresentações e os documentos?','Você escreve o roteiro ou cola o texto, ou importa um Word ou PowerPoint. O Criou monta os slides ou as páginas com a sua marca, sem mudar nenhuma palavra.'],
['Que layouts existem?','Dezenove, do mais limpo ao mais ousado, todos com a cor e o logo da sua marca. Os que têm cadeado são premium e abrem em breve: dá para ver a prévia, mas ainda não baixar.'],
['Não entendo de cores. Como escolho?','Escolha uma combinação pronta pelo nome (Padaria, Saúde, Neon…) ou toque em "Sortear cores" até gostar. O Criou confere se o texto dá para ler em cima de cada cor.'],
['Posso usar o logo e as fotos da minha empresa?','Sim. Só use imagens que você tem direito de usar.'],
['Posso usar a fonte da minha marca?','Você escolhe entre as fontes do Google disponíveis no Criou. Fonte própria entra quando eu implanto um sistema desse na sua empresa.'],
['Onde ficam as minhas peças?','Em "Minhas peças". Entrando com o e-mail, a sua marca e as suas peças aparecem em qualquer aparelho. As fotos ficam só no aparelho em que você usou.'],
['Por que tem marca d\'água?','É um selo pequeno "feito no Criou" e uma textura bem clara. É o que mantém o Criou grátis.'],
['Posso usar as peças comercialmente?','Sim, desde que você tenha direito sobre o logo, as fotos e o texto que usou. Detalhes nos Termos de uso.'],
['O Criou revisa meus textos?','Em parte: avisa sobre exclamação demais, título em caixa alta, chamada vaga, estrangeirismos e palavras que a sua marca não usa. Ortografia e revisão jurídica continuam com você.'],
['O Criou garante vendas ou engajamento?','Não. Ele cuida do visual. Resultado de campanha depende de muita coisa além da peça.'],
['Como funciona o serviço para empresas?','Eu construo e implanto um sistema desse só para a sua empresa: o manual e o design system viram regras, com fontes próprias, modelos exclusivos de peças, apresentações e documentos e acesso para a equipe. Cada projeto tem proposta e contrato. Fale comigo no WhatsApp (34) 99907-8347 ou em criou.design.br@gmail.com.']
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const item=([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`;
document.getElementById('faq').innerHTML=FAQ.slice(0,7).map(item).join('')+`<details class="more"><summary>Ver todas as dúvidas (${FAQ.length})</summary>${FAQ.slice(7).map(item).join('')}</details>`;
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
