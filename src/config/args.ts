import minimist from "minimist";

const args = minimist(process.argv.slice(2));

export const appArgs = {
	FROM: args.from,
	TO: args.to,
};
