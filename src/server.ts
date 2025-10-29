import "dotenv/config";
import express from "express";
import cors from "cors";
import passport from "passport";
import http from "http"; // <-- Required for Socket.io
import { Server } from "socket.io"; // <-- Required for Socket.io
import { ApolloServer } from "@apollo/server";
import google from "./routes/auth.routes.ts";
// --- Using your original imports ---
import { expressMiddleware } from "@as-integrations/express4";
import "./config/passport.config.ts"; // This runs the passport setup
import config from "./config/index.ts";
import { graphqlSchema } from "./graphql/index.ts";
import { getUserFromAuthHeader } from "./middlewares/auth.middleware.ts";
import prisma from "./database/prisma.ts";
import { ensureBucketExists } from "./utils/mino.ts";

// --- 1. Create ONE app and ONE http server ---
// We create 'app' here, at the top level.
const app = express();
const port = config.PORT || 4000;
// Create the HTTP server to share with Express and Socket.io
const httpServer = http.createServer(app);

// --- 2. Define CORS options ---
const corsOptions = {
  origin: [
    "http://localhost:3000",
    "http://localhost:5173",
    "https://studio.apollographql.com",
    "https://embeddable-sandbox.cdn.apollographql.com",
  ],
  credentials: true,
};

// --- 3. Apply ALL top-level middleware to the single 'app' ---
app.disable("x-powered-by");
app.use(express.json());
app.use(cors(corsOptions));
app.use(passport.initialize());

// --- 4. Initialize Socket.io ---
// Attach it to the 'httpServer', not 'app'
const io = new Server(httpServer, {
  cors: {
    origin: "*", // You can use corsOptions.origin here
  },
});

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);
});
// --- 6. Create async start function ---
async function startServer() {
  // Initialize Apollo Server
  const server = new ApolloServer({
    schema: graphqlSchema,
  });

  await server.start();

  // --- 7. Apply routes and servers ---

  // Your Google Auth route
  app.use("/api", google);

  // Your Apollo GraphQL Server
  app.use(
    "/graphql",
    // We re-apply cors and json for this route
    cors(corsOptions),
    express.json(),
    // Use your specific middleware import
    expressMiddleware(server, {
      // This context is ESSENTIAL for your chat resolvers
      context: async ({ req }) => {
        const user = getUserFromAuthHeader(
          req.headers.authorization,
          req.headers as any
        );
        return {
          user,
          prisma, // <-- Makes Prisma available to all resolvers
          io, // <-- Makes Socket.io available to all resolvers
        };
      },
    })
  );

  // --- 8. Custom Error Handler ---
  // This should be one of the LAST 'app.use' calls
  app.use(
    (
      err: any,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      console.error(err);
      const status: number = err.status || 500;
      res.status(status).json({
        message: err.message || "Internal Server Error",
        status: status,
      });
    }
  );

  // --- 9. Start the server ---
  // Run MinIO check
  await ensureBucketExists();

  // Start the HTTP server (which runs Express AND Socket.io)
  httpServer.listen(port, () =>
    console.log(`🚀 Server ready at http://localhost:${port}/graphql`)
  );
}

startServer();
