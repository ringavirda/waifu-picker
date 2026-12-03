import {
  useAppSelector,
  useCreatePollMutation,
  useGetAgentsQuery,
} from "@waifu-picker/store";
import { POLL_LIMITS } from "@waifu-picker/contracts";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty } from "../../ui/states";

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
    return (
      <Empty title="Sign in to create a poll.">
        <Link to="/polls">Back to the polls</Link>
      </Empty>
    );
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

  const byId = new Map(agents?.map((a) => [a.id, a]));
  const full = picked.length >= POLL_LIMITS.optionsMax;

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
      <PageTitle title="Create a poll" />
      <div className="panel space-y-5 p-5 sm:p-6">
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            Title
            <span className="text-muted tabular-nums">
              {title.length}/{POLL_LIMITS.titleMax}
            </span>
          </span>
          <input
            value={title}
            maxLength={POLL_LIMITS.titleMax}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Who is the best Stun agent?"
            className="field"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            Description
            <span className="text-muted tabular-nums">
              {description.length}/{POLL_LIMITS.descriptionMax}
            </span>
          </span>
          <textarea
            value={description}
            maxLength={POLL_LIMITS.descriptionMax}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className="field"
          />
        </label>
      </div>
      <div className="panel space-y-4 p-5 sm:p-6">
        <p className="flex justify-between text-sm font-medium">
          Agents
          <span className="text-muted">
            {picked.length} picked, {POLL_LIMITS.optionsMin} to{" "}
            {POLL_LIMITS.optionsMax}
          </span>
        </p>
        <ul className="flex min-h-10 flex-wrap gap-2">
          {picked.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                aria-label={`Remove ${nameOf(id)}`}
                className="bg-primary text-on-primary flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-semibold hover:opacity-85"
              >
                <img
                  src={byId.get(id)?.iconUrl}
                  alt=""
                  className="bg-page h-7 w-7 rounded-full"
                />
                {nameOf(id)}
                <span aria-hidden="true">x</span>
              </button>
            </li>
          ))}
          {picked.length === 0 && (
            <li className="text-muted self-center text-sm">
              Pick at least {POLL_LIMITS.optionsMin} agents below.
            </li>
          )}
        </ul>
        <input
          type="search"
          aria-label="Search agents"
          placeholder="Search agents"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="field"
        />
        <ul className="grid max-h-80 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {matches.map((agent) => (
            <li key={agent.id}>
              <button
                type="button"
                disabled={full}
                onClick={() => toggle(agent.id)}
                className="border-line hover:border-muted hover:bg-raised flex w-full cursor-pointer items-center gap-3 rounded-lg border p-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                <img
                  src={agent.iconUrl}
                  alt=""
                  loading="lazy"
                  className="bg-raised h-9 w-9 rounded-full"
                />
                <span className="font-medium">{agent.name}</span>
                <span className="text-muted ml-auto pr-2 text-xs">
                  {agent.element}, {agent.rank}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {isError && (
        <p role="alert" className="text-danger">
          The poll could not be created. Check the fields.
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        <Link to="/polls" className="btn">
          Cancel
        </Link>
        <button type="submit" disabled={!canSubmit} className="btn btn-primary">
          Create
        </button>
      </div>
    </form>
  );
}
