import z, { boolean, number, object, string } from 'zod';

export const SimulateVoteApp = object({
	rangeFrom: number().min(1),
	rangeTo: number().min(1),
	startedAt: string().optional(),
	isTableInitialized: boolean().default(false),
	isDelegateAssigned: boolean().default(false),
});

export type SimulateVoteApp = z.infer<typeof SimulateVoteApp>;
