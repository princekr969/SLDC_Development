declare namespace Express {
  interface Request {
    isAuthenticated: boolean;

    user: {
      id: number;
      zone: number;
      isAdmin: boolean;
      sldcAdmin: boolean;
    };
  }
}
