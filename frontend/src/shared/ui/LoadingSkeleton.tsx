type LoadingSkeletonProps = {
    label: string;
    blocks: readonly string[];
};

export function LoadingSkeleton({ label, blocks }: LoadingSkeletonProps) {
    return (
        <div role="status">
            <span className="sr-only">{label}</span>
            <div aria-hidden="true" className="flex flex-col gap-3">
                {blocks.map((size, index) => (
                    <div key={index} className={`skeleton-block ${size}`} />
                ))}
            </div>
        </div>
    );
}
