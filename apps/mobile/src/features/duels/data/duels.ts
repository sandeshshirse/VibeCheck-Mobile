import { pack, Mode, Answer, score } from "../../friend-rounds/data/rounds";
import { Question } from "../../dna/data/lab";
import { DuelArt } from "../../../shared/components/DuelArtwork";
import { colors as c } from "../../../shared/theme/tokens";
export const duelCategories: {
  id: string;
  title: string;
  art: DuelArt;
  color: string;
  description: string;
}[] = [
  {
    id: "values",
    title: "Life & Values",
    art: "heart",
    color: c.yellow,
    description: "The things that matter to you.",
  },
  {
    id: "random",
    title: "Fun & Random",
    art: "mask",
    color: c.lavender,
    description: "Tiny choices. Unexpected conversations.",
  },
  {
    id: "deep",
    title: "Deep Talks",
    art: "talk",
    color: c.mint,
    description: "Leave small talk at the door.",
  },
  {
    id: "rather",
    title: "Would You Rather",
    art: "question",
    color: "#F8B7A4",
    description: "Two good options. Your kind of choice.",
  },
  {
    id: "pop",
    title: "Pop Culture",
    art: "film",
    color: "#BADAEF",
    description: "Films, music and your favourite stories.",
  },
  {
    id: "future",
    title: "Future & Goals",
    art: "rocket",
    color: c.lavender,
    description: "Your next chapter, in ten questions.",
  },
  {
    id: "relationships",
    title: "Relationships",
    art: "people",
    color: "#F8B7A4",
    description: "Friendship, care and connection.",
  },
  {
    id: "mix",
    title: "Custom Mix",
    art: "mix",
    color: c.mint,
    description: "Pick two or more categories to mix.",
  },
];
const sets: Record<string, [string, string[]][]> = {
  values: [
    [
      "What matters most in a friendship?",
      [
        "Trust & honesty",
        "Deep conversations",
        "Fun & adventure",
        "Growing together",
      ],
    ],
    [
      "A difficult decision comes up. You lean on…",
      ["My principles", "People I trust", "Practical facts", "Time to reflect"],
    ],
    [
      "What feels like success to you?",
      [
        "Helping someone",
        "Learning something",
        "Finishing a goal",
        "Feeling at peace",
      ],
    ],
    [
      "A promise becomes hard to keep. You…",
      [
        "Talk openly",
        "Ask for more time",
        "Find another way",
        "Explain what changed",
      ],
    ],
    [
      "Your ideal campus culture?",
      [
        "Everyone belongs",
        "Ideas get heard",
        "People help out",
        "Space to be yourself",
      ],
    ],
    [
      "A friend makes a mistake. What helps?",
      [
        "A kind conversation",
        "A chance to repair it",
        "Practical support",
        "Time without judgement",
      ],
    ],
    [
      "Which value guides your plans?",
      ["Curiosity", "Kindness", "Independence", "Commitment"],
    ],
    [
      "You have a free afternoon. You value…",
      [
        "Time with friends",
        "Time to recharge",
        "Trying something new",
        "Finishing something meaningful",
      ],
    ],
    [
      "What builds your trust?",
      [
        "Consistency",
        "Honest words",
        "Thoughtful actions",
        "Respect for boundaries",
      ],
    ],
    [
      "A cause you would give time to?",
      ["Education", "Environment", "Community care", "Creative expression"],
    ],
  ],
  random: [
    [
      "Your superpower for a day?",
      [
        "Teleportation",
        "Talk to animals",
        "Pause time",
        "Instant skill learning",
      ],
    ],
    [
      "Pick a campus sidekick.",
      [
        "A tiny dragon",
        "A talking cat",
        "A helpful robot",
        "A sarcastic pigeon",
      ],
    ],
    [
      "Surprise free period. You…",
      ["Find snacks", "Nap", "Start a game", "Explore somewhere"],
    ],
    [
      "Your life needs a soundtrack. Pick…",
      ["Indie pop", "Movie score", "Lo-fi beats", "Rock anthem"],
    ],
    [
      "A mystery box contains…",
      ["A map", "A camera", "A notebook", "A game controller"],
    ],
    [
      "Your dream club activity?",
      ["Treasure hunt", "Movie marathon", "Food crawl", "Improv night"],
    ],
    [
      "Choose a silly challenge.",
      [
        "No-phone afternoon",
        "Draw with eyes closed",
        "Invent a new snack",
        "Talk only in song titles",
      ],
    ],
    [
      "Your desk mascot?",
      ["A duck", "A dinosaur", "A plant", "A tiny astronaut"],
    ],
    [
      "An unexpected skill you want?",
      ["Juggling", "Beatboxing", "Magic tricks", "Origami"],
    ],
    [
      "Your group chat energy?",
      [
        "The meme finder",
        "The planner",
        "The quiet reader",
        "The story teller",
      ],
    ],
  ],
  deep: [
    [
      "What makes a conversation memorable?",
      [
        "Feeling understood",
        "A new perspective",
        "An honest story",
        "A good question",
      ],
    ],
    [
      "When do you think most clearly?",
      ["On a walk", "Late at night", "After talking", "In a quiet room"],
    ],
    [
      "What would you like more time for?",
      [
        "People I care about",
        "Creative work",
        "Understanding myself",
        "Exploring the world",
      ],
    ],
    [
      "Which question could keep you talking?",
      [
        "What makes home?",
        "Can people change?",
        "What is a good life?",
        "What shapes a memory?",
      ],
    ],
    [
      "A friend shares something personal. You…",
      [
        "Listen without fixing",
        "Ask how I can help",
        "Share if it helps",
        "Thank them for trusting me",
      ],
    ],
    [
      "What helps you feel grounded?",
      [
        "A familiar routine",
        "A person I trust",
        "Writing things down",
        "Time outdoors",
      ],
    ],
    [
      "A meaningful gift is…",
      [
        "A personal note",
        "Time together",
        "Something handmade",
        "A shared experience",
      ],
    ],
    [
      "How do you reflect on a busy week?",
      ["Journal", "Talk it through", "Go for a walk", "Take quiet time"],
    ],
    [
      "What kind of growth matters now?",
      [
        "Being kinder to myself",
        "Trying new things",
        "Expressing my needs",
        "Building consistency",
      ],
    ],
    [
      "How do you want friends to know you?",
      ["For my care", "For my curiosity", "For my humour", "For my honesty"],
    ],
  ],
  rather: [
    [
      "Would you rather plan…",
      ["A mountain trip", "A beach trip", "A city trip", "A staycation"],
    ],
    [
      "Pick your unlimited pass.",
      ["Books", "Concerts", "Movies", "Sports games"],
    ],
    [
      "Your ideal Saturday?",
      [
        "Café hopping",
        "Gaming with friends",
        "A creative workshop",
        "A long outdoor walk",
      ],
    ],
    [
      "Learn one skill instantly.",
      [
        "Play an instrument",
        "Speak a language",
        "Cook any dish",
        "Make beautiful art",
      ],
    ],
    ["Choose a study setting.", ["Library", "Café", "Home desk", "Group room"]],
    [
      "One year somewhere new. Where?",
      ["A busy city", "A quiet town", "Near the mountains", "By the sea"],
    ],
    [
      "Pick a small adventure.",
      ["A new food", "A new hobby", "A new place", "A new conversation"],
    ],
    [
      "One way to travel.",
      ["Train journey", "Road trip", "Cycling trail", "A long walk"],
    ],
    [
      "Host one gathering.",
      ["Dinner party", "Game night", "Movie night", "Book swap"],
    ],
    [
      "Your perfect break?",
      ["Sleep in", "Explore early", "Read all day", "Meet friends"],
    ],
  ],
  future: [
    [
      "A goal that excites you?",
      [
        "Build something useful",
        "Explore a new place",
        "Learn a craft",
        "Help a community",
      ],
    ],
    [
      "How do you start a big project?",
      [
        "Make a plan",
        "Try a small version",
        "Find a teammate",
        "Gather examples",
      ],
    ],
    [
      "Which work setting suits you?",
      [
        "Creative studio",
        "Small team",
        "Independent focus",
        "Busy collaborative space",
      ],
    ],
    [
      "A skill to develop this year?",
      ["Public speaking", "Problem solving", "Design", "Working with people"],
    ],
    [
      "Your dream team role?",
      ["Idea starter", "Builder", "Organiser", "Story teller"],
    ],
    [
      "What keeps you going?",
      ["Small progress", "Encouragement", "A clear purpose", "A good routine"],
    ],
    [
      "You get stuck on a goal. You…",
      [
        "Ask for help",
        "Change the approach",
        "Take a break",
        "Break it into steps",
      ],
    ],
    [
      "What would you love to create?",
      ["An app", "A film", "A business", "A community project"],
    ],
    [
      "After graduation, your priority?",
      [
        "Work experience",
        "More learning",
        "Trying an idea",
        "Exploring options",
      ],
    ],
    [
      "How do you celebrate progress?",
      [
        "Share with friends",
        "Write it down",
        "Take a break",
        "Start a new challenge",
      ],
    ],
  ],
};
export function duelPack(category: string, mix: string[] = []): Question[] {
  if (category === "pop") return pack("movies");
  if (category === "relationships") return pack("friendship");
  if (category === "mix") {
    const all = mix.map((x) => duelPack(x));
    return Array.from({ length: 10 }, (_, i) => ({
      ...all[i % all.length][Math.floor(i / all.length)],
      id: `mix-${i}`,
    }));
  }
  return (sets[category] || []).map(([prompt, options], i) => ({
    id: `duel-${category}-${i}`,
    prompt,
    options,
    aside: "Be real. There is no right or wrong answer.",
  }));
}
export type DuelSession = {
  id: string;
  peer: string;
  category: string;
  mix: string[];
  mode: Mode;
  reveal: "each" | "end";
  timed: boolean;
  answers: Answer[];
  stage: "question" | "reveal" | "result";
  created: number;
};
export type DuelRecord = {
  id: string;
  peer: string;
  category: string;
  mode: Mode;
  percent: number | null;
  hits: number;
  total: number;
  created: number;
};
export const record = (x: DuelSession): DuelRecord => ({
  id: x.id,
  peer: x.peer,
  category: x.category,
  mode: x.mode,
  ...score(x.answers, x.mode),
  created: x.created,
});
