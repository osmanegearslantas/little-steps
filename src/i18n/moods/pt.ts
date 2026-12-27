import type { MoodDict } from './tr';

export const ptMood: MoodDict = {
  question: 'Antes de começar esta tarefa, como você está se sentindo agora?',
  hint: 'Não existe resposta certa ou errada. Tenho uma carta só para você.',
  skip: 'Pular por enquanto',
  greeting: 'Querido(a) {name},',
  signature: 'De quem mais te conhece,\nvocê 💛',
  another: 'Outra carta',
  start: 'Estou pronto, vamos começar',
  screenTitle: 'Meu eu do futuro',
  opening: 'Você recebeu uma carta 💌',
  labels: {
    unmotivated: 'Muito desmotivado',
    tired: 'Cansado',
    stressed: 'Estressado',
    anxious: 'Com medo',
    overwhelmed: 'Sobrecarregado',
    unsure: 'Indeciso',
    calm: 'Tranquilo',
    ready: 'Pronto',
    excited: 'Animado',
  },
  letters: {
    unmotivated: [
      'Eu sei que agora você não tem nenhuma vontade de “{task}”. Não é preguiça; seu cérebro só está fazendo o começo parecer mais difícil do que é.\n\nCombinado? Faça só o primeiro passinho e a gente pensa no resto depois. A vontade costuma aparecer depois que você começa, não antes.',
      'Estar desmotivado é totalmente normal, e eu não vou te pressionar.\n\nTente só 2 minutos: abra uma coisa para “{task}”, olhe uma coisa só. Se depois de 2 minutos quiser parar, pode. Mas provavelmente vai continuar, porque é isso que você sempre faz.',
      'Hoje não tem motivação, tudo bem. Nem precisamos dela; um passo pequeno basta.\n\nLembre como você vai se sentir leve quando “{task}” estiver feito. Dê essa leveza de presente para o seu eu do futuro. Só o primeiro passo, prometo.',
    ],
    tired: [
      'Você está cansado e eu vejo isso. Hoje você não precisa ser perfeito.\n\nEscolha o passo mais fácil de “{task}” e faça devagar. Avançar devagar também é avançar. Quando terminar, vai merecer uma boa pausa.',
      'Sua energia pode estar baixa, mas não está zerada, e isso basta.\n\nBeba um copo de água, solte os ombros e dê só um passo em “{task}”. Seja gentil com você; tentar mesmo cansado vale muito.',
      'Hoje estamos em marcha lenta, e está tudo bem.\n\nVamos fazer “{task}” em pedacinhos, com uma respiração funda depois de cada um. Estou aqui e tenho orgulho de você.',
    ],
    stressed: [
      'Primeiro, respire: inspire por quatro segundos, segure por quatro, solte por quatro.\n\n“{task}” não é tão grande quanto parece. Você não precisa fazer tudo agora, só o próximo passinho. Uma coisa de cada vez. Você consegue.',
      'O estresse mostra que isso é importante para você, e isso não é ruim.\n\nAgora foque só neste momento. Um passo de “{task}”, depois outro. Deixe o resto com o cronômetro.',
      'Deixe de lado tudo o mais que está na sua cabeça; pode esperar.\n\nSeu único trabalho agora é “{task}”, e só o primeiro passo. Abaixe os ombros, relaxe a mandíbula. Vamos terminar com calma, sem pressa.',
    ],
    anxious: [
      'Ter medo mostra que isso importa para você. Coragem não é não ter medo; é tentar mesmo com medo.\n\nO primeiro passo de “{task}” é pequeno e seguro. Errar é permitido. Estou sempre do seu lado.',
      'Agradeça à parte de você que se preocupa; ela está tentando te proteger. Mas desta vez quem está no volante é você.\n\nMesmo que “{task}” dê errado, não é o fim do mundo. Provavelmente vai dar muito mais certo do que você imagina. Só comece.',
      'Você já teve medo de outras coisas e superou todas. Esta é só mais uma.\n\nVocê não precisa ser perfeito em “{task}”; tentar já basta. Dê um passo pequeno e depois veja como se sente.',
    ],
    overwhelmed: [
      'Parece que tudo está caindo em cima de você ao mesmo tempo, eu sei. Mas agora vamos olhar só uma coisa: “{task}”.\n\nE ela já está dividida em passos pequenos. O resto da lista não existe por enquanto. Só o primeiro passo; o resto, depois.',
      'Pare e respire. Você não precisa resolver tudo hoje.\n\nNão olhe a montanha inteira, só a pedra na sua frente. A primeira pedra de “{task}” é minúscula. Levante-a e depois olhamos a próxima.',
      'Sentir-se sobrecarregado significa que você se importa com muita coisa. Mas não precisa carregar tudo de uma vez.\n\nPor enquanto, só “{task}”. Deixe o cronômetro começar e dê um único passo. O resto a gente pensa junto depois.',
    ],
    unsure: [
      'Não saber por onde começar é muito normal. Por isso dividimos o trabalho em passos pequenos para você.\n\nOlhe o primeiro passo de “{task}” e faça só ele. Fazer em vez de pensar é o que mais rápido acaba com a indecisão.',
      'Não espere o começo perfeito; ele pode nunca chegar. Qualquer começo é melhor do que nenhum.\n\nEscolha o passo de “{task}” que parecer mais fácil. Não existe escolha errada. O caminho fica mais claro conforme você anda.',
      'Talvez você esteja confuso, e tudo bem. A clareza costuma vir depois que a gente começa.\n\nFaça o primeiro passo de “{task}” e pergunte a si mesmo: “E agora?”. A resposta vai surgir dali. Eu confio em você.',
    ],
    calm: [
      'Estar tranquilo é um ótimo começo. Vamos aproveitar essa energia serena.\n\nAvance em “{task}” passo a passo, sem pressa. Ao terminar, você vai somar um pouco de orgulho a essa calma.',
      'Hoje existe um equilíbrio bonito em você; cuide bem dele.\n\nEntre em “{task}” no seu próprio ritmo. Deixe o celular de lado e fique só com isso. Nesse estado você faz um trabalho incrível.',
      'Uma mente tranquila é sua ferramenta mais forte, e agora é o momento perfeito.\n\nNão esqueça de se dar uma pequena recompensa quando “{task}” estiver feito. Obrigado por cuidar de você hoje.',
    ],
    ready: [
      'É isso aí! Se você se sente pronto, não vamos deixar essa energia esperando.\n\nInicie o cronômetro para “{task}” e entre no fluxo. Imagine desde já como vai se sentir bem quando terminar.',
      'Estar pronto é metade do trabalho; só falta fazer.\n\n“{task}” não é demais para você. Foque, vá passo a passo e sinta orgulho de você. Vamos lá!',
      'Lembre desta sensação: pronto e forte. Pense neste momento no próximo dia difícil.\n\nAgora é hora de “{task}”. Feche tudo o que te distrai e brilhe. Eu sei que você vai conseguir.',
    ],
    excited: [
      'Que animação incrível! Vamos transformar isso em combustível para “{task}”.\n\nUma dica: a animação pode dar vontade de pular para tudo ao mesmo tempo. Foque só no próximo passo para a energia durar até o fim.',
      'Que bom que você está animado; essa energia é contagiante!\n\nInicie o cronômetro para “{task}” e siga com essa sensação boa. Não esqueça de comemorar quando terminar; você merece.',
      'Ame essa faísca dentro de você; hoje você pode fazer coisas incríveis.\n\nComece por “{task}” e vá passo a passo. Faça pausas curtas para a animação não acabar. Mostre a si mesmo do que é capaz!',
    ],
  },
};
