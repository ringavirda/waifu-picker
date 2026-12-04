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
import { AgentPicker } from "./AgentPicker";

export function NewPollPage() {
  const user = useAppSelector((state) => state.session.user);
  const loaded = useAppSelector((state) => state.session.loaded);
  const { data: agents } = useGetAgentsQuery();
  const [createPoll, { isLoading, isError }] = useCreatePollMutation();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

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
    !isLoading;

  const toggle = (id: string) =>
    setPicked((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await createPoll({
      kind: "agent",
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
      <AgentPicker
        agents={agents}
        picked={picked}
        onToggle={toggle}
        min={POLL_LIMITS.optionsMin}
        max={POLL_LIMITS.optionsMax}
      />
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
