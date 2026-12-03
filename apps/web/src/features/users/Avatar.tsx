/** A user's round picture, or the first letter of the name when there is none. */
export function Avatar({
  url,
  name,
  className,
}: {
  url: string | null | undefined;
  name: string;
  className: string;
}) {
  if (url) {
    return (
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        className={`bg-raised shrink-0 rounded-full ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`bg-raised text-muted flex shrink-0 items-center justify-center rounded-full font-bold uppercase ${className}`}
    >
      {name.slice(0, 1)}
    </span>
  );
}
