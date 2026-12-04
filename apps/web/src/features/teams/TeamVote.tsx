import type { TeamView } from "@waifu-picker/contracts";
import { useVoteTeamMutation } from "@waifu-picker/store";

const arrow =
  "btn h-9 w-9 justify-center p-0 aria-pressed:border-primary aria-pressed:text-primary disabled:cursor-not-allowed disabled:opacity-50";

export function TeamVote({ team }: { team: TeamView }) {
  const [vote, voting] = useVoteTeamMutation();

  const cast = (value: 1 | -1) =>
    vote({ teamId: team.id, value: team.myVote === value ? null : value });

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Vote up"
        aria-pressed={team.myVote === 1}
        disabled={voting.isLoading}
        onClick={() => cast(1)}
        className={arrow}
      >
        <span aria-hidden="true">&#9650;</span>
      </button>
      <span
        data-testid="score"
        className="min-w-8 text-center font-semibold tabular-nums"
      >
        {team.score}
      </span>
      <button
        type="button"
        aria-label="Vote down"
        aria-pressed={team.myVote === -1}
        disabled={voting.isLoading}
        onClick={() => cast(-1)}
        className={arrow}
      >
        <span aria-hidden="true">&#9660;</span>
      </button>
    </div>
  );
}
