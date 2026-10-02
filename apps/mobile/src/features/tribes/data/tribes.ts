import { colors } from "../../../shared/theme/tokens";
export type TribeId =
  "travel" | "movies" | "study" | "gossip" | "coding" | "sports";
export const tribes: {
  id: TribeId;
  title: string;
  line: string;
  color: string;
  pin: string;
  starter: string;
  reply: string;
  plan: string;
  place: string;
}[] = [
  {
    id: "travel",
    title: "Travel & Trips",
    line: "Let the trip leave the group chat.",
    color: colors.mint,
    pin: "Small trips, clear plans. Share the destination, timing and budget.",
    starter:
      "Anyone up for a local weekend walk? Keeping it easy and budget-friendly.",
    reply: "Yes! Somewhere reachable by public transport?",
    plan: "Weekend city walk",
    place: "Meet at the campus gate",
  },
  {
    id: "movies",
    title: "Movies & Stand-up",
    line: "Good films. Questionable hot takes.",
    color: colors.lavender,
    pin: "Use a spoiler warning. Tell us what you want to watch.",
    starter: "Movie night vote: mystery or comfort comedy?",
    reply: "Comfort comedy. My brain has submitted its resignation.",
    plan: "Comedy watch party",
    place: "Campus common room",
  },
  {
    id: "study",
    title: "Study & Exam Prep",
    line: "Academic comeback, together.",
    color: colors.yellow,
    pin: "Mention the subject and topic so the right study buddies can find you.",
    starter: "Anyone revising recursion? I can bring a few practice questions.",
    reply: "Count me in. A dry run on paper would help.",
    plan: "Recursion study circle",
    place: "Library discussion area",
  },
  {
    id: "gossip",
    title: "Campus Gossip",
    line: "Campus lore, without the low blows.",
    color: colors.lavender,
    pin: "Keep it kind. No private details or rumours targeting a person.",
    starter: "Which campus corner has the best post-lecture energy?",
    reply: "The canteen when the last lecture gets cancelled. Unmatched.",
    plan: "Canteen catch-up",
    place: "Campus canteen",
  },
  {
    id: "coding",
    title: "Coding & Tech",
    line: "Find your next build buddy.",
    color: colors.mint,
    pin: "Share your idea and what help you need. Beginners belong here too.",
    starter:
      "Tiny weekend project: a campus event board. Anyone want to pair up?",
    reply:
      "I can help with the UI. Keeping the scope small is the real boss fight.",
    plan: "Weekend build session",
    place: "Computer lab meeting area",
  },
  {
    id: "sports",
    title: "Sports & Gaming",
    line: "Touch grass. Or queue one more.",
    color: colors.yellow,
    pin: "Include the game, skill level and venue. Casual players welcome.",
    starter: "Casual badminton session? All skill levels welcome.",
    reply: "Joining for the company. My footwork is still in beta.",
    plan: "Casual badminton",
    place: "Campus sports court",
  },
];
export type Message = {
  id: string;
  tribe: TribeId;
  sender: "you" | "zoya" | "dev";
  text: string;
  time: number;
};
export type Plan = {
  id: string;
  tribe: TribeId;
  title: string;
  when: string;
  place: string;
  note: string;
  joined: boolean;
  own: boolean;
};
export function seed() {
  return {
    version: 1 as const,
    messages: tribes.flatMap((t, i) => [
      {
        id: `${t.id}-1`,
        tribe: t.id,
        sender: "zoya" as const,
        text: t.starter,
        time: 0,
      },
      {
        id: `${t.id}-2`,
        tribe: t.id,
        sender: "dev" as const,
        text: t.reply,
        time: 0,
      },
    ]),
    plans: tribes.map((t) => ({
      id: `${t.id}-sample`,
      tribe: t.id,
      title: t.plan,
      when: "Sample weekend plan · time to be agreed",
      place: t.place,
      note: "Bring your ideas. We’ll agree the details in the room.",
      joined: false,
      own: false,
    })),
  };
}
