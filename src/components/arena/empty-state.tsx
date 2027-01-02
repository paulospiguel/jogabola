import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";

type ArenaEmptyStateBaseProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

type ArenaEmptyStateIconProps = ArenaEmptyStateBaseProps & {
  icon: React.ElementType;
  image?: never;
};

type ArenaEmptyStateImageProps = ArenaEmptyStateBaseProps & {
  icon?: never;
  image: {
    src: string | StaticImageData;
    alt: string;
    width: number;
    height: number;
  };
};

export type ArenaEmptyStateProps =
  | ArenaEmptyStateIconProps
  | ArenaEmptyStateImageProps;

export function ArenaEmptyState(props: ArenaEmptyStateProps) {
  const { title, description, action, className } = props;

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col items-center justify-center rounded-arena-card border border-arena-border bg-arena-surface/70 arena-light:bg-arena-surface arena-light:py-8 px-4 py-6 text-center sm:px-5",
        className,
      )}
    >
      {props.icon ? (
        <div className="mb-3 flex size-10 arena-light:size-12 arena-light:border-transparent arena-light:text-arena-primary items-center justify-center rounded-arena-control border border-arena-border bg-arena-surface-el text-arena-text-muted">
          <props.icon size={18} strokeWidth={2.4} />
        </div>
      ) : (
        <Image
          src={props.image.src}
          alt={props.image.alt}
          width={props.image.width}
          height={props.image.height}
          sizes={`(max-width: 640px) 100vw, ${props.image.width}px`}
          className="mb-3 h-auto w-full object-contain"
          style={{ maxWidth: props.image.width }}
        />
      )}
      <h3 className="text-arena-body arena-light:text-arena-section font-bold text-arena-text">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-[260px] arena-light:max-w-md arena-light:text-arena-section arena-light:leading-6 text-arena-meta leading-5 text-arena-text-muted">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-4 min-w-0 max-w-full wrap-anywhere">{action}</div>
      )}
    </div>
  );
}
