import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseRequestBody } from "../lib/validation.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

const locationSchema = z.object({
  latitude: z.coerce
    .number({ error: "Latitude must be a number between -90 and 90." })
    .min(-90, "Latitude must be a number between -90 and 90.")
    .max(90, "Latitude must be a number between -90 and 90."),
  longitude: z.coerce
    .number({ error: "Longitude must be a number between -180 and 180." })
    .min(-180, "Longitude must be a number between -180 and 180.")
    .max(180, "Longitude must be a number between -180 and 180."),
});

export async function upsertUserLocation(userId, locationData) {
  const { latitude, longitude } = parseRequestBody(locationSchema, locationData);

  return prisma.location.upsert({
    where: { userId },
    create: {
      userId,
      latitude,
      longitude,
      lastSeen: new Date(),
    },
    update: {
      latitude,
      longitude,
      lastSeen: new Date(),
    },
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
}

router.use(authenticate);

router.put("/me", async (req, res, next) => {
  try {
    const location = await upsertUserLocation(req.user.id, req.body);

    return res.json({ location });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const locations = await prisma.location.findMany({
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

    return res.json({
      locations: locations.map((location) => ({
        ...location,
        isCurrentUser: location.userId === req.user.id,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
