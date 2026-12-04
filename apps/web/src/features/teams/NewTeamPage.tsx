import { TEAM_LIMITS } from "@waifu-picker/contracts";
import {
  useAppSelector,
  useCreateTeamMutation,
  useGetAgentsQuery,
} from "@waifu-picker/store";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty } from "../../ui/states";
import { AgentPicker } from "../polls/AgentPicker";

export function NewTeamPage() {
  const user = useAppSelector((state) => state.session.user);
  const loaded = useAppSelector((state) => state.session.loaded);
  const { data: agents } = useGetAgentsQuery();
  const [createTeam, { isLoading, isError }] = useCreateTeamMutation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  if (!loaded) return null;
  if (!user) {
    return (
      <Empty title="Sign in to create a team.">
        <Link to="/teams">Back to the teams</Link>
      </Empty>
    );
  }

  const canSubmit =
    name.trim().length > 0 && picked.length === TEAM_LIMITS.size && !isLoading;

  const toggle = (id: string) =>
    setPicked((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await createTeam({
      name: name.trim(),
      note: note.trim() || undefined,
      members: picked,
    });
    if (result.data) navigate(`/teams/${result.data.id}`);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
      <PageTitle title="Create a team" />
      <div className="panel space-y-5 p-5 sm:p-6">
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            Name
            <span className="text-muted tabular-nums">
              {name.length}/{TEAM_LIMITS.nameMax}
            </span>
          </span>
          <input
            value={name}
            maxLength={TEAM_LIMITS.nameMax}
            onChange={(event) => setName(event.target.value)}
            className="field"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            Note
            <span className="text-muted tabular-nums">
              {note.length}/{TEAM_LIMITS.noteMax}
            </span>
          </span>
          <textarea
            value={note}
            maxLength={TEAM_LIMITS.noteMax}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="field"
          />
        </label>
      </div>
      <AgentPicker
        agents={agents}
        picked={picked}
        onToggle={toggle}
        min={TEAM_LIMITS.size}
        max={TEAM_LIMITS.size}
      />
      {isError && (
        <p role="alert" className="text-danger">
          The team could not be created. Check the fields.
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        <Link to="/teams" className="btn">
          Cancel
        </Link>
        <button type="submit" disabled={!canSubmit} className="btn btn-primary">
          Create
        </button>
      </div>
    </form>
  );
}
