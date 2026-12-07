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
  // 1x for standard screens, 2x for high-DPI; the browser picks one.
  const src1x = loader ? loader({ src, width }) : src;
  const src2x = loader ? loader({ src, width: width * 2 }) : undefined;
  return (
    <img
      {...props}
      src={src1x}
      srcSet={src2x && src2x !== src1x ? `${src1x} 1x, ${src2x} 2x` : undefined}
      decoding="async"
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
