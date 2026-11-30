const localOrigins = ['http://localhost:5173', 'http://localhost:8080'];

export function isAllowedOrigin(origin: string): boolean {
    const redirect = process.env.VK_REDIRECT_URI;
    return localOrigins.includes(origin) || (
        !!redirect && URL.canParse(redirect) && new URL(redirect).origin === origin
    );
}

export const corsOptions = {
    origin: (origin: string | undefined, callback: (error: Error | null, allowed: boolean) => void) => {
        callback(null, origin !== undefined && isAllowedOrigin(origin));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Protection'],
}
