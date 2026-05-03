import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { ADMIN_KEY } from "./lib/adminAuth";
import { apiBodyLimit, securityHeaders } from "./lib/security";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(securityHeaders);
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

app.get("/", (req, res) => {
  const role = req.cookies.role;

  if (role === "customer") {
    return res.redirect("/customer");
  }

  if (role === "business") {
    return res.redirect("/business?key=" + ADMIN_KEY);
  }

  res.send(`
    <h1>Welcome</h1>
    <h2>Select your role:</h2>

    <a href="/set-role/customer">🛒 Customer</a><br><br>
    <a href="/set-role/business">🏪 Business</a>
  `);
});

app.get("/set-role/:role", (req, res) => {
  const role = req.params.role;

  res.cookie("role", role, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  if (role === "customer") {
    return res.redirect("/customer");
  }

  if (role === "business") {
    return res.redirect("/business?key=" + ADMIN_KEY);
  }
});

app.get("/logout", (req, res) => {
  res.clearCookie("role", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.redirect("/");
});

app.use("/api", router);

export default app;
