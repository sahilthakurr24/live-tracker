import "dotenv/config";
import http from "node:http";
import path from "path";
import express from "express";
import { Server } from "socket.io";
import authRoutes from "./src/routes/auth.js";
import locationRoutes, { upsertUserLocation } from "./src/routes/locations.js";
import { prisma } from "./src/lib/prisma.js";
import { verifyAccessToken } from "./src/lib/jwt.js";
import { kafkaClient } from "./src/kafka/kafka-client.js";

async function main() {
  const PORT = +process.env.PORT || 4000;
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.resolve("./public")));

  app.use("/auth", authRoutes);
  app.use("/locations", locationRoutes);

  const server = http.createServer(app);
  const io = new Server();
  const kafkaProducer = kafkaClient.producer();
  await kafkaProducer.connect();

  //creatin websocket consumer
  const kafkaConsumer = kafkaClient.consumer({
    groupId: `socket-server-${PORT}`,
  });
  await kafkaConsumer.connect();

  await kafkaConsumer.subscribe({
    topics: ["location-updates"],
    fromBeginning: false,
  });

  kafkaConsumer.run({
    eachMessage: async ({ message, heartbeat }) => {
      const data = JSON.parse(message.value.toString());
      console.log("Kafka consumer data received : ", data);
      io.emit("server:location:update", data);
      await heartbeat();
    },
  });

  //creating db consumer
  const dbConsumer = kafkaClient.consumer({
    groupId: "location-db-writer",
  });
  await dbConsumer.connect();

  await dbConsumer.subscribe({
    topics: ["location-updates"],
    fromBeginning: false,
  });

  await dbConsumer.run({
    eachMessage: async ({ message, heartbeat }) => {
      const location = JSON.parse(message.value.toString());

      await upsertUserLocation(location.userId, {
        latitude: location.latitude,
        longitude: location.longitude,
      });

      await heartbeat();
    },
  });

  io.attach(server);
  // socket middleware
  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake?.headers.authorization;
      const token =
        socket.handshake.auth?.token ||
        (authHeader?.startsWith("Bearer ")
          ? authHeader.slice("Bearer ".length).trim()
          : null);

      if (!token) {
        return next(new Error("Authentication token is required."));
      }

      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        return next(new Error("Invalid authentication token."));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Invalid or expired authentication token."));
    }
  });

  io.on("connection", async (socket) => {
    console.log("Socket connected:", socket.id, socket.user.email);

    const existingLocations = await prisma.location.findMany({
      orderBy: { lastSeen: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    socket.emit("server:locations:sync", existingLocations);

    socket.on("client:location:update", async (locationData, ack) => {
      try {
        const location = {
          userId: socket.user.id,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy,
          lastSeen: new Date().toISOString(),
          user: {
            id: socket.user.id,
            name: socket.user.name,
            email: socket.user.email,
          },
        };

        await kafkaProducer.send({
          topic: "location-updates",
          messages: [
            {
              key: socket.user.id,
              value: JSON.stringify(location),
            },
          ],
        });

        ack?.({ ok: true, location });
      } catch (error) {
        ack?.({ ok: false, message: error.message });
        socket.emit("server:error", { message: error.message });
      }
    });
  });

  //health route
  app.get("/health", (req, res) => {
    res.json({ healthy: true });
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.statusCode || 500).json({
      message: err.message || "Internal server error.",
    });
  });

  server.listen(PORT, () => {
    console.log(`Server is running in http://localhost:${PORT}`);
  });
}

main();
