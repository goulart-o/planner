// Conteúdo fixo: frases, datas comemorativas e listas padrão.
// Traduções livres de autores antigos. Acrescentar: [frase, autor, obra]
const QUOTES = [
['O obstáculo à ação faz avançar a ação. O que está no caminho torna-se o caminho.','Marco Aurélio','Meditações, V'],
['A alma se tinge da cor dos seus pensamentos.','Marco Aurélio','Meditações, V'],
['Não discuta mais sobre como deve ser um homem bom. Seja um.','Marco Aurélio','Meditações, X'],
['A melhor vingança é não se tornar igual a quem te ofendeu.','Marco Aurélio','Meditações, VI'],
['Ao amanhecer, quando custar levantar, pense: desperto para fazer o trabalho de um ser humano.','Marco Aurélio','Meditações, V'],
['Se não é certo, não faça. Se não é verdade, não diga.','Marco Aurélio','Meditações, XII'],
['Cave dentro de si. Ali está a fonte do bem, sempre pronta a jorrar se você continuar cavando.','Marco Aurélio','Meditações, VII'],
['Seja como o rochedo contra o qual as ondas batem sem parar: ele permanece firme e a fúria da água se acalma ao redor.','Marco Aurélio','Meditações, IV'],
['Faça cada ação da vida como se fosse a última.','Marco Aurélio','Meditações, II'],
['A perda não é outra coisa senão mudança, e a natureza se alegra na mudança.','Marco Aurélio','Meditações, IX'],
['O que não é bom para a colmeia não é bom para a abelha.','Marco Aurélio','Meditações, VI'],
['Não é que tenhamos pouco tempo, é que desperdiçamos muito.','Sêneca','Sobre a brevidade da vida'],
['Enquanto adiamos, a vida passa correndo.','Sêneca','Cartas a Lucílio, 1'],
['Sofremos mais na imaginação do que na realidade.','Sêneca','Cartas a Lucílio, 13'],
['Para quem não sabe a que porto se dirige, nenhum vento é favorável.','Sêneca','Cartas a Lucílio, 71'],
['Não é porque as coisas são difíceis que não ousamos; é porque não ousamos que elas são difíceis.','Sêneca','Cartas a Lucílio, 104'],
['Quem está em toda parte não está em parte alguma.','Sêneca','Cartas a Lucílio, 2'],
['Pobre não é quem tem pouco, mas quem deseja mais.','Sêneca','Cartas a Lucílio, 2'],
['O fogo prova o ouro; a adversidade prova os homens fortes.','Sêneca','Sobre a providência'],
['Considero infeliz quem nunca foi infeliz: atravessou a vida sem adversário.','Sêneca','Sobre a providência'],
['O maior obstáculo à vida é a espera, que depende do amanhã e perde o hoje.','Sêneca','Sobre a brevidade da vida'],
['Viver, Lucílio, é ser soldado.','Sêneca','Cartas a Lucílio, 96'],
['Conta cada dia como uma vida.','Sêneca','Cartas a Lucílio, 101'],
['Longo é o caminho pelos preceitos; curto e eficaz, pelos exemplos.','Sêneca','Cartas a Lucílio, 6'],
['Enquanto ensinam, os homens aprendem.','Sêneca','Cartas a Lucílio, 7'],
['Algumas coisas dependem de nós; outras, não.','Epicteto','Manual, 1'],
['Não são as coisas que perturbam os homens, mas o que eles pensam sobre elas.','Epicteto','Manual, 5'],
['Não queira que tudo aconteça como você deseja; deseje que aconteça como acontece, e viverá bem.','Epicteto','Manual, 8'],
['Nenhuma coisa grande surge de repente, como não surge um cacho de uvas ou um figo.','Epicteto','Diatribes, I'],
['Primeiro diga a si mesmo o que quer ser; depois faça o que tem de fazer.','Epicteto','Diatribes, III'],
['São as dificuldades que mostram o que os homens são.','Epicteto','Diatribes, I'],
['Quer progredir? Aceite parecer tolo nas coisas externas.','Epicteto','Manual, 13'],
['A doença atrapalha o corpo, mas não a vontade, se ela mesma não quiser.','Epicteto','Manual, 9'],
['Por quanto tempo ainda vai adiar exigir o melhor de si?','Epicteto','Manual, 51'],
['O bem-estar se alcança aos poucos, e ainda assim não é coisa pouca.','Zenão de Cício','em Diógenes Laércio, VII'],
['Temos dois ouvidos e uma só boca para ouvir mais e falar menos.','Zenão de Cício','em Diógenes Laércio, VII'],
['Uma vida sem exame não vale a pena ser vivida.','Sócrates','em Platão, Apologia'],
['O começo é a parte mais importante de qualquer trabalho.','Platão','A República, II'],
['As coisas que precisamos aprender para fazer, aprendemos fazendo.','Aristóteles','Ética a Nicômaco, II'],
['Tornamo-nos justos praticando a justiça, e corajosos praticando a coragem.','Aristóteles','Ética a Nicômaco, II'],
['Uma andorinha não faz verão, nem um só dia faz alguém feliz.','Aristóteles','Ética a Nicômaco, I'],
['Ninguém entra duas vezes no mesmo rio.','Heráclito','fragmento, em Platão, Crátilo'],
['O caráter de um homem é o seu destino.','Heráclito','fragmento 119'],
['Uma jornada de mil léguas começa debaixo dos pés.','Lao-Tsé','Tao Te Ching, 64'],
['Quem vence os outros é forte; quem vence a si mesmo é poderoso.','Lao-Tsé','Tao Te Ching, 33'],
['Conhece o inimigo e conhece a ti mesmo, e em cem batalhas não correrás perigo.','Sun Tzu','A Arte da Guerra, III'],
['Os vencedores primeiro vencem e só depois vão à guerra.','Sun Tzu','A Arte da Guerra, IV'],
['Aprender sem pensar é inútil; pensar sem aprender é perigoso.','Confúcio','Analectos, II'],
['Errar e não se corrigir: isso é errar.','Confúcio','Analectos, XV'],
['A gota cava a pedra não pela força, mas caindo muitas vezes.','Provérbio latino','a partir de Ovídio'],
['A sorte favorece os corajosos.','Virgílio','Eneida, X'],
];

