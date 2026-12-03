import {
  useAppSelector,
  useCreatePollMutation,
  useGetAgentsQuery,
} from "@waifu-picker/store";
import { POLL_LIMITS } from "@waifu-picker/contracts";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

const field = "w-full rounded border border-gray-300 bg-white px-2 py-1";

export function NewPollPage() {
  const user = useAppSelector((state) => state.session.user);
  const loaded = useAppSelector((state) => state.session.loaded);
  const { data: agents } = useGetAgentsQuery();
  const [createPoll, { isLoading, isError }] = useCreatePollMutation();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  if (!loaded) return null;
  if (!user) {
    return <p>Sign in to create a poll.</p>;
  }

  const needle = search.trim().toLowerCase();
  const matches = (agents ?? []).filter(
    (a) => !picked.includes(a.id) && a.name.toLowerCase().includes(needle),
  );
  const nameOf = (id: string) => agents?.find((a) => a.id === id)?.name ?? id;
  const canSubmit =
    title.trim().length > 0 &&
    picked.length >= POLL_LIMITS.optionsMin &&
    !isLoading;

  const toggle = (id: string) =>
    setPicked((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await createPoll({
      title: title.trim(),
      description: description.trim() || undefined,
      options: picked,
    });
    if (result.data) navigate(`/polls/${result.data.id}`);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">Create a poll</h1>
      <label className="block">
        Title ({title.length}/{POLL_LIMITS.titleMax})
        <input
          value={title}
          maxLength={POLL_LIMITS.titleMax}
          onChange={(event) => setTitle(event.target.value)}
          className={field}
        />
      </label>
      <label className="block">
        Description ({description.length}/{POLL_LIMITS.descriptionMax})
        <textarea
          value={description}
          maxLength={POLL_LIMITS.descriptionMax}
          onChange={(event) => setDescription(event.target.value)}
          className={field}
        />
      </label>
      <div>
        <p>
          Agents ({picked.length} picked, {POLL_LIMITS.optionsMin} to{" "}
          {POLL_LIMITS.optionsMax})
        </p>
        <ul className="flex flex-wrap gap-2 py-2">
          {picked.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                aria-label={`Remove ${nameOf(id)}`}
                className="bg-primary cursor-pointer rounded px-2 py-1 text-white"
              >
                {nameOf(id)} x
              </button>
            </li>
          ))}
        </ul>
        <input
          type="search"
          aria-label="Search agents"
          placeholder="Search agents"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={field}
        />
        <ul className="mt-2 grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
          {matches.map((agent) => (
            <li key={agent.id}>
              <button
                type="button"
                disabled={picked.length >= POLL_LIMITS.optionsMax}
                onClick={() => toggle(agent.id)}
                className="flex w-full cursor-pointer items-center gap-2 rounded border border-gray-200 bg-white p-1 text-left disabled:opacity-50"
              >
                <img
                  src={agent.iconUrl}
                  alt=""
                  loading="lazy"
                  className="h-8 w-8 rounded-full bg-gray-200"
                />
                {agent.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {isError && (
        <p role="alert">The poll could not be created. Check the fields.</p>
      )}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={!canSubmit}
          className="bg-primary cursor-pointer rounded px-4 py-2 text-white disabled:opacity-50"
        >
          Create
        </button>
        <Link to="/polls">Cancel</Link>
      </div>
    </form>
  );
}
