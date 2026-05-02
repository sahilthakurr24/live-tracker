import { Router } from "express";
import bcrypt from "bcryptjs";
import axios from "axios";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signAccessToken } from "../lib/jwt.js";
import { parseRequestBody } from "../lib/validation.js";
import { authenticate } from "../middleware/auth.js";
import { verifyGoogleToken } from "../lib/google-client.js";
import { signinSchema, signupSchema } from "../lib/validation.js";

const router = Router();

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
};

router.post("/signup", async (req, res, next) => {
  try {
    const { name, email, password } = parseRequestBody(signupSchema, req.body);

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "A user with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        provider: "local",
      },
      select: publicUserSelect,
    });

    const token = signAccessToken({
      userId: user.id,
      email: user.email,
    });

    return res.status(201).json({ user, token });
  } catch (error) {
    next(error);
  }
});

// signin

router.post("/signin", async (req, res, next) => {
  try {
    const { email, password } = parseRequestBody(signinSchema, req.body);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // ⚠️ If user registered via Google
    if (!user.passwordHash) {
      return res.status(400).json({
        message: "Please login using Google",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const { passwordHash, ...safeUser } = user;

    const token = signAccessToken({
      userId: safeUser.id,
      email: safeUser.email,
    });

    return res.json({ user: safeUser, token });
  } catch (error) {
    next(error);
  }
});

// google-login

//  Redirect to google
router.get("/google", (req, res) => {
  const base = "https://accounts.google.com/o/oauth2/v2/auth";

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "consent",
  });

  res.redirect(`${base}?${params.toString()}`);
});

// callback
router.get("/google/callback", async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).send("No authorization code received");
  }

  try {
    console.log("Redirect URI:", process.env.GOOGLE_REDIRECT_URI);
    // token exchanging
    const tokenRes = await axios.post(
      "https://oauth2.googleapis.com/token",
      new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code",
      }).toString(),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    const { id_token } = tokenRes.data;

    //  verify google token
    const payload = await verifyGoogleToken(id_token);

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ providerId: payload.sub }, { email: payload.email }],
      },
    });

    //  create user if not exists
    if (!user) {
      user = await prisma.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          provider: "google",
          providerId: payload.sub,
          passwordHash: null,
        },
      });
    }
    // link account if email exists but no providerId
    else if (!user.providerId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          provider: "google",
          providerId: payload.sub,
        },
      });
    }

    const token = signAccessToken(user);

    return res.redirect(`/index.html?token=${token}`);
  } catch (err) {
    console.error("Google login error:", err);

    return res.status(500).json({
      error: "Google login failed",
      details: err.response?.data || err.message,
    });
  }
});

//logout

router.post("/logout", authenticate, (req, res) => {
  return res.json({
    message: "Logged out. Remove token on client.",
  });
});

//get current user

router.get("/me", authenticate, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
