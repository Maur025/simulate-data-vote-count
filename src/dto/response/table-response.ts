import z, { number } from "zod";
import { BaseData } from "../base-data";

export const TableResponse = BaseData.extend({
	numero: number().nonnegative(),
	totalHabilitados: number().nonnegative(),
});

export type TableResponse = z.infer<typeof TableResponse>;
