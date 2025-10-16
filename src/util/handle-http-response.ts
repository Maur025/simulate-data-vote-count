import { loggerError } from "@maur025/core-logger";
import { ApiResponse } from "@src/dto/response/api-response";

export const handleHttpResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
	if (!response.ok) {
		let errorMessage: string = "unknown error";

		try {
			const errorResponse = await response.clone().json();
			errorMessage =
				(errorResponse as { message: string }).message || JSON.stringify(errorResponse);
		} catch {
			const text = await response.clone().text();

			if (text) {
				errorMessage = text;
			}
		}

		loggerError(`Fail http request to: ${errorMessage}`);
		throw new Error("Fail http request");
	}

	return response.json() as unknown as ApiResponse<T>;
};
