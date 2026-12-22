import { initializeApp, cert } from "firebase-admin/app";
import fs from "fs";
import path from "path";

const candidatePaths = [
  path.resolve("./serviceAccount.json"),
  "/etc/secrets/serviceAccount.json",
  path.resolve("../../serviceAccount.json")
];

const serviceAccountPath = candidatePaths.find((p) => fs.existsSync(p));

let app;

if (serviceAccountPath) {
  const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf-8"));

  app = initializeApp({
    credential: cert(serviceAccount)
  });
} else {
  console.warn(
    "serviceAccount.json not found — Firebase auth is disabled. /login will return 503 until it is provided."
  );
}

export { app };
