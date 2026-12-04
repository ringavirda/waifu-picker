import {
  useAppSelector,
  useCreatePollMutation,
  useGetAgentsQuery,
  useListTeamsQuery,
} from "@waifu-picker/store";
import { POLL_LIMITS } from "@waifu-picker/contracts";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty } from "../../ui/states";
import { AgentPicker } from "./AgentPicker";
import { TeamPicker } from "./TeamPicker";

type Kind = "agent" | "team";

const kinds: { kind: Kind; label: string }[] = [
  { kind: "agent", label: "Agents" },
  { kind: "team", label: "Teams" },
];

export function NewPollPage() {
  const user = useAppSelector((state) => state.session.user);
  const loaded = useAppSelector((state) => state.session.loaded);
  const { data: agents } = useGetAgentsQuery();
  const { data: teams } = useListTeamsQuery();
  const [params] = useSearchParams();
  const [createPoll, { isLoading, isError }] = useCreatePollMutation();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<Kind>(
    params.get("kind") === "team" ? "team" : "agent",
  );
  const [touched, setTouched] = useState<string[] | null>(null);
  const withTeam = params.get("with");
  const seeded =
    kind === "team" && teams?.some((t) => t.id === withTeam) ? [withTeam!] : [];
  const picked = touched ?? seeded;

  if (!loaded) return null;
  if (!user) {
    return (
      <Empty title="Sign in to create a poll.">
        <Link to="/polls">Back to the polls</Link>
      </Empty>
    );
  }

  const canSubmit =
    title.trim().length > 0 &&
    picked.length >= POLL_LIMITS.optionsMin &&
    picked.length <= POLL_LIMITS.optionsMax &&
    !isLoading;

  const toggle = (id: string) =>
    setTouched(
      picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
    );

  const switchKind = (next: Kind) => {
    if (next === kind) return;
    setKind(next);
    setTouched([]);
  };

  const byId = new Map(agents?.map((a) => [a.id, a]));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await createPoll({
      kind,
      title: title.trim(),
      description: description.trim() || undefined,
      options: picked,
    });
    if (result.data) navigate(`/polls/${result.data.id}`);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
      <PageTitle title="Create a poll" />
      <div className="panel space-y-5 p-5 sm:p-6">
        <div className="flex gap-2">
          {kinds.map((k) => (
            <button
              key={k.kind}
              type="button"
              aria-pressed={kind === k.kind}
              onClick={() => switchKind(k.kind)}
              className={`btn ${kind === k.kind ? "btn-primary" : ""}`}
            >
              {k.label}
            </button>
          ))}
        </div>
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
            placeholder={
              kind === "team"
                ? "Which team is better?"
                : "Who is the best Stun agent?"
            }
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
      {kind === "team" ? (
        <TeamPicker
          teams={teams}
          agents={byId}
          picked={picked}
          onToggle={toggle}
          min={POLL_LIMITS.optionsMin}
          max={POLL_LIMITS.optionsMax}
        />
      ) : (
        <AgentPicker
          agents={agents}
          picked={picked}
          onToggle={toggle}
          min={POLL_LIMITS.optionsMin}
          max={POLL_LIMITS.optionsMax}
        />
      )}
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
