import { PageTitle } from "../ui/PageTitle";

interface Part {
  name: string;
  version?: string;
  role: string;
  url: string;
}

const REPO = "https://github.com/ringavirda/waifu-picker";

const groups: { title: string; parts: Part[] }[] = [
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
        role: "Stores users, polls, votes, likes and comments.",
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

export function AboutPage() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <PageTitle title="About" />
        <p className="text-muted max-w-3xl text-lg">
          Waifu Picker runs on open-source software. These are the parts it is
          built from, and where its code lives.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title} className="panel p-6">
            <h2 className="mb-4 text-xl font-bold tracking-tight">
              {group.title}
            </h2>
            <ul className="divide-line divide-y">
              {group.parts.map((part) => (
                <li key={part.name} className="space-y-1 py-3">
                  <div className="flex items-baseline gap-2">
                    <a
                      href={part.url}
                      rel="noreferrer"
                      className="font-semibold"
                    >
                      {part.name}
                    </a>
                    {part.version && (
                      <span className="bg-raised text-muted rounded px-1.5 py-0.5 text-xs tabular-nums">
                        {part.version}
                      </span>
                    )}
                  </div>
                  <p className="text-muted text-sm">{part.role}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="panel space-y-4 p-6">
        <h2 className="text-xl font-bold tracking-tight">Source code</h2>
        <p className="text-muted">
          The code is on GitHub:{" "}
          <a href={REPO} rel="noreferrer">
            ringavirda/waifu-picker
          </a>
          . With Docker installed, these commands start the whole site on
          http://localhost:8080:
        </p>
        <pre className="bg-raised border-line overflow-x-auto rounded-lg border p-4 text-sm">
          <code>{`git clone ${REPO}.git
cd waifu-picker
cp .env.example .env
docker compose up --build`}</code>
        </pre>
      </section>
    </div>
  );
}
