import { loggerDebug, loggerError, loggerInfo } from '@maur025/core-logger';
import { env } from './config/env';
import { getCommonConfigRequest } from './util/get-common-config-request';
import { handleHttpResponse } from './util/handle-http-response';
import { TableResponse } from './dto/response/table-response';
import { ApiResponse } from './dto/response/api-response';
import { TableBatchData } from './dto/table-batch-data';
import { writeFile } from 'node:fs';

const { DB_URL } = env;

export const getAllTablesAndDivide = async (): Promise<boolean> => {
	const someErrorOccurred: boolean = false;

	let page: number = 0;
	const size: number = 500;
	const responseData = await getTableData(page, size);

	let batchCount: number = 1;
	let tableBatch: TableBatchData[] = [];
	const tableBatchSize: number = 1000;

	for (const table of responseData.data) {
		tableBatch.push({
			tableId: table.id,
			delegateId: '',
			tableNumber: table.numero,
			tableTotalEnabled: table.totalHabilitados,
			isProcessed: false,
		});
	}

	const totalPages: number = responseData.pagination?.pages || 1;

	while (page < totalPages) {
		loggerDebug('page ' + page);

		const response = await getTableData(page, size);
		for (const table of response.data) {
			tableBatch.push({
				tableId: table.id,
				delegateId: '',
				tableNumber: table.numero,
				tableTotalEnabled: table.totalHabilitados,
				isProcessed: false,
			});
		}

		if (tableBatch.length === tableBatchSize) {
			saveTableJsonFile(tableBatch, batchCount);
			tableBatch = [];
			batchCount++;
		}

		page++;
	}

	if (tableBatch.length > 0) {
		saveTableJsonFile(tableBatch, batchCount);
	}

	return someErrorOccurred;
};

const getTableData = async (
	page: number,
	size: number
): Promise<ApiResponse<TableResponse[]>> => {
	const response = await fetch(
		`${DB_URL}/mesa?page=${page}&size=${size}`,
		getCommonConfigRequest({ method: 'GET' })
	);

	return handleHttpResponse<TableResponse[]>(response);
};

const saveTableJsonFile = (
	tableBatch: TableBatchData[],
	batchCount: number
) => {
	const batchAsString = JSON.stringify(tableBatch, null, 2);
	const fileName = `table-batch-${batchCount}-to-register.json`;

	writeFile(fileName, batchAsString, error => {
		if (error) {
			loggerError(`Error writing json file: ${fileName}`);
		} else {
			loggerDebug(`Json file create success`);
		}
	});
};
