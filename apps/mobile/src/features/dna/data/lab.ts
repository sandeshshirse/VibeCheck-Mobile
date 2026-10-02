import { IconName } from "../../../shared/components/Artwork";
export type Question = {
  id: string;
  prompt: string;
  aside: string;
  options: string[];
};
export type Category = {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
  color: string;
  tags: string[];
  questions: Question[];
};
const q = (
  id: string,
  prompt: string,
  aside: string,
  options: string[],
): Question => ({ id, prompt, aside, options });
export const categories: Category[] = [
  {
    id: "friendship",
    title: "Friendship",
    subtitle: "Your people. Your kind of chaos.",
    icon: "heart",
    color: "#D9C9F2",
    tags: [
      "Small circle",
      "Big squad",
      "Deep talks",
      "Meme dealer",
      "Low maintenance",
      "Ride or die",
      "Spontaneous plans",
      "Quality time",
    ],
    questions: [
      q(
        "f1",
        "Your friend texts “we need to talk.” You…",
        "Be honest. The overthinking has already started.",
        [
          "Call them right away",
          "Ask what happened",
          "Give them some space",
          "Send a calming meme",
        ],
      ),
      q(
        "f2",
        "The group plan falls apart. What now?",
        "The group chat has entered its flop era.",
        [
          "Make a new plan",
          "Hang out with one friend",
          "Enjoy a solo evening",
          "Wait for the group",
        ],
      ),
      q(
        "f3",
        "What makes you feel close to someone?",
        "Different love languages. Same friendship energy.",
        [
          "Showing up consistently",
          "Laughing at silly things",
          "Having real conversations",
          "Doing things together",
        ],
      ),
    ],
  },
  {
    id: "coding",
    title: "Coding",
    subtitle: "A little logic. A little delulu.",
    icon: "bolt",
    color: "#DCEACF",
    tags: [
      "Frontend brain",
      "Backend wizard",
      "Hackathon mode",
      "AI curious",
      "Open source",
      "Side projects",
      "Debug detective",
      "Learning era",
    ],
    questions: [
      q(
        "c1",
        "It works. You have no idea why. Your move?",
        "The compiler is being suspiciously kind.",
        [
          "Ship a tiny test first",
          "Read every line again",
          "Ask a friend to review",
          "Celebrate, then investigate",
        ],
      ),
      q(
        "c2",
        "Pick your dream weekend project.",
        "Scope creep is not invited. Yet.",
        [
          "A beautiful app",
          "An AI experiment",
          "A game with friends",
          "A useful automation",
        ],
      ),
      q(
        "c3",
        "You hit a bug at 1 a.m. What next?",
        "Your brain also deserves a software update.",
        [
          "Sleep and revisit",
          "Try one small fix",
          "Ask my coding buddy",
          "Write it down and pause",
        ],
      ),
    ],
  },
  {
    id: "movies",
    title: "Movies",
    subtitle: "Main character, meet watchlist.",
    icon: "star",
    color: "#FFD64B",
    tags: [
      "Plot twist lover",
      "Comfort rewatches",
      "Anime hours",
      "Indie cinema",
      "Rom-com era",
      "Sci-fi brain",
      "Stand-up nights",
      "Film nerd",
    ],
    questions: [
      q(
        "m1",
        "You get the remote. What is the vibe?",
        "A group decision? In this economy?",
        [
          "Something comforting",
          "A wild thriller",
          "A comedy or stand-up",
          "Something nobody knows",
        ],
      ),
      q(
        "m2",
        "Someone spoils the ending. You…",
        "Spoiler etiquette is a real friendship test.",
        [
          "Still enjoy the journey",
          "Choose a different film",
          "Ask them to stop",
          "Laugh and watch anyway",
        ],
      ),
      q(
        "m3",
        "What stays with you after a great film?",
        "Credits rolling. Brain still buffering.",
        [
          "The characters",
          "The bigger idea",
          "The visuals and music",
          "The conversations after",
        ],
      ),
    ],
  },
  {
    id: "food",
    title: "Food",
    subtitle: "Powered by snacks & strong opinions.",
    icon: "moon",
    color: "#F3D6BA",
    tags: [
      "Street food fan",
      "Coffee ritual",
      "Spicy squad",
      "Sweet tooth",
      "Midnight snacks",
      "Home food wins",
      "Cafe explorer",
      "Cooking curious",
    ],
    questions: [
      q(
        "e1",
        "Post-exam celebration. First stop?",
        "Your answer sheet cannot hurt you here.",
        [
          "Street-food spot",
          "A cosy cafe",
          "Home-cooked comfort",
          "Somewhere totally new",
        ],
      ),
      q(
        "e2",
        "Your usual order is sold out. You…",
        "Character development, but make it lunch.",
        [
          "Try a recommendation",
          "Pick another favourite",
          "Explore a new place",
          "Ask what is freshest",
        ],
      ),
      q(
        "e3",
        "Your ideal meal with friends includes…",
        "The food is only half the story.",
        [
          "A long conversation",
          "Sharing lots of dishes",
          "Trying something new",
          "A familiar happy place",
        ],
      ),
    ],
  },
];
export type Entry = {
  tags: string[];
  level: number;
  answers: Record<string, string>;
  cursor: number;
};
export type LabState = Record<string, Entry>;
export const emptyEntry = (): Entry => ({
  tags: [],
  level: 1,
  answers: {},
  cursor: 0,
});
export const levels = ["Just curious", "Into it", "My thing"];
