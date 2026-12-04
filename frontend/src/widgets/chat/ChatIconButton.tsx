import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
    icon: "edit" | "delete";
    label: string;
};

const icons = {
    edit: "m14 5 5 5M4 20l5-1L20 8a2.1 2.1 0 0 0-4-4L5 15l-1 5Z",
    delete: "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
};

export function ChatIconButton({ icon, label, ...props }: Props) {
    return (
        <button
            {...props}
            type="button"
            aria-label={label}
            title={label}
            className={`inline-grid size-11 shrink-0 place-items-center rounded-control border border-line hover:border-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50 ${
                icon === "edit"
                    ? "bg-accent/15 text-link"
                    : "bg-surface-muted text-ink"
            }`}
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d={icons[icon]} />
            </svg>
        </button>
    );
}
