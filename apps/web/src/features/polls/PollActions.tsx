import { useDeletePollMutation } from "@waifu-picker/store";
import { useState } from "react";
import { useNavigate } from "react-router";

import { LikeButton } from "../likes/LikeButton";

interface Props {
  pollId: string;
  canDelete: boolean;
}

export function PollActions({ pollId, canDelete }: Props) {
  const navigate = useNavigate();
  const [deletePoll] = useDeletePollMutation();
  const [copied, setCopied] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  const remove = async () => {
    const result = await deletePoll(pollId);
    if ("error" in result) {
      setDeleteFailed(true);
      return;
    }
    navigate("/polls");
  };

  return (
    <>
      {deleteFailed && (
        <p role="alert" className="text-danger">
          The poll could not be deleted.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <LikeButton target={{ type: "poll", id: pollId }} />
        <button type="button" onClick={copy} className="btn">
          {copied ? "Copied" : "Copy link"}
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={remove}
            className="btn border-danger/60 text-danger hover:border-danger"
          >
            Delete
          </button>
        )}
      </div>
    </>
  );
}
