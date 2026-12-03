export function FavoriteButton({
  favorite,
  name,
  onToggle,
}: {
  favorite: boolean;
  name: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={
        favorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`
      }
      onClick={onToggle}
      className={`absolute top-2 right-2 cursor-pointer text-xl leading-none ${
        favorite ? "text-primary" : "text-gray-400"
      }`}
    >
      {favorite ? "♥" : "♡"}
    </button>
  );
}
