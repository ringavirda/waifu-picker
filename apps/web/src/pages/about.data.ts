export interface Part {
  name: string;
  version?: string;
  role: string;
  url: string;
}

export interface Group {
  title: string;
  parts: Part[];
}

export const groups: Group[] = [
  {
    title: "Website",
    parts: [
      {
        name: "React",
        version: "19",
        role: "Builds every page from components.",
        url: "https://react.dev",
      },
      {
        name: "Vite",
        version: "8",
        role: "Runs the dev server and bundles the site.",
        url: "https://vite.dev",
      },
      {
        name: "React Router",
        version: "7",
        role: "Maps each address to its page without reloading.",
        url: "https://reactrouter.com",
      },
      {
        name: "Redux Toolkit",
        version: "2",
        role: "Holds the app state; RTK Query fetches and caches server data.",
        url: "https://redux-toolkit.js.org",
      },
      {
        name: "Tailwind CSS",
        version: "4",
        role: "Styles the pages, dark and light.",
        url: "https://tailwindcss.com",
      },
      {
        name: "socket.io client",
        version: "4",
        role: "Receives votes, likes and comments live.",
        url: "https://socket.io",
      },
    ],
  },
  {
    title: "Server",
    parts: [
      {
        name: "NestJS",
        version: "12",
        role: "Serves the REST api and the Google sign-in.",
        url: "https://nestjs.com",
      },
      {
        name: "Prisma",
        version: "7",
        role: "Reads and writes the database and migrates its schema.",
        url: "https://www.prisma.io",
      },
      {
        name: "PostgreSQL",
        version: "18",
        role: "Stores users, polls, teams, votes, likes and comments.",
        url: "https://www.postgresql.org",
      },
      {
        name: "Valkey",
        version: "9",
        role: "Keeps the sessions and carries live events between servers.",
        url: "https://valkey.io",
      },
      {
        name: "socket.io",
        version: "4",
        role: "Pushes every change to the open pages.",
        url: "https://socket.io",
      },
    ],
  },
  {
    title: "Infrastructure",
    parts: [
      {
        name: "nginx",
        role: "Reverse proxy in front of the servers, and the cache for agent art and data.",
        url: "https://nginx.org",
      },
      {
        name: "Docker Compose",
        role: "Starts the whole site, database included, with one command.",
        url: "https://docs.docker.com/compose/",
      },
    ],
  },
  {
    title: "Data and art",
    parts: [
      {
        name: "Enka.Network",
        role: "Agent names, stats and art.",
        url: "https://enka.network",
      },
      {
        name: "ZenlessData",
        role: "Agent birthdays, datamined from the game.",
        url: "https://github.com/malu-no996/ZenlessData",
      },
    ],
  },
];
