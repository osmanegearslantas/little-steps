import type { MoodDict } from './tr';

export const enMood: MoodDict = {
  question: 'Before you start this task, how are you feeling right now?',
  hint: 'There’s no right or wrong answer. I have a letter just for you.',
  skip: 'Skip for now',
  greeting: 'Dear {name},',
  signature: 'From the one who knows you best,\nyou 💛',
  another: 'Another letter',
  start: 'I’m ready, let’s start',
  screenTitle: 'Future Me',
  opening: 'You’ve got a letter 💌',
  labels: {
    unmotivated: 'Really unmotivated',
    tired: 'Tired',
    stressed: 'Stressed',
    anxious: 'Scared',
    overwhelmed: 'Overwhelmed',
    unsure: 'Unsure',
    calm: 'Calm',
    ready: 'Ready',
    excited: 'Excited',
  },
  letters: {
    unmotivated: [
      'I know you have zero desire to do “{task}” right now. That isn’t laziness; your brain is just making starting look harder than it is.\n\nDeal? Do only the first tiny step and we’ll think about the rest later. Motivation usually shows up after you start, not before.',
      'Feeling unmotivated is completely normal, and I won’t push you.\n\nJust try 2 minutes: open one thing for “{task}”, look at one thing. If you want to stop after 2 minutes, you can. But you’ll probably keep going, because that’s what you always do.',
      'No motivation today, okay. We don’t need it; one small step is enough.\n\nRemember how light you’ll feel when “{task}” is done. Give that lightness to your future self as a gift. Just the first step, promise.',
    ],
    tired: [
      'You’re tired and I see it. You don’t have to be perfect today.\n\nPick the easiest step of “{task}” and do it slowly. Slow progress is still progress. When it’s done, you’ll have earned a lovely break.',
      'Your energy may be low, but it isn’t zero, and that’s enough.\n\nDrink a glass of water, relax your shoulders, then take just one step on “{task}”. Be kind to yourself; trying even while tired means a lot.',
      'We’re in low gear today, and that’s totally fine.\n\nLet’s do “{task}” in short pieces, with a deep breath after each one. I’m right here and I’m proud of you.',
    ],
    stressed: [
      'First, take a breath: in for four seconds, hold for four, out for four.\n\n“{task}” isn’t as big as it looks. You don’t have to do it all now, just the next small step. One thing at a time. You can do this.',
      'Stress shows that this matters to you, and that’s not a bad thing.\n\nNow focus only on this moment. One step on “{task}”, then another. Leave the rest to the timer.',
      'Put everything else in your head aside for now; it can wait.\n\nYour only job right now is “{task}”, and only its first step. Drop your shoulders, unclench your jaw. We’ll finish it calmly, no rush.',
    ],
    anxious: [
      'Being scared shows this matters to you. Courage isn’t having no fear; it’s trying while you’re afraid.\n\nThe first step of “{task}” is small and safe. Mistakes are allowed. I’m always on your side.',
      'Thank the worried part of you; it’s trying to protect you. But this time you’re the one at the wheel.\n\nEven if “{task}” goes badly, it’s not the end of the world. It will most likely go much better than you think. Just start.',
      'You’ve been scared of things before and you got through every one. This is one of them.\n\nYou don’t have to be perfect at “{task}”; trying is enough. Take one small step, then notice how you feel.',
    ],
    overwhelmed: [
      'It feels like everything is hitting you at once, I know. But right now we’re looking at just one thing: “{task}”.\n\nAnd it’s already split into small steps. The rest of the list doesn’t exist for now. Just the first step, the rest later.',
      'Stop and take a breath. You don’t have to solve everything today.\n\nDon’t look at the whole mountain, just the one stone in front of you. The first stone of “{task}” is tiny. Lift it, then we’ll look at the next.',
      'Feeling overwhelmed means you care about a lot of things. But you don’t have to carry them all at once.\n\nFor now, only “{task}”. Let the timer start and take just one step. We’ll think about the rest together later.',
    ],
    unsure: [
      'Not knowing where to start is completely normal. That’s why we split the work into small steps for you.\n\nLook at the first step of “{task}” and do only that. Doing instead of thinking is the fastest cure for indecision.',
      'Don’t wait for the perfect start; it may never come. Any start beats no start.\n\nPick the step of “{task}” that looks easiest. There’s no wrong choice. The path gets clearer as you move.',
      'You might feel confused, and that’s okay. Clarity usually comes after you begin.\n\nDo the first step of “{task}” and ask yourself, “What’s next?” The answer will come from there. I believe in you.',
    ],
    calm: [
      'Being calm is a wonderful start. Let’s use this peaceful energy.\n\nMove through “{task}” step by step, without rushing. When you finish, you’ll add a little pride on top of this calm.',
      'There’s a lovely balance in you today; take good care of it.\n\nEase into “{task}” at your own pace. Put your phone aside and stay with just this one thing. You do great work in this state.',
      'A calm mind is your strongest tool, and now is the perfect time.\n\nDon’t forget to give yourself a small reward when “{task}” is done. Thank you for taking care of yourself today.',
    ],
    ready: [
      'That’s it! If you feel ready, let’s not keep this energy waiting.\n\nStart the timer for “{task}” and let yourself flow. Imagine right now how good you’ll feel when it’s done.',
      'Being ready is half the work; all that’s left is doing it.\n\n“{task}” is not too much for you. Focus, go step by step, and be proud of yourself. Let’s go!',
      'Remember this feeling: ready and strong. Think of this moment on the next hard day.\n\nNow it’s time for “{task}”. Close everything that distracts you and shine. I know you’ll make it.',
    ],
    excited: [
      'This excitement is amazing! Let’s turn it into fuel for “{task}”.\n\nOne small tip: excitement can make you want to jump into everything at once. Focus only on the next step so your energy lasts to the end.',
      'It’s so nice that you’re excited; this energy is contagious!\n\nStart the timer for “{task}” and ride this good feeling. Don’t forget to celebrate when you finish; you deserve it.',
      'Love this spark inside you; you can do great things today.\n\nStart with “{task}” and go step by step. Remember to take short breaks so your excitement doesn’t burn out. Go show yourself what you can do!',
    ],
  },
};
