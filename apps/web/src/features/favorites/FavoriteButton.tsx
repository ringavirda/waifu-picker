import { StarIcon } from "../../ui/icons";

export function FavoriteButton({
  favorite,
  name,
  onToggle,
  className = "",
}: {
  favorite: boolean;
  name: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={
        favorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`
      }
      title={favorite ? "In your favorites" : "Add to favorites"}
      onClick={onToggle}
      className={`bg-page/70 hover:bg-page flex h-10 w-10 cursor-pointer items-center justify-center rounded-full backdrop-blur transition ${
        favorite ? "text-rank-s" : "text-fg/80 hover:text-fg"
      } ${className}`}
    >
      <StarIcon filled={favorite} />
    </button>
  );
}
