import { useState } from "react";

interface Props {
  src: string;
  alt: string;
  lazy?: boolean;
  className?: string;
}

/**
 * Agent art inside a positioned box. Portrait art is shown whole, standing on the bottom
 * edge; landscape art (wide wings or weapons) fills the box and is cropped at the sides,
 * so it is not shrunk to a sliver.
 */
export function AgentArt({ src, alt, lazy = false, className = "" }: Props) {
  const [wide, setWide] = useState(false);
  const fit = wide
    ? "object-cover object-[50%_20%]"
    : "object-contain object-bottom";
  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      decoding="async"
      className={`absolute inset-0 h-full w-full ${fit} ${className}`}
      onLoad={(event) => {
        const img = event.currentTarget;
        setWide(img.naturalWidth > img.naturalHeight);
      }}
      onError={(event) => {
        event.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}
