import z, { boolean, number, object, string } from 'zod';

export const TableBatchData = object({
	tableId: string(),
	delegateId: string(),
	delegateName: string().optional(),
	delegateDocumentOrNumber: string().optional(),
	delegatePhoneNumber: string().optional(),
	tableNumber: number().nonnegative(),
	tableTotalEnabled: number().nonnegative(),
	isProcessed: boolean().default(false),
	tableDelegateId: string().optional(),
});

export type TableBatchData = z.infer<typeof TableBatchData>;
