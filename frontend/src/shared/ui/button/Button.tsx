import type { ComponentPropsWithoutRef } from "react";

type ButtonProps = ComponentPropsWithoutRef<"button">;

export const Button = ({
    className = "",
    type = "button",
    ...props
}: ButtonProps) => {
    return (
        <button
            {...props}
            type={type}
            className={`inline-flex min-h-12 items-center justify-center rounded-control bg-ink px-5 font-semibold text-surface disabled:opacity-50 ${className}`}
        />
    );
};
