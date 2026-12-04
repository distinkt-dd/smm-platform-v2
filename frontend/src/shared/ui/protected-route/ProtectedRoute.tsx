import { Navigate, Outlet, useLocation } from "react-router";

import { LoadingSkeleton } from "../LoadingSkeleton";

type Props = {
    authenticated: boolean;
    loading: boolean;
    unavailable: boolean;
    retry: () => void;
};

export function ProtectedRoute({
    authenticated,
    loading,
    unavailable,
    retry,
}: Props) {
    const location = useLocation();
    if (loading)
        return (
            <LoadingSkeleton
                label="Проверяем сессию…"
                blocks={["h-9 w-40", "h-5 w-56 max-w-full", "h-20 w-full max-w-preview"]}
            />
        );
    if (unavailable)
        return (
            <div role="alert">
                <p>Не удалось проверить сессию.</p>
                <button type="button" onClick={retry}>
                    Повторить
                </button>
            </div>
        );
    return authenticated ? (
        <Outlet />
    ) : (
        <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
}
