import { EnvironmentSchema } from "./environment.schema";

const { DB_URL = "" } = process.env;

export const env: EnvironmentSchema = { DB_URL };
