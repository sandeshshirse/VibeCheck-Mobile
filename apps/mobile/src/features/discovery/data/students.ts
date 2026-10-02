export type Student = {
  id: string;
  name: string;
  college: string;
  year: string;
  line: string;
  bio: string;
  tags: string[];
  worlds: string[];
  avatar: number;
  quote: string;
};
export const myCollege = "Indira College · Pune";
export const students: Student[] = [
  {
    id: "riya",
    name: "Riya Shah",
    college: myCollege,
    year: "2nd year · IT",
    line: "Design brain. Coffee bloodstream.",
    bio: "Usually sketching app ideas or convincing someone to try a tiny new cafe. Looking for people who make ordinary college days feel a little more interesting.",
    tags: ["Design", "Coffee", "Indie music", "Photography"],
    worlds: ["food", "movies", "friendship"],
    avatar: 0,
    quote: "“One coffee and we can solve the world.”",
  },
  {
    id: "kabir",
    name: "Kabir Mehta",
    college: myCollege,
    year: "2nd year · Computer",
    line: "Ships side projects. Forgets to sleep.",
    bio: "Frontend experiments, weekend football and a watchlist that is getting out of hand. Would love a small crew to build things and laugh at the bugs.",
    tags: ["Gaming", "Design", "Startups", "Coffee"],
    worlds: ["coding", "movies", "food"],
    avatar: 1,
    quote: "“The bug is probably a feature. Probably.”",
  },
  {
    id: "zoya",
    name: "Zoya Khan",
    college: "MIT-WPU · Pune",
    year: "1st year · Design",
    line: "Collecting stories, not unread messages.",
    bio: "Books, indie music and long conversations with no agenda. Always up for a museum, a walk or a film that makes us debate the ending.",
    tags: ["Books", "Indie music", "Art", "Travel"],
    worlds: ["movies", "friendship", "food"],
    avatar: 2,
    quote: "“Let’s get lost somewhere with good music.”",
  },
  {
    id: "dev",
    name: "Dev Kulkarni",
    college: myCollege,
    year: "3rd year · IT",
    line: "Hackathon mode. Snack breaks mandatory.",
    bio: "Curious about AI, open source and how things work. Happy to pair on a project, share notes or just argue about the best street-food spot.",
    tags: ["Startups", "Gaming", "Memes", "Travel"],
    worlds: ["coding", "food", "friendship"],
    avatar: 3,
    quote: "“Build something silly. Learn something serious.”",
  },
];
