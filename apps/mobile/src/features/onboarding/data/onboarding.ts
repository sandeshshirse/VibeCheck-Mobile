export type College = {
  id: string;
  name: string;
  city: string;
  label: string;
  members: number;
  domain: string;
  description: string;
  creator?: boolean;
};
export const colleges: College[] = [
  {
    id: "icem",
    name: "Indira College of Engineering and Management",
    city: "Pune",
    label: "ICEM",
    members: 152,
    domain: "indiraicem.ac.in",
    description:
      "Builders, designers and late-night thinkers. Your campus, your people.",
  },
  {
    id: "pccoe",
    name: "Pimpri Chinchwad College of Engineering",
    city: "Pune",
    label: "PCCOE",
    members: 120,
    domain: "pccoepune.com",
    description: "A sample college community for curious minds and big ideas.",
  },
  {
    id: "mit",
    name: "MIT Academy of Engineering",
    city: "Pune",
    label: "MIT AOE",
    members: 98,
    domain: "mitaoe.ac.in",
    description: "Make things. Meet people. Find your frequency.",
  },
];
// Authored for this UI milestone: the PRD defines quiz scope but contains no question bank.
export const vibeQuestions = [
  {
    title: "What's your go-to mood?",
    icon: "mood",
    options: [
      "Chill & relaxed",
      "Hyped & energetic",
      "Deep & thoughtful",
      "Fun & chaotic",
    ],
    tags: ["Chill", "Energetic", "Thoughtful", "Playful"],
  },
  {
    title: "What describes you best?",
    icon: "interest",
    options: [
      "I’m always gaming",
      "Music is my therapy",
      "I love deep conversations",
      "I’m out exploring",
    ],
    tags: ["Gaming", "Indie music", "Late-night talks", "Travel"],
  },
  {
    title: "Pick your ideal hangout",
    icon: "hangout",
    options: ["Mountains", "Beach", "City café", "Cozy home"],
    tags: ["Travel", "Adventure", "Coffee", "Homebody"],
  },
  {
    title: "Your friend needs you. You…",
    icon: "friend",
    options: [
      "Listen without judging",
      "Find a practical solution",
      "Make them laugh",
      "Plan a comforting hangout",
    ],
    tags: ["Empathetic", "Problem solver", "Playful", "Supportive"],
  },
  {
    title: "In a team, you usually…",
    icon: "team",
    options: [
      "Bring the ideas",
      "Make the plan",
      "Keep everyone connected",
      "Try something new",
    ],
    tags: ["Creative", "Organised", "Connector", "Curious"],
  },
  {
    title: "What matters most in a friendship?",
    icon: "values",
    options: [
      "Trust & honesty",
      "Deep conversations",
      "Fun & adventure",
      "Growing together",
    ],
    tags: ["Loyal", "Thoughtful", "Adventurous", "Growth minded"],
  },
] as const;
export const founderQuestions = [
  {
    title: "Your group chat has 437 unread messages. You…",
    options: [
      "Mute it. Inner peace first.",
      "Read every single one. For the lore.",
      "Drop a meme and disappear.",
    ],
  },
  {
    title: "New semester. Same awkward introductions?",
    options: [
      "Please give me a better icebreaker.",
      "I’m collecting future friends.",
      "My personality is still loading.",
    ],
  },
];
