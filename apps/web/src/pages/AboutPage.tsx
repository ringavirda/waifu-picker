import { PageTitle } from "../ui/PageTitle";
import { groups } from "./about.data";

const REPO = "https://github.com/ringavirda/waifu-picker";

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
cp env/local.env.example env/local.env
docker compose --env-file env/local.env up --build`}</code>
        </pre>
      </section>
    </div>
  );
}
