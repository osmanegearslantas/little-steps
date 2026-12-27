import type { MoodDict } from './tr';

export const frMood: MoodDict = {
  question: 'Avant de commencer cette tâche, comment te sens-tu en ce moment ?',
  hint: 'Il n’y a pas de bonne ou de mauvaise réponse. J’ai une lettre rien que pour toi.',
  skip: 'Passer pour l’instant',
  greeting: 'Cher/Chère {name},',
  signature: 'De la personne qui te connaît le mieux,\ntoi 💛',
  another: 'Une autre lettre',
  start: 'Je suis prêt, on commence',
  screenTitle: 'Mon futur moi',
  opening: 'Tu as une lettre 💌',
  labels: {
    unmotivated: 'Très démotivé',
    tired: 'Fatigué',
    stressed: 'Stressé',
    anxious: 'Effrayé',
    overwhelmed: 'Débordé',
    unsure: 'Indécis',
    calm: 'Calme',
    ready: 'Prêt',
    excited: 'Enthousiaste',
  },
  letters: {
    unmotivated: [
      'Je sais que tu n’as aucune envie de « {task} » en ce moment. Ce n’est pas de la paresse ; ton cerveau rend juste le démarrage plus difficile qu’il ne l’est.\n\nMarché conclu ? Fais seulement le premier petit pas, on verra le reste plus tard. L’envie arrive souvent après avoir commencé, pas avant.',
      'Être démotivé, c’est tout à fait normal, et je ne vais pas te forcer.\n\nEssaie juste 2 minutes : ouvre une seule chose pour « {task} », regarde une seule chose. Si tu veux arrêter après 2 minutes, tu peux. Mais tu continueras sûrement, parce que c’est ce que tu fais toujours.',
      'Pas de motivation aujourd’hui, d’accord. On n’en a pas besoin ; un petit pas suffit.\n\nSouviens-toi à quel point tu te sentiras léger quand « {task} » sera fini. Offre cette légèreté à ton futur toi. Juste le premier pas, promis.',
    ],
    tired: [
      'Tu es fatigué et je le vois. Tu n’as pas à être parfait aujourd’hui.\n\nChoisis l’étape la plus facile de « {task} » et fais-la doucement. Avancer lentement, c’est quand même avancer. Une fois fini, tu auras mérité une belle pause.',
      'Ton énergie est peut-être basse, mais pas à zéro, et ça suffit.\n\nBois un verre d’eau, détends tes épaules, puis fais juste une étape de « {task} ». Sois doux avec toi ; essayer même fatigué, ça compte beaucoup.',
      'Aujourd’hui on roule en petite vitesse, et c’est très bien comme ça.\n\nFaisons « {task} » par petits morceaux, avec une grande respiration après chacun. Je suis là et je suis fier de toi.',
    ],
    stressed: [
      'D’abord, respire : inspire quatre secondes, retiens quatre, expire quatre.\n\n« {task} » n’est pas aussi gros qu’il en a l’air. Tu n’as pas tout à faire maintenant, juste la prochaine petite étape. Une chose à la fois. Tu peux le faire.',
      'Le stress montre que c’est important pour toi, et ce n’est pas une mauvaise chose.\n\nConcentre-toi seulement sur ce moment. Une étape de « {task} », puis une autre. Laisse le reste au minuteur.',
      'Mets de côté tout le reste dans ta tête ; ça peut attendre.\n\nTon seul travail maintenant, c’est « {task} », et seulement sa première étape. Baisse les épaules, desserre la mâchoire. On va finir calmement, sans se presser.',
    ],
    anxious: [
      'Avoir peur montre que c’est important pour toi. Le courage, ce n’est pas ne pas avoir peur, c’est essayer malgré la peur.\n\nLa première étape de « {task} » est petite et sans risque. Se tromper est permis. Je suis toujours de ton côté.',
      'Remercie la partie de toi qui s’inquiète ; elle essaie de te protéger. Mais cette fois, c’est toi qui tiens le volant.\n\nMême si « {task} » se passe mal, ce n’est pas la fin du monde. Ça se passera sûrement bien mieux que tu ne le crois. Commence, c’est tout.',
      'Tu as déjà eu peur d’autres choses et tu les as toutes surmontées. Celle-ci en fait partie.\n\nTu n’as pas à être parfait pour « {task} » ; essayer suffit. Fais un petit pas, puis observe comment tu te sens.',
    ],
    overwhelmed: [
      'J’ai l’impression que tout te tombe dessus en même temps, je sais. Mais là, on ne regarde qu’une seule chose : « {task} ».\n\nEt elle est déjà découpée en petites étapes. Le reste de la liste n’existe pas pour l’instant. Juste la première étape, la suite plus tard.',
      'Arrête-toi et respire. Tu n’as pas à tout régler aujourd’hui.\n\nNe regarde pas toute la montagne, seulement le caillou devant toi. Le premier caillou de « {task} » est minuscule. Soulève-le, puis on regardera le suivant.',
      'Se sentir débordé veut dire que beaucoup de choses comptent pour toi. Mais tu n’as pas à tout porter en même temps.\n\nPour l’instant, seulement « {task} ». Lance le minuteur et fais un seul pas. On pensera au reste ensemble plus tard.',
    ],
    unsure: [
      'Ne pas savoir par où commencer, c’est très normal. C’est pour ça qu’on a découpé le travail en petites étapes pour toi.\n\nRegarde la première étape de « {task} » et fais seulement celle-là. Agir plutôt que réfléchir, c’est le remède le plus rapide à l’indécision.',
      'N’attends pas le départ parfait ; il ne viendra peut-être jamais. N’importe quel départ vaut mieux que pas de départ du tout.\n\nChoisis l’étape de « {task} » qui te semble la plus facile. Il n’y a pas de mauvais choix. Le chemin s’éclaircit en avançant.',
      'Tu te sens peut-être un peu perdu, et c’est normal. La clarté vient souvent après avoir commencé.\n\nFais la première étape de « {task} » et demande-toi : « Et ensuite ? » La réponse viendra de là. J’ai confiance en toi.',
    ],
    calm: [
      'Être calme, c’est un super départ. Profitons de cette énergie paisible.\n\nAvance dans « {task} » étape par étape, sans te presser. En finissant, tu ajouteras un peu de fierté à ce calme.',
      'Il y a un bel équilibre en toi aujourd’hui ; prends-en soin.\n\nEntre dans « {task} » à ton rythme. Pose ton téléphone et reste juste avec cette chose. Dans cet état, tu fais du super travail.',
      'Un esprit calme est ton meilleur outil, et c’est le moment idéal.\n\nN’oublie pas de t’offrir une petite récompense quand « {task} » sera fini. Merci de prendre soin de toi aujourd’hui.',
    ],
    ready: [
      'C’est ça ! Si tu te sens prêt, ne faisons pas attendre cette énergie.\n\nLance le minuteur pour « {task} » et laisse-toi porter. Imagine dès maintenant à quel point tu te sentiras bien une fois fini.',
      'Être prêt, c’est la moitié du travail ; il ne reste plus qu’à le faire.\n\n« {task} » n’est pas trop pour toi. Concentre-toi, avance étape par étape et sois fier de toi. On y va !',
      'Souviens-toi de ce sentiment : prêt et fort. Repense à ce moment lors du prochain jour difficile.\n\nMaintenant, place à « {task} ». Ferme tout ce qui te distrait et brille. Je sais que tu vas y arriver.',
    ],
    excited: [
      'Cet enthousiasme est génial ! Transformons-le en carburant pour « {task} ».\n\nUn petit conseil : l’enthousiasme peut donner envie de tout faire d’un coup. Concentre-toi seulement sur la prochaine étape pour garder de l’énergie jusqu’au bout.',
      'C’est tellement bien que tu sois enthousiaste ; cette énergie est contagieuse !\n\nLance le minuteur pour « {task} » et avance avec ce bon sentiment. N’oublie pas de fêter ça à la fin ; tu le mérites.',
      'Chéris cette étincelle en toi ; tu peux faire de belles choses aujourd’hui.\n\nCommence par « {task} » et avance étape par étape. Pense à faire de petites pauses pour garder ton enthousiasme. Montre-toi ce dont tu es capable !',
    ],
  },
};
