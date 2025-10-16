import { loggerDebug, loggerError, loggerInfo } from "@maur025/core-logger";
import { appArgs } from "./config/args";
import { TableBatchData } from "./dto/table-batch-data";
import { fakerES } from "@faker-js/faker";
import { ApiResponse } from "./dto/response/api-response";
import { DelegateResponse } from "./dto/response/delegate-response";
import { env } from "./config/env";
import { getCommonConfigRequest } from "./util/get-common-config-request";
import { handleHttpResponse } from "./util/handle-http-response";
import { BaseData } from "./dto/base-data";
import { promises, readFile, writeFile } from "node:fs";

const { FROM, TO } = appArgs;
const { DB_URL } = env;

export const assignDelegateToTable = async (): Promise<void> => {
	if (!FROM || !TO) {
		loggerError("--from or --to not defined");
		return;
	}

	if (isNaN(FROM) || isNaN(TO)) {
		loggerError(`--from and --to should is numbers`);

		return;
	}

	for (let index = FROM; index <= TO; index++) {
		const fileName: string = `table-batch-${index}-to-register.json`;
		const raw = await promises.readFile(`${fileName}`, "utf-8");

		const tableBatch: TableBatchData[] = JSON.parse(raw);

		const tableBatchWithUpdates: TableBatchData[] = await iterateInJson(tableBatch);

		const fileContent = JSON.stringify(tableBatchWithUpdates, null, 2);

		await promises.writeFile(fileName, fileContent);
	}

	loggerInfo("ALL DELEGATES PROCESSED");
};

const iterateInJson = async (tableBatch: TableBatchData[]): Promise<TableBatchData[]> => {
	const tableBatchWithUpdates: TableBatchData[] = [];

	for (const tableData of tableBatch) {
		if (tableData.isProcessed) {
			tableBatchWithUpdates.push(tableData);
			continue;
		}

		let delegateResponse: ApiResponse<DelegateResponse>;

		try {
			delegateResponse = await saveDelegate();
		} catch (error) {
			loggerError(`Error saving new delegate ${tableData.tableId}: ${error}`);
			tableBatchWithUpdates.push(tableData);
			continue;
		}

		const delegate = delegateResponse.data;
		const updateTableData = {
			...tableData,
			delegateId: delegate.id,
			delegateName: delegate.nombre,
			delegateDocumentOrNumber: delegate.ci,
			isProcessed: true,
		};

		let responseDelegateTable: ApiResponse<BaseData> | undefined = undefined;

		try {
			responseDelegateTable = await saveDelegateTable(updateTableData);
		} catch {
			loggerError(`Error saving delegate-table relation ${tableData.tableId}`);
			tableBatchWithUpdates.push(updateTableData);
			continue;
		}

		tableBatchWithUpdates.push({
			...updateTableData,
			tableDelegateId: responseDelegateTable?.data?.id,
		});
	}

	return tableBatchWithUpdates;
};

const saveDelegate = async (): Promise<ApiResponse<DelegateResponse>> => {
	const uuid = fakerES.string.uuid();
	const randomString = uuid.slice(0, 8);
	const name = fakerES.person.fullName();
	const document = `${fakerES.string.numeric({ length: { min: 7, max: 9 } })}${randomString}`;
	const email = `${randomString}${fakerES.internet.email()}`;
	const phone = `${randomString} ${fakerES.helpers.replaceSymbols("7#######")}`;

	loggerDebug(`Creating delegate: ${name} - ${document} - ${email} - ${phone}`);

	const payload = {
		nombre: name,
		ci: document,
		celular: phone,
		email: email,
	};

	const response = await fetch(
		`${DB_URL}/delegado`,
		getCommonConfigRequest({
			method: "POST",
			body: payload,
		}),
	);

	return handleHttpResponse<DelegateResponse>(response);
};

const saveDelegateTable = async (tableData: TableBatchData): Promise<ApiResponse<BaseData>> => {
	const payload = { mesaId: tableData.tableId, delegadoId: tableData.delegateId };

	const response = await fetch(
		`${DB_URL}/delegado-mesa`,
		getCommonConfigRequest({
			method: "POST",
			body: payload,
		}),
	);

	return handleHttpResponse<BaseData>(response);
};
