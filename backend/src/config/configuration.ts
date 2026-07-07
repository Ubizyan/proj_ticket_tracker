export interface AppConfig {
  port: number;
  webOrigin: string;
  appBaseUrl: string; // used to build verification links
  database: {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  smtp: {
    host: string;
    port: number;
    user?: string;
    password?: string;
    secure: boolean;
    from: string;
  };
  verificationTokenTtlHours: number;
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  appBaseUrl: process.env.APP_BASE_URL ?? 'http://localhost:5173',
  database: {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USER ?? 'ticket',
    password: process.env.DB_PASSWORD ?? 'ticket',
    database: process.env.DB_NAME ?? 'ticket_tracker',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev-only-insecure-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  smtp: {
    host: process.env.SMTP_HOST ?? 'mailpit',
    port: parseInt(process.env.SMTP_PORT ?? '1025', 10),
    user: process.env.SMTP_USER || undefined,
    password: process.env.SMTP_PASSWORD || undefined,
    secure: (process.env.SMTP_SECURE ?? 'false') === 'true',
    from: process.env.SMTP_FROM ?? 'Ticket Tracker <no-reply@ticket-tracker.local>',
  },
  verificationTokenTtlHours: parseInt(
    process.env.VERIFICATION_TOKEN_TTL_HOURS ?? '24',
    10,
  ),
});
