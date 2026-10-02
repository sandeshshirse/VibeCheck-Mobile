import { categories, Question } from "../../dna/data/lab";
export type Mode = "similarity" | "prediction";
const extra: Record<string, [string, string[]][]> = {
  friendship: [
    [
      "Your ideal catch-up?",
      ["A long walk", "A café chat", "A game night", "A quiet call"],
    ],
    [
      "A friend needs support. What helps you help?",
      [
        "Listen first",
        "Ask what they need",
        "Offer practical help",
        "Check in later",
      ],
    ],
    [
      "Your social battery is empty. You…",
      [
        "Say it directly",
        "Suggest a shorter hangout",
        "Reschedule",
        "Choose a quiet plan",
      ],
    ],
    [
      "Who usually makes the plan?",
      ["Me", "My friend", "We take turns", "Nobody; it just happens"],
    ],
    [
      "Your friend replies late. Your default?",
      [
        "They are busy",
        "Check in once",
        "Wait for them",
        "Ask about reply preferences",
      ],
    ],
    [
      "Pick a friendship side quest.",
      [
        "Try a new hobby",
        "Explore campus",
        "Cook together",
        "Trade favourite songs",
      ],
    ],
    [
      "A disagreement happens. Your next move?",
      [
        "Talk now",
        "Think then talk",
        "Ask for their perspective",
        "Agree on some space",
      ],
    ],
  ],
  coding: [
    [
      "Pick a weekend build.",
      ["An app", "A game", "An automation", "A website"],
    ],
    [
      "Your favourite learning format?",
      [
        "Video walkthrough",
        "Documentation",
        "Hands-on exercise",
        "Pair programming",
      ],
    ],
    [
      "Hackathon role?",
      [
        "Plan the idea",
        "Build the core",
        "Design the experience",
        "Present the demo",
      ],
    ],
    [
      "A new tool drops. Your move?",
      ["Try it now", "Read the docs", "Wait for reviews", "Use it when needed"],
    ],
    [
      "Your code works. What next?",
      ["Write tests", "Polish the UI", "Refactor", "Share a demo"],
    ],
    [
      "Preferred coding company?",
      ["Solo focus", "A coding buddy", "Small team", "Community session"],
    ],
    [
      "Pick your next rabbit hole.",
      ["AI", "App development", "Cybersecurity", "Algorithms"],
    ],
  ],
  movies: [
    [
      "The perfect movie night?",
      ["Cinema", "Home with friends", "Solo headphones", "Outdoor screening"],
    ],
    ["Pick a story mood.", ["Comedy", "Mystery", "Adventure", "Slice of life"]],
    [
      "Spoiler policy?",
      [
        "No hints at all",
        "Small hints are fine",
        "Tell me the premise",
        "I do not mind spoilers",
      ],
    ],
    [
      "End credits roll. You…",
      [
        "Discuss the ending",
        "Look up the cast",
        "Queue another film",
        "Sit with the story",
      ],
    ],
    [
      "Subtitles or dubbing?",
      [
        "Original with subtitles",
        "Dubbed",
        "Depends on the film",
        "Either is fine",
      ],
    ],
    [
      "A series has ten seasons. You…",
      [
        "Commit to it",
        "Try a few episodes",
        "Watch with a friend",
        "Pick a shorter series",
      ],
    ],
    [
      "Who picks the film?",
      [
        "Take turns",
        "Vote together",
        "Host picks",
        "Find something new to all",
      ],
    ],
  ],
  food: [
    [
      "Your comfort-food setting?",
      ["Home kitchen", "Street-food stall", "Campus canteen", "Favourite café"],
    ],
    [
      "The menu is enormous. You…",
      [
        "Order my usual",
        "Try something new",
        "Ask for a recommendation",
        "Share a few dishes",
      ],
    ],
    [
      "Cooking with friends?",
      ["I lead", "I help prep", "I taste-test", "I do the dishes"],
    ],
    [
      "Pick a snack break.",
      [
        "Something crunchy",
        "Something sweet",
        "Something spicy",
        "A warm drink",
      ],
    ],
    [
      "How do you pick a place?",
      [
        "Dietary needs first",
        "Budget first",
        "Location first",
        "Something new",
      ],
    ],
    [
      "A friend dislikes your favourite food. You…",
      [
        "More for me",
        "Offer another dish",
        "Ask what they like",
        "Try their favourite",
      ],
    ],
    [
      "Food outing energy?",
      [
        "Planned reservation",
        "Spontaneous walk",
        "Quick takeaway",
        "Cook at home",
      ],
    ],
  ],
};
export function pack(category: string): Question[] {
  const cat = categories.find((c) => c.id === category);
  if (!cat || !extra[category]) return [];
  return [
    ...cat.questions,
    ...extra[category].map(([prompt, options], i) => ({
      id: `${category}-round-v1-${i}`,
      prompt,
      options,
      aside: "No right answer. Just your kind of everyday.",
    })),
  ];
}
export type Answer = {
  self: number | null;
  guess: number | null;
  peer: number;
  peerGuess: number;
};
export function score(answers: Answer[], mode: Mode) {
  let hits = 0,
    total = 0;
  for (const a of answers) {
    if (a.self === null) continue;
    if (mode === "similarity") {
      total++;
      if (a.self === a.peer) hits++;
    } else if (a.guess !== null) {
      total += 2;
      if (a.guess === a.peer) hits++;
      if (a.peerGuess === a.self) hits++;
    }
  }
  return {
    hits,
    total,
    percent: total ? Math.round((hits / total) * 100) : null,
  };
}
