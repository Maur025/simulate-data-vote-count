import z, { object, string } from "zod";

export const BaseData = object({
	id: string(),
});

export type BaseData = z.infer<typeof BaseData>;
