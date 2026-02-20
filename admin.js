import AdminJS from 'adminjs';
import AdminJSExpress from '@adminjs/express';
import { Database, Resource } from '@adminjs/sequelize';
import sequelize from './config/sequelize.js';
import * as models from './modelSchemas/index.js';

AdminJS.registerAdapter({ Database, Resource });

const resources = Object.values(models)
  .filter((model) => typeof model === 'object' && model?.sequelize)
  .map((model) => ({
    resource: model,
    options: { navigation: 'Database Tables' },
  }));

const adminJs = new AdminJS({
  rootPath: '/admin',
  databases: [sequelize],
  resources,
  branding: {
    companyName: 'SkillZMap Admin',
    logo: false,
    softwareBrothers: false,
  },
});

const ADMIN = {
  email: 'skillzmap@admin.com',
  password: 'skillZmap@5289',
};

const isProduction = true;

let adminRouter;
if (isProduction) {
  adminRouter = AdminJSExpress.buildAuthenticatedRouter(
    adminJs,
    {
      authenticate: async (email, password) => {
        if (email === ADMIN.email && password === ADMIN.password) {
          return ADMIN;
        }
        return null;
      },
      cookieName: 'adminjs',
      cookiePassword: 'plain-password-auth',
    },
    null,
    {
      resave: false,
      saveUninitialized: false,
      secret: 'mine-secret-key-skillzmap', // Replace with a secure env variable in production
    }
  );
} else {
  adminRouter = AdminJSExpress.buildRouter(adminJs);
}

export { adminJs, adminRouter };
