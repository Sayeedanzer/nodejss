import express from 'express';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

router.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>Node.js Backend Server</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #ffffff;
          min-height: 100vh;
          background-image: url('/assets/nodejs.png');
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          position: relative;
          text-align: center;
          overflow: hidden;
        }

        .overlay {
          position: absolute;
          top: 0; left: 0;
          width: 100%; height: 100%;
          background-color: rgba(0, 0, 0, 0.7);
          z-index: 0;
        }

        .container {
          position: relative;
          z-index: 1;
          height: 100vh;
          width: 100%;
        }

        .burst-title {
          position: absolute;
          font-size: 2.5rem;
          font-weight: bold;
          color: #10b981;
          opacity: 0;
          transform: translate(-50%, -50%);
          animation: burstIn 1s ease-in-out forwards;
        }


        @keyframes burstIn {
          to {
            top: 50%;
            left: 50%;
            opacity: 1;
          }
        }

        .content {
          position: absolute;
          top: 60%;
          left: 50%;
          transform: translateX(-50%);
          z-index: 2;
          animation: fadeIn 1s ease 2s forwards;
          opacity: 0;
        }

        @keyframes fadeIn {
          to { opacity: 1; }
        }

        p {
          font-size: 1.2rem;
          color: #e2e8f0;
          margin-top: 0.5rem;
        }

        .status {
          margin-top: 1.5rem;
          padding: 0.6rem 1.2rem;
          border-radius: 6px;
          background-color: #0f766e;
          color: #f0fdf4;
          font-weight: bold;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.7; }
          100% { opacity: 1; }
        }

      footer {
          position: absolute;
          bottom: 1rem;
          left: 50%;
          transform: translateX(-50%);
          font-size: 0.85rem;
          color: #cbd5e1;
          z-index: 1;
          text-align: center;
        }

        @media (max-width: 600px) {
          .burst-title {
            font-size: 1.5rem;
          }
        }
      </style>
    </head>
    <body>
      <div class="overlay"></div>
      <div class="container">
       
          <div class="burst-title">Node.js Backend Server Running</div>
       
        <div class="content">
          <p>Environment: <strong>${process.env.NODE_ENV || 'development'}</strong></p>
          <div class="status">✅ Server Status: ONLINE</div>
        </div>
      </div>
      <footer>© ${new Date().getFullYear()} Node.js & Express</footer>
    </body>
    </html>
  `);
});

router.use((req, res) => {
  res.status(404).send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>404 - Not Found</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: system-ui, sans-serif;
          background-image: url('/assets/nodejs.png');
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          position: relative;
          text-align: center;
          color: #f8fafc;
          overflow: hidden;
        }

        .overlay {
          position: absolute;
          top: 0; left: 0;
          width: 100%; height: 100%;
          background-color: rgba(0, 0, 0, 0.7);
          z-index: 0;
        }

        .content {
          position: relative;
          z-index: 1;
          padding: 2rem;
          animation: slideDown 1s ease-in-out forwards;
          transform: translateY(-100%);
          opacity: 0;
        }

        @keyframes slideDown {
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        h1 {
          font-size: 3rem;
          margin-bottom: 0.5rem;
          color: #f43f5e;
        }

        p {
          font-size: 1.2rem;
          color: #cbd5e1;
        }

        a {
          color: #38bdf8;
          text-decoration: none;
          font-weight: bold;
        }

        a:hover {
          text-decoration: underline;
        }

        footer {
          position: absolute;
          bottom: 1rem;
          font-size: 0.85rem;
          color: #94a3b8;
          z-index: 1;
        }

        @media (max-width: 600px) {
          h1 { font-size: 2rem; }
          p { font-size: 1rem; }
        }
      </style>
    </head>
    <body>
      <div class="overlay"></div>
      <div class="content">
        <h1>🚫 404 - Not Found</h1>
        <p>Oops! The page you're looking for does not exist.</p>
        <p><a href="/">Return Home</a></p>
      </div>
      <footer>© ${new Date().getFullYear()} Node js - Page not found</footer>
    </body>
    </html>
  `);
});

export default router;