const HOL_FIX = {'01-01':'Ano Novo','04-21':'Tiradentes','05-01':'Dia do Trabalho','09-07':'Independência','10-12':'N. Sra. Aparecida','11-02':'Finados','11-15':'República','11-19':'Dia da Bandeira','11-20':'Consciência Negra','12-25':'Natal'};

const DEF = {
  name: '',
  cats: [],
  quotes: [], gcal: true, hello: true, wall: 'horizonte', motion: true, sound: true, pages: 20, focus: 25, rest: 5, long: 15, cycle: 4, auto: false
};
const PICK = 'briefcase shield file-text clipboard-list users presentation crosshair package key-round truck phone mail graduation-cap book-open pen-line laptop dumbbell bike footprints waves heart-pulse stethoscope pill brain bed shower-head utensils coffee apple droplet sun moon star heart gift cake baby dog trees mountain plane car wrench hammer paintbrush shopping-cart wallet piggy-bank receipt banknote house landmark church music gamepad-2 camera lightbulb rocket trophy medal swords flame target flag bell clock zap smartphone'.split(' ');
const SWATCH = ['#ff3b3b','#ff7a1a','#ffc21a','#7ed957','#1fc7a4','#2fa8ff','#5b7cff','#a06bff','#ff5fa8','#c98a5a','#ff4f12','#ffc48f','#e6cf63','#66c6d9','#b9a3f5','#c9d1cb'];
const REMIND = [[0,'Na hora'],[10,'10 min antes'],[30,'30 min antes'],[60,'1 h antes'],[180,'3 h antes'],[1440,'1 dia antes'],[2880,'2 dias antes'],[10080,'1 semana antes']];
const REPEAT = [['','Não repete'],['daily','Todo dia'],['weekdays','Segunda a sexta'],['weekly','Toda semana'],['biweekly','A cada 2 semanas'],['monthly','Todo mês'],['yearly','Todo ano']];
