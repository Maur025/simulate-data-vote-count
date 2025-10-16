import z, { number, object, string } from 'zod';

export const ResultRequest = object({
	opcionId: string(),
	votos: number().nonnegative(),
});

export type ResultRequest = z.infer<typeof ResultRequest>;
