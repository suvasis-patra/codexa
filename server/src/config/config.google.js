import dotenv from "dotenv";

dotenv.config();

export const googleConfig = {
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || "",
};
