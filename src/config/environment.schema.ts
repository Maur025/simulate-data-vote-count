import z, { object, string } from "zod";

export const EnvironmentSchema = object({
	DB_URL: string().nonempty(),
});

export type EnvironmentSchema = z.infer<typeof EnvironmentSchema>;
