import type { ImgHTMLAttributes } from "react";

type TmdbImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "width" | "height"
> & {
  src: string;
  width: number;
  height: number;
  loader?: (options: {
    src: string;
    width: number;
    quality?: number;
  }) => string;
  priority?: boolean;
};

export default function TmdbImage({
  src,
  width,
  height,
  loader,
  priority = false,
  ...props
}: TmdbImageProps) {
  return (
    <img
      {...props}
      src={loader ? loader({ src, width }) : src}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
