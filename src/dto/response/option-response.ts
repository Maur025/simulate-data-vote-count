import { BaseData } from "../base-data";
import z, { enum as enum_, string } from "zod";

export const InitialsEnum = enum_(["LIBRE", "PDC", "BLANCO", "NULO"]);
export type InitialsEnum = z.infer<typeof InitialsEnum>;

export const OptionResponse = BaseData.extend({
	nombre: string(),
	tipo: string(),
	agrupacion: string(),
	sigla: InitialsEnum,
});

export type OptionResponse = z.infer<typeof OptionResponse>;
