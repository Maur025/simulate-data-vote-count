import z, { email, string } from "zod";
import { BaseData } from "../base-data";

export const DelegateResponse = BaseData.extend({
	nombre: string(),
	ci: string(),
	email: string(),
	celular: string(),
});

export type DelegateResponse = z.infer<typeof DelegateResponse>;
