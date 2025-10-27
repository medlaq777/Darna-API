import JWT from "../utils/jwt.ts";

export default class PropertyMiddleware {
  static Verify(token: string): boolean {
    try {
      const decoded = JWT.Get(token) as { Role?: string };

      if (!decoded || !decoded.Role) {
        return false;
      }

      return decoded.Role === "admin";
    } catch (error) {
      console.error("Token verification failed:", error);
      return false;
    }
  }
}
