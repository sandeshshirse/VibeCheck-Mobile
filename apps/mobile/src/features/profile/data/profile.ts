export type Profile = {
  name: string;
  headline: string;
  bio: string;
  avatar: number;
  tags: string[];
};
export const initialProfile: Profile = {
  name: "Aarohi Patil",
  headline: "Design enthusiast · Night thinker",
  bio: "A little bit of chaos. A lot of good intentions.",
  avatar: 0,
  tags: ["Design", "Indie music", "Late-night talks", "Coffee"],
};
export const availableTags = [
  "Design",
  "Indie music",
  "Late-night talks",
  "Coffee",
  "Books",
  "Gaming",
  "Cinema",
  "Travel",
  "Art",
  "Startups",
  "Memes",
  "Photography",
];
export function validateProfile(p: Profile) {
  if (!p.name.trim()) return "Add a name so your people know what to call you.";
  if (p.name.trim().length > 40) return "Keep your name within 40 characters.";
  if (p.headline.length > 70) return "Keep your headline within 70 characters.";
  if (p.bio.length > 140) return "Keep your bio within 140 characters.";
  return "";
}
