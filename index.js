import "dotenv/config";
import express from "express";

import dbInit from "./config/dbInit.js";
import router from "./routes/index.js";
import cors from "cors";
import envVariables from "./config/constants.js";
import ErrorMiddleware from "./middlewares/Error.js";
import { makeRequiredDirectories } from "./utils/fileHandler.js";
import dbConnection from "./config/dbConnect.js";
import { initWishlistCleanup } from "./services/wishlistCleanup.js";

// Create an Express app
const app = express();
const { appPort } = envVariables;

makeRequiredDirectories();

const allowedUrls = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "https://admin.ahmedcafes.com",
  "https://cashier.ahmedcafes.com",
  "https://kitchen.ahmedcafes.com",
];

const corsOption = {
  origin: allowedUrls,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
};

app.use(cors(corsOption));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1", router);
 
app.use(ErrorMiddleware);

app.listen(appPort, async () => {
  console.log(`Listening to port ${appPort}`);
  // await dbConnection();
  // await dbInit();
  initWishlistCleanup();
});