export default function getJWTCookie(cookie: string): string {
    return cookie.split(';').filter(c => c.trim().startsWith('token'))[0].trim();
}
